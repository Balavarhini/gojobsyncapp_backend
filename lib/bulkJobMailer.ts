import { SignJWT, jwtVerify } from 'jose';
import { prisma } from '@/lib/db';
import {
  createPooledTransporter,
  escapeHtml,
  hasSmtpConfig,
  isDeliverableEmail,
  resolveAppBaseUrl,
  resolveDispatchOrigin,
} from '@/lib/mail';
import { cleanLocation } from '@/lib/formatters';
import { syncEmployerJobToRequirement, parseSkillsSafely } from '@/lib/employerJobSync';

const PAGE_SIZE = 200;
const EMAIL_CONCURRENCY = 8;
const BATCH_DELAY_MS = 150;
const CHUNK_BUDGET_MS = 42_000;
const MAX_CONTINUATION_HOPS = 30;
const NEW_JOB_WINDOW_MS = 25 * 60 * 60 * 1000; // 25h cushion so jobs since previous 10 AM cron are tagged NEW
const MAX_DIGEST_JOBS_PER_EMAIL = 20;

export type DispatchMode = 'new-job' | 'hot-jobs-digest' | 'profile-reminder';

export interface NewJobAlertPayload {
  jobId?: string;
  employerId: string;
  companyName?: string;
  title: string;
  skills: unknown;
  location: string;
  field: string;
  jobType: string;
  salaryRange: string;
  openings: number;
  experience: string;
  description: string;
}

export interface DigestJobSnapshot {
  id: string;
  title: string;
  companyName: string;
  industry: string;
  location: string;
  salaryRange: string;
  experience: string;
  positions: number;
  skills: string[];
  createdAtIso: string;
  isNew: boolean;
}

export interface HotJobsDigestPayload {
  jobs: DigestJobSnapshot[];
  totalOpenCount: number;
  istDateLabel: string;
}

export interface DispatchEnvelope {
  mode: DispatchMode;
  cursor: string;
  hop: number;
  dispatchOrigin: string;
  payload?: NewJobAlertPayload | HotJobsDigestPayload;
}

function getDispatchSecret(): Uint8Array {
  const secret = process.env.CRON_SECRET || process.env.JWT_SECRET || 'gojobsync_jwt_secret_2024_secure';
  return new TextEncoder().encode(secret);
}

export async function createDispatchToken(): Promise<string> {
  return new SignJWT({ purpose: 'email-dispatch' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(getDispatchSecret());
}

export async function verifyDispatchToken(token: string | null | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getDispatchSecret());
    return payload?.purpose === 'email-dispatch';
  } catch {
    return false;
  }
}

async function scheduleNextChunk(envelope: DispatchEnvelope): Promise<void> {
  if (envelope.hop >= MAX_CONTINUATION_HOPS) {
    console.warn(`[BulkMailer] Reached max continuation hops (${MAX_CONTINUATION_HOPS}) for ${envelope.mode}`);
    return;
  }

  const origin = resolveDispatchOrigin(envelope.dispatchOrigin);
  const url = `${origin}/api/internal/email-dispatch`;
  const token = await createDispatchToken();
  const bodyStr = JSON.stringify({ ...envelope, token });

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-dispatch-token': token,
        },
        body: bodyStr,
      });
      if (res.ok) {
        console.log(`[BulkMailer] Handed off ${envelope.mode} hop=${envelope.hop} cursor=${envelope.cursor}`);
        return;
      }
      console.error(`[BulkMailer] Continuation HTTP ${res.status} on attempt ${attempt} for ${url}`);
    } catch (err) {
      console.error(`[BulkMailer] Continuation error on attempt ${attempt} for ${url}:`, err);
    }
    await new Promise((r) => setTimeout(r, 300 * attempt));
  }
}

/**
 * Iterates all CandidateAccount records deterministically by `id ASC` within a time budget.
 * Hands off remaining candidates cleanly to `/api/internal/email-dispatch` before serverless timeout.
 */
async function processCandidateChunks<T extends { id: string; email: string; name: string }>(opts: {
  mode: DispatchMode;
  cursor?: string | null;
  hop?: number;
  dispatchOrigin?: string;
  continuationPayload?: NewJobAlertPayload | HotJobsDigestPayload;
  select: Record<string, any>;
  onFirstChunkStart?: () => Promise<void>;
  buildMail: (candidate: T) => { subject: string; html: string } | null;
}): Promise<{ sent: number; failed: number; skipped: number; handedOff: boolean }> {
  const startedAt = Date.now();
  const hop = opts.hop ?? 0;
  let currentCursor = opts.cursor ?? null;
  let sent = 0;
  let failed = 0;
  let skipped = 0;
  let handedOff = false;

  if (!currentCursor && hop === 0 && opts.onFirstChunkStart) {
    try {
      await opts.onFirstChunkStart();
    } catch (err) {
      console.error(`[BulkMailer] onFirstChunkStart failed for ${opts.mode}:`, err);
    }
  }

  if (!hasSmtpConfig()) {
    console.warn(`[BulkMailer] SMTP credentials missing — skipping email delivery for ${opts.mode}`);
    return { sent, failed, skipped, handedOff };
  }

  const pooled = createPooledTransporter(EMAIL_CONCURRENCY);
  const replyTo = process.env.SMTP_EMAIL || 'thejobsyncit@gmail.com';
  const fromAddress =
    opts.mode === 'hot-jobs-digest'
      ? `"GoJobSync Hot Jobs" <hr@gojobsync.com>`
      : `"GoJobSync" <hr@gojobsync.com>`;

  try {
    let lastProcessedId = currentCursor;
    let shouldContinue = true;

    while (shouldContinue) {
      if (Date.now() - startedAt >= CHUNK_BUDGET_MS) {
        if (lastProcessedId) {
          await scheduleNextChunk({
            mode: opts.mode,
            cursor: lastProcessedId,
            hop: hop + 1,
            dispatchOrigin: resolveDispatchOrigin(opts.dispatchOrigin),
            payload: opts.continuationPayload,
          });
          handedOff = true;
        }
        break;
      }

      const page = (await prisma.candidateAccount.findMany({
        where: currentCursor ? { id: { gt: currentCursor } } : undefined,
        orderBy: { id: 'asc' },
        take: PAGE_SIZE,
        select: { id: true, email: true, name: true, ...opts.select },
      })) as unknown as T[];

      if (page.length === 0) {
        break;
      }

      for (let i = 0; i < page.length; i += EMAIL_CONCURRENCY) {
        const subBatch = page.slice(i, i + EMAIL_CONCURRENCY);

        await Promise.allSettled(
          subBatch.map(async (c) => {
            if (!isDeliverableEmail(c.email)) {
              skipped++;
              return;
            }
            const mail = opts.buildMail(c);
            if (!mail) {
              skipped++;
              return;
            }
            try {
              await pooled.sendMail({
                from: fromAddress,
                to: c.email.trim().toLowerCase(),
                replyTo,
                subject: mail.subject,
                html: mail.html,
              });
              sent++;
            } catch (err: any) {
              failed++;
              console.error(`[BulkMailer:${opts.mode}] Failed sending to ${c.email}:`, err?.message || err);
            }
          })
        );

        lastProcessedId = subBatch[subBatch.length - 1].id;

        const hasMoreInPage = i + EMAIL_CONCURRENCY < page.length;
        const mightHaveMorePages = page.length === PAGE_SIZE;

        if ((hasMoreInPage || mightHaveMorePages) && Date.now() - startedAt >= CHUNK_BUDGET_MS) {
          await scheduleNextChunk({
            mode: opts.mode,
            cursor: lastProcessedId,
            hop: hop + 1,
            dispatchOrigin: resolveDispatchOrigin(opts.dispatchOrigin),
            payload: opts.continuationPayload,
          });
          handedOff = true;
          shouldContinue = false;
          break;
        }

        if (hasMoreInPage) {
          await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
        }
      }

      currentCursor = page[page.length - 1].id;
      if (page.length < PAGE_SIZE) {
        break;
      }
    }
  } finally {
    pooled.close();
  }

  console.log(
    `[BulkMailer:${opts.mode}] hop=${hop} sent=${sent} failed=${failed} skipped=${skipped} handedOff=${handedOff}`
  );
  return { sent, failed, skipped, handedOff };
}

/**
 * Inserts in-app `CandidateMessage` inbox notifications across ALL candidate accounts in safe pages of 500.
 */
async function broadcastInAppMessageToAllCandidates(messageText: string) {
  let cursor: string | undefined;
  let totalInserted = 0;

  while (true) {
    const batch = await prisma.candidateAccount.findMany({
      where: cursor ? { id: { gt: cursor } } : undefined,
      orderBy: { id: 'asc' },
      take: 500,
      select: { id: true },
    });
    if (batch.length === 0) break;

    await prisma.candidateMessage.createMany({
      data: batch.map((c) => ({
        candidateAccountId: c.id,
        sender: 'hr',
        message: messageText,
        isRead: false,
      })),
    });

    totalInserted += batch.length;
    cursor = batch[batch.length - 1].id;
    if (batch.length < 500) break;
  }

  console.log(`[Job Alert] In-app CandidateMessage delivered to ${totalInserted} candidates.`);
}

function buildNewJobHtml(params: NewJobAlertPayload, companyName: string, jobUrl: string): string {
  const displayLocation = cleanLocation(params.location);
  const skillsArr = parseSkillsSafely(params.skills);
  const skillsList = skillsArr.length > 0 ? skillsArr.join(', ') : '';
  const desc = (params.description || '').replace(/<!--APPLY_EXTERNAL_URL:[^>]+-->/g, '').trim();
  const shortDesc = desc.slice(0, 320) + (desc.length > 320 ? '...' : '');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f0f4f8; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 32px auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #03045E, #0077B6); padding: 32px 40px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: #90E0EF; margin: 6px 0 0; font-size: 13px; }
    .body { padding: 32px 40px; }
    .badge { display: inline-block; background: #e0f2fe; color: #0369a1; font-size: 12px; font-weight: 700; padding: 4px 12px; border-radius: 999px; margin-bottom: 16px; }
    .job-title { font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 4px; }
    .company { font-size: 15px; color: #0077B6; font-weight: 600; margin-bottom: 20px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; }
    .info-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; }
    .info-label { font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
    .info-value { font-size: 14px; font-weight: 600; color: #1e293b; }
    .cta { display: block; background: linear-gradient(135deg, #0ea5e9, #0077B6); color: white; text-decoration: none; text-align: center; padding: 16px 32px; border-radius: 12px; font-weight: 800; font-size: 16px; margin: 24px 0 0; }
    .footer { background: #f8fafc; padding: 20px 40px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚀 New Job Alert — GoJobSync</h1>
      <p>A new opportunity just went live on the GoJobSync Careers Portal</p>
    </div>
    <div class="body">
      <div class="badge">New Opening</div>
      <div class="job-title">${escapeHtml(params.title)}</div>
      <div class="company">🏢 ${escapeHtml(companyName)}</div>
      <div class="info-grid">
        <div class="info-box"><div class="info-label">Field</div><div class="info-value">${escapeHtml(params.field || 'General')}</div></div>
        <div class="info-box"><div class="info-label">Job Type</div><div class="info-value">${escapeHtml(params.jobType || 'Full-time')}</div></div>
        <div class="info-box"><div class="info-label">Location</div><div class="info-value">${escapeHtml(displayLocation)}</div></div>
        <div class="info-box"><div class="info-label">Salary Range</div><div class="info-value">${escapeHtml(params.salaryRange || 'Negotiable')}</div></div>
        <div class="info-box"><div class="info-label">Openings</div><div class="info-value">${escapeHtml(params.openings || 1)} Position(s)</div></div>
        <div class="info-box"><div class="info-label">Experience</div><div class="info-value">${escapeHtml(params.experience || 'Any')}</div></div>
      </div>
      ${skillsList ? `<p style="font-size:13px;color:#475569;"><strong>Skills:</strong> ${escapeHtml(skillsList)}</p>` : ''}
      ${shortDesc ? `<p style="font-size:14px;color:#64748b;line-height:1.6;">${escapeHtml(shortDesc)}</p>` : ''}
      <a href="${jobUrl}" class="cta">View & Apply Now →</a>
    </div>
    <div class="footer">
      You're receiving this because you're registered on the GoJobSync careers portal.<br/>
      <a href="${resolveAppBaseUrl()}/careers" style="color:#0077B6;">Explore All Jobs</a> · GoJobSync Careers
    </div>
  </div>
</body>
</html>`;
}

/**
 * Broadcasts a newly published job (in-app + email) to ALL deliverable candidates using chunked cursor dispatch.
 */
export async function dispatchNewJobAlert(opts: {
  payload: NewJobAlertPayload;
  cursor?: string | null;
  hop?: number;
  dispatchOrigin?: string;
}) {
  const params = opts.payload;
  let companyName = params.companyName || '';
  if (!companyName && params.employerId && params.employerId !== 'crm') {
    const employer = await prisma.employer.findUnique({
      where: { id: params.employerId },
      select: { companyName: true },
    });
    companyName = employer?.companyName || '';
  }
  if (!companyName) companyName = 'GoJobSync Partner Company';

  const baseUrl = resolveAppBaseUrl();
  const jobUrl = params.jobId ? `${baseUrl}/careers/jobs/${params.jobId}` : `${baseUrl}/careers`;
  const displayLocation = cleanLocation(params.location);
  const skillsList = parseSkillsSafely(params.skills).join(', ') || 'Not specified';

  const enrichedPayload: NewJobAlertPayload = { ...params, companyName };
  const html = buildNewJobHtml(enrichedPayload, companyName, jobUrl);
  const subject = `🚀 New Job: ${params.title} at ${companyName} — GoJobSync`;

  return processCandidateChunks<{ id: string; email: string; name: string }>({
    mode: 'new-job',
    cursor: opts.cursor,
    hop: opts.hop,
    dispatchOrigin: opts.dispatchOrigin,
    continuationPayload: enrichedPayload,
    select: {},
    onFirstChunkStart: async () => {
      const messageText =
        `🚀 New Job Alert: ${params.title} at ${companyName}!\n\n` +
        `📍 Location: ${displayLocation}\n` +
        `💼 Experience: ${params.experience || 'Any'}\n` +
        `💰 Salary: ${params.salaryRange || 'Negotiable'}\n` +
        `🛠️ Skills: ${skillsList}\n\n` +
        `View details and apply now: ${jobUrl}`;

      await broadcastInAppMessageToAllCandidates(messageText);
    },
    buildMail: () => ({ subject, html }),
  });
}

function classifyDigestCategory(job: DigestJobSnapshot): 'new' | 'tech' | 'core' {
  if (job.isNew) return 'new';
  const text = `${job.title} ${job.industry} ${job.skills.join(' ')}`.toLowerCase();
  if (
    /\b(software|developer|engineer|react|node|python|java|aws|cloud|cyber|security|qa|testing|ui\/ux|graphic|designer|data|ai|ml|devops|frontend|backend|fullstack|tech|it)\b/.test(
      text
    )
  ) {
    return 'tech';
  }
  return 'core';
}

function renderDigestCard(job: DigestJobSnapshot, badgeColor: string, baseUrl: string): string {
  const loc = cleanLocation(job.location);
  return `
    <div style="background: #ffffff; border: 1px solid ${job.isNew ? '#86efac' : '#e2e8f0'}; border-radius: 12px; padding: 18px 20px; margin-bottom: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
      <div style="margin-bottom: 8px;">
        ${
          job.isNew
            ? `<span style="display: inline-block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #065f46; background: #d1fae5; border: 1px solid #6ee7b7; padding: 3px 8px; border-radius: 6px; margin-right: 6px;">🆕 NEW</span>`
            : ''
        }
        <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: ${badgeColor}; background: #f8fafc; border: 1px solid #e2e8f0; padding: 3px 8px; border-radius: 6px;">
          ${escapeHtml(job.industry || 'Featured Role')}
        </span>
        <span style="display: inline-block; float: right; font-size: 11px; font-weight: 600; color: #64748b; background: #f1f5f9; padding: 3px 8px; border-radius: 6px;">
          👥 ${escapeHtml(job.positions || 1)} Position${job.positions === 1 ? '' : 's'}
        </span>
      </div>
      <h3 style="margin: 0 0 6px 0; font-size: 16px; font-weight: 700; color: #0f172a; line-height: 1.3;">
        ${escapeHtml(job.title)}
      </h3>
      <div style="font-size: 13px; font-weight: 600; color: #2563eb; margin-bottom: 10px;">
        🏢 ${escapeHtml(job.companyName)}
      </div>
      <div style="font-size: 12px; color: #475569; margin-bottom: 14px; line-height: 1.9;">
        <span style="display: inline-block; background: #f8fafc; padding: 2px 8px; border-radius: 4px; border: 1px solid #e2e8f0; margin-right: 6px;">
          📍 ${escapeHtml(loc)}
        </span>
        <span style="display: inline-block; background: #f8fafc; padding: 2px 8px; border-radius: 4px; border: 1px solid #e2e8f0; margin-right: 6px;">
          ⏱️ Exp: ${escapeHtml(job.experience || 'Any')}
        </span>
        <span style="display: inline-block; background: #ecfdf5; color: #047857; font-weight: 600; padding: 2px 8px; border-radius: 4px; border: 1px solid #a7f3d0;">
          💰 ${escapeHtml(job.salaryRange || 'Negotiable')}
        </span>
      </div>
      <div style="text-align: right;">
        <a href="${baseUrl}/careers/jobs/${job.id}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600; padding: 8px 18px; border-radius: 8px;">
          View & Apply &rarr;
        </a>
      </div>
    </div>
  `;
}

function buildHotJobsDigestHtml(
  candidateName: string,
  jobsForCandidate: DigestJobSnapshot[],
  totalOpenCount: number,
  istDateLabel: string
): string {
  const baseUrl = resolveAppBaseUrl();
  const newJobs = jobsForCandidate.filter((j) => classifyDigestCategory(j) === 'new');
  const techJobs = jobsForCandidate.filter((j) => classifyDigestCategory(j) === 'tech');
  const coreJobs = jobsForCandidate.filter((j) => classifyDigestCategory(j) === 'core');

  const sectionHtml = (title: string, subtitle: string, color: string, items: DigestJobSnapshot[]) => {
    if (items.length === 0) return '';
    return `
      <div style="margin-bottom: 28px;">
        <div style="border-bottom: 2px solid ${color}; padding-bottom: 8px; margin-bottom: 12px;">
          <span style="font-size: 17px; font-weight: 800; color: ${color};">${title}</span>
        </div>
        <p style="font-size: 12px; color: #64748b; margin-top: -4px; margin-bottom: 14px;">${subtitle}</p>
        ${items.map((j) => renderDigestCard(j, color, baseUrl)).join('')}
      </div>
    `;
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Hot Job Openings – GoJobSync</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 24px 12px; color: #334155;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.08); border: 1px solid #e2e8f0;">
    <tr>
      <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 32px 28px; text-align: center; color: #ffffff;">
        <div style="font-size: 26px; font-weight: 900; letter-spacing: -0.5px; margin-bottom: 6px;">
          GoJob<span style="color: #38bdf8;">Sync</span>
        </div>
        <div style="display: inline-block; background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.3); color: #38bdf8; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 4px 12px; border-radius: 20px; margin-bottom: 14px;">
          ⚡ Hot Job Digest &bull; ${escapeHtml(istDateLabel)}
        </div>
        <h1 style="margin: 0 0 10px 0; font-size: 22px; font-weight: 800; color: #ffffff; line-height: 1.3;">
          ${totalOpenCount} Live Job Opening${totalOpenCount === 1 ? '' : 's'} Ready For Applications!
        </h1>
        <p style="margin: 0 auto; font-size: 14px; color: #cbd5e1; max-width: 520px; line-height: 1.5;">
          Hello <strong>${escapeHtml(candidateName || 'Candidate')}</strong>, ${
    newJobs.length > 0
      ? `<strong>${newJobs.length} brand-new job${newJobs.length === 1 ? '' : 's'}</strong> posted in the last 24 hours + top active openings are waiting for you.`
      : `top employers have active immediate openings matching your profile. Explore and apply today!`
  }
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding: 28px 24px;">
        ${sectionHtml(
          '🆕 Newly Posted Client Jobs (Last 24 Hours)',
          'Fresh vacancies added since yesterday morning — apply early to stand out.',
          '#059669',
          newJobs
        )}
        ${sectionHtml(
          '💻 IT, Software & Tech Openings',
          'Software engineering, cloud, QA, cyber security, design & technical roles.',
          '#4f46e5',
          techJobs
        )}
        ${sectionHtml(
          '🏢 Business, BFSI, Operations & Core Jobs',
          'Sales, BFSI, logistics, manufacturing, HR & executive roles across companies.',
          '#d97706',
          coreJobs
        )}
        <div style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); border-radius: 12px; padding: 24px; text-align: center; color: #ffffff; margin-top: 20px;">
          <h2 style="margin: 0 0 8px 0; font-size: 18px; font-weight: 800;">Explore All Open Roles</h2>
          <p style="margin: 0 0 16px 0; font-size: 13px; color: #dbeafe;">
            ${totalOpenCount} active position${totalOpenCount === 1 ? '' : 's'} currently live on the GoJobSync Careers Portal.
          </p>
          <a href="${baseUrl}/careers" style="display: inline-block; background: #ffffff; color: #1e40af; font-size: 14px; font-weight: 800; text-decoration: none; padding: 12px 28px; border-radius: 8px;">
            Browse All Live Jobs on GoJobSync &rarr;
          </a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px; text-align: center; font-size: 12px; color: #64748b; line-height: 1.6;">
        <p style="margin: 0 0 8px 0; font-weight: 600; color: #334155;">GoJobSync – AI-Powered Talent & Recruitment Platform</p>
        <p style="margin: 0 0 10px 0;">Daily 10:00 AM Hot Jobs Digest sent to registered GoJobSync candidates.</p>
        <div style="font-size: 11px; color: #94a3b8;">
          &copy; ${new Date().getFullYear()} GoJobSync. All rights reserved. &bull; www.gojobsync.com
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Ensures any active EmployerJob (not yet mirrored into JobRequirement) is synced,
 * then builds a deduplicated live snapshot of all open jobs for the Daily 10 AM Hot Jobs Digest.
 */
export async function buildLiveHotJobsSnapshot(): Promise<HotJobsDigestPayload> {
  // Self-heal: verify recent active EmployerJobs exist in JobRequirement
  try {
    const recentActiveEmployerJobs = await prisma.employerJob.findMany({
      where: { status: 'active' },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: { id: true },
    });
    for (const ej of recentActiveEmployerJobs) {
      await syncEmployerJobToRequirement(ej.id);
    }
  } catch (syncErr) {
    console.warn('[HotJobsDigest] Self-heal employerJob sync warning:', syncErr);
  }

  const openRequirements = await prisma.jobRequirement.findMany({
    where: { status: 'open' },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      client: { select: { companyName: true, industry: true } },
    },
  });

  const seenKeys = new Set<string>();
  const nowMs = Date.now();
  const deduped: DigestJobSnapshot[] = [];

  for (const r of openRequirements) {
    const companyName = (r.client?.companyName || 'GoJobSync Partner').trim();
    const normKey = `${r.title.trim().toLowerCase().replace(/\s+/g, ' ')}::${companyName
      .toLowerCase()
      .replace(/\s+/g, ' ')}`;
    if (seenKeys.has(normKey)) continue;
    seenKeys.add(normKey);

    deduped.push({
      id: r.id,
      title: r.title.trim(),
      companyName,
      industry: r.client?.industry || 'Featured Role',
      location: r.location || 'India',
      salaryRange: r.salaryRange || 'Negotiable',
      experience: r.experience || 'Any',
      positions: r.positions || 1,
      skills: parseSkillsSafely(r.skills),
      createdAtIso: r.createdAt.toISOString(),
      isNew: nowMs - r.createdAt.getTime() <= NEW_JOB_WINDOW_MS,
    });
  }

  const istDateLabel = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());

  return {
    jobs: deduped,
    totalOpenCount: deduped.length,
    istDateLabel,
  };
}

export async function runDailyHotJobsDigestChunk(opts: {
  cursor?: string | null;
  hop?: number;
  dispatchOrigin?: string;
  snapshot?: HotJobsDigestPayload;
}) {
  const snapshot = opts.snapshot ?? (await buildLiveHotJobsSnapshot());
  if (!snapshot || snapshot.jobs.length === 0) {
    console.log('[HotJobsDigest] No open jobs available today. Skipping.');
    return { sent: 0, failed: 0, skipped: 0, handedOff: false, totalOpenCount: 0 };
  }

  const res = await processCandidateChunks<{
    id: string;
    email: string;
    name: string;
    applications: { requirementId: string }[];
  }>({
    mode: 'hot-jobs-digest',
    cursor: opts.cursor,
    hop: opts.hop,
    dispatchOrigin: opts.dispatchOrigin,
    continuationPayload: snapshot,
    select: {
      applications: { select: { requirementId: true } },
    },
    buildMail: (candidate) => {
      const appliedIds = new Set((candidate.applications || []).map((a) => a.requirementId));
      const unapplied = snapshot.jobs.filter((j) => !appliedIds.has(j.id));
      if (unapplied.length === 0) return null;

      // Prioritize all newly posted jobs first, then newest hot jobs up to MAX_DIGEST_JOBS_PER_EMAIL
      const prioritized = [
        ...unapplied.filter((j) => j.isNew),
        ...unapplied.filter((j) => !j.isNew),
      ].slice(0, MAX_DIGEST_JOBS_PER_EMAIL);

      const newCount = prioritized.filter((j) => j.isNew).length;
      const subject = `⚡ Hot Jobs Digest (${unapplied.length} Live Opening${unapplied.length === 1 ? '' : 's'}${
        newCount > 0 ? ` • ${newCount} New Today` : ''
      }) | GoJobSync`;

      return {
        subject,
        html: buildHotJobsDigestHtml(candidate.name, prioritized, snapshot.totalOpenCount, snapshot.istDateLabel),
      };
    },
  });

  return { ...res, totalOpenCount: snapshot.totalOpenCount };
}

function getProfileCompletionPercent(c: any): number {
  let parsedLoc: any = {};
  try { parsedLoc = JSON.parse(c.location || '{}'); } catch {}
  let educations: any[] = [];
  try { educations = JSON.parse(c.education || '[]'); } catch {}
  let experiences: any[] = [];
  try { experiences = JSON.parse(c.experience || '[]'); } catch {}
  let skillsArr: any[] = [];
  try { skillsArr = JSON.parse(c.skills || '[]'); } catch {}

  const checks = [
    c.name?.trim(),
    c.email?.trim(),
    c.phone?.trim(),
    c.gender?.trim(),
    c.headline?.trim(),
    c.summary?.trim(),
    parsedLoc.state && parsedLoc.city,
    educations?.[0]?.degree,
    educations?.[0]?.college,
    skillsArr?.length > 0,
    experiences?.[0]?.company || experiences?.[0]?.role || educations?.[0]?.cgpa,
    c.resumeUrl?.trim(),
    c.preferredRoles?.trim(),
  ];

  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

export async function runDailyProfileReminderChunk(opts: {
  cursor?: string | null;
  hop?: number;
  dispatchOrigin?: string;
}) {
  const baseUrl = resolveAppBaseUrl();

  return processCandidateChunks<any>({
    mode: 'profile-reminder',
    cursor: opts.cursor,
    hop: opts.hop,
    dispatchOrigin: opts.dispatchOrigin,
    select: {
      phone: true,
      gender: true,
      headline: true,
      summary: true,
      skills: true,
      experience: true,
      education: true,
      location: true,
      resumeUrl: true,
      preferredRoles: true,
    },
    buildMail: (c) => {
      const percentage = getProfileCompletionPercent(c);
      if (percentage >= 100) return null;

      const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f0f4f8; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 32px auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #03045E, #0077B6); padding: 32px 40px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 22px; font-weight: 800; }
    .body { padding: 32px 40px; color: #1e293b; font-size: 15px; line-height: 1.6; }
    .progress-bar { background: #e2e8f0; border-radius: 10px; height: 16px; width: 100%; margin: 20px 0; overflow: hidden; }
    .progress-fill { background: #22c55e; height: 100%; width: ${percentage}%; }
    .cta { display: block; background: #0077B6; color: white; text-align: center; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 24px; }
    .footer { background: #f8fafc; padding: 20px 40px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header"><h1>Complete Your GoJobSync Profile!</h1></div>
    <div class="body">
      <p>Hi ${escapeHtml(c.name || 'Candidate')},</p>
      <p>Your profile is currently <strong>${percentage}% complete</strong>. Recruiters are actively looking for candidates, and a 100% complete profile stands out!</p>
      <div class="progress-bar"><div class="progress-fill"></div></div>
      <p>Please log in and update your missing details (like your resume, skills, and experience).</p>
      <a href="${baseUrl}/careers" class="cta">Update Profile Now</a>
    </div>
    <div class="footer">&copy; ${new Date().getFullYear()} GoJobSync — All Rights Reserved<br/>www.gojobsync.com</div>
  </div>
</body>
</html>`;

      return {
        subject: 'Action Required: Complete your GoJobSync Profile',
        html,
      };
    },
  });
}
