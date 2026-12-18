import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { notifyCandidateStatusChange } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: any;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || '');
      const isConnectionError =
        msg.includes("Can't reach database server") ||
        msg.includes("Server has closed the connection") ||
        msg.includes("Connection terminated") ||
        msg.includes("ETIMEDOUT") ||
        msg.includes("ECONNRESET");
      if (isConnectionError && i < retries) {
        await new Promise(r => setTimeout(r, 600));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function classifyCandidatePass(subs: any[] = [], source?: string | null) {
  let hasPaidCareer = false;
  let hasPaidJobFair = false;
  let hasFreeJobFair = false;
  let passName: string | null = null;

  for (const s of (subs || [])) {
    if (s.status !== 'active') continue;
    if (s.expiresAt && new Date(s.expiresAt) <= new Date()) continue;

    const amt = Number(s.amount) || Number(s.totalAmount) || 0;
    const planLower = String(s.planName || '').toLowerCase();
    const isFreeOrder = s.razorpayOrderId === 'free_registration';
    const isFreePlan = planLower.includes('free pass') || planLower.includes('free registration') || planLower.includes('(free');

    if (amt > 0 && !isFreeOrder && !isFreePlan) {
      if (planLower.includes('job fair') || planLower.includes('jobfair') || planLower.includes('mjf')) {
        hasPaidJobFair = true;
        if (!passName) passName = s.planName;
      } else {
        hasPaidCareer = true;
        if (!passName) passName = s.planName;
      }
    } else if (amt === 0 || isFreeOrder || isFreePlan) {
      if (planLower.includes('job fair') || planLower.includes('jobfair') || planLower.includes('mjf') || (s.features && String(s.features).includes('mega_job_fair_pass'))) {
        hasFreeJobFair = true;
        if (!passName) passName = s.planName;
      }
    }
  }

  const sLower = String(source || '').toLowerCase();
  if (!hasPaidJobFair && (sLower.includes('mega_job_fair') || sLower.includes('job_fair'))) {
    hasFreeJobFair = true;
    if (!passName) passName = 'MEGA JOB FAIR 2026 Official Entry Pass (Free Pass)';
  }

  const isPaid = hasPaidCareer || hasPaidJobFair;
  const isFreePass = hasFreeJobFair && !hasPaidJobFair;
  const passType = hasPaidJobFair ? 'mjf_paid' : (hasPaidCareer ? 'career_paid' : (hasFreeJobFair ? 'mjf_free' : null));

  return {
    hasPaidCareer,
    hasPaidJobFair,
    hasFreeJobFair,
    isPaid,
    isFreePass,
    passType,
    passName
  };
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'jwij4ht3pzhr.hkph.mail-manager-smtp.amazonaws.com',
  port: 587,
  secure: false, // TLS
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD || process.env.SMTP_PASS,
  },
});

const STATUS_EMAIL_TEMPLATES: Record<string, { subject: string; html: (name: string) => string }> = {
  shortlisted: {
    subject: '🎉 Congratulations! You have been Shortlisted - The GoJobSync',
    html: (name: string) => `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: #1a237e; padding: 32px 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">The GoJobSync</h1>
          <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 12px; letter-spacing: 3px;">CAREER PORTAL</p>
        </div>
        <div style="padding: 32px 24px;">
          <div style="text-align: center; margin-bottom: 24px;"><span style="font-size: 48px;">🎉</span></div>
          <h2 style="color: #1a237e; text-align: center; margin: 0 0 16px;">Hello ${name}!</h2>
          <p style="color: #4b5563; font-size: 15px; line-height: 1.6; text-align: center;">
            Congratulations! You have been <strong style="color: #10b981;">shortlisted</strong> for the job role. Our recruitment team will review your details and contact you for the next steps.
          </p>
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 24px 0; text-align: center;">
            <p style="color: #15803d; font-size: 14px; margin: 0;"><strong>Status Updated:</strong> Shortlisted 🎉</p>
          </div>
          <p style="color: #4b5563; font-size: 14px; line-height: 1.6;">Please keep your resume and documents ready. All the best!</p>
        </div>
        <div style="background: #f9fafb; padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 The gojobsync.com — All Rights Reserved</p>
        </div>
      </div>
    `,
  },
  selected: {
    subject: '✅ Job Application Update: Selected! - The GoJobSync',
    html: (name: string) => `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: #1a237e; padding: 32px 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">The GoJobSync</h1>
          <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 12px; letter-spacing: 3px;">CAREER PORTAL</p>
        </div>
        <div style="padding: 32px 24px;">
          <div style="text-align: center; margin-bottom: 24px;"><span style="font-size: 48px;">✅</span></div>
          <h2 style="color: #1a237e; text-align: center; margin: 0 0 16px;">Hello ${name}!</h2>
          <p style="color: #4b5563; font-size: 15px; line-height: 1.6; text-align: center;">
            We are excited to inform you that you have been <strong style="color: #10b981;">Selected</strong> for the job role. Our HR team will connect with you soon regarding the offer letter and onboarding process.
          </p>
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 24px 0; text-align: center;">
            <p style="color: #15803d; font-size: 14px; margin: 0;"><strong>Status Updated:</strong> Selected ✅</p>
          </div>
          <p style="color: #4b5563; font-size: 14px; line-height: 1.6;">Congratulations on your selection!</p>
        </div>
        <div style="background: #f9fafb; padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 The gojobsync.com — All Rights Reserved</p>
        </div>
      </div>
    `,
  },
  rejected: {
    subject: '📋 Job Application Status Update - The GoJobSync',
    html: (name: string) => `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: #1a237e; padding: 32px 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">The GoJobSync</h1>
          <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 12px; letter-spacing: 3px;">CAREER PORTAL</p>
        </div>
        <div style="padding: 32px 24px;">
          <div style="text-align: center; margin-bottom: 24px;"><span style="font-size: 48px;">📋</span></div>
          <h2 style="color: #1a237e; text-align: center; margin: 0 0 16px;">Hello ${name},</h2>
          <p style="color: #4b5563; font-size: 15px; line-height: 1.6;">
            Thank you for your interest in the position. We have reviewed your application and, unfortunately, we will not be moving forward with your profile at this time.
          </p>
          <p style="color: #4b5563; font-size: 14px; line-height: 1.6;">
            We will keep your details in our system and reach out if another matching opportunity arises. We wish you the best in your job search.
          </p>
        </div>
        <div style="background: #f9fafb; padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 The gojobsync.com — All Rights Reserved</p>
        </div>
      </div>
    `,
  },
  interview_scheduled: {
    subject: '📅 Interview Scheduled - The GoJobSync',
    html: (name: string) => `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: #1a237e; padding: 32px 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">The GoJobSync</h1>
          <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 12px; letter-spacing: 3px;">CAREER PORTAL</p>
        </div>
        <div style="padding: 32px 24px;">
          <div style="text-align: center; margin-bottom: 24px;"><span style="font-size: 48px;">📅</span></div>
          <h2 style="color: #1a237e; text-align: center; margin: 0 0 16px;">Hello ${name}!</h2>
          <p style="color: #4b5563; font-size: 15px; line-height: 1.6; text-align: center;">
            Great news! Your interview has been <strong style="color: #2563eb;">scheduled</strong>. Our team will share the date, time, and meeting link shortly.
          </p>
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 24px 0; text-align: center;">
            <p style="color: #1e40af; font-size: 14px; margin: 0;"><strong>Status Updated:</strong> Interview Scheduled 📅</p>
          </div>
          <p style="color: #4b5563; font-size: 14px; line-height: 1.6;">Please keep your resume and documents ready. Good luck!</p>
        </div>
        <div style="background: #f9fafb; padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 The gojobsync.com — All Rights Reserved</p>
        </div>
      </div>
    `,
  },
};

async function sendStatusEmail(email: string, name: string, status: string) {
  const template = STATUS_EMAIL_TEMPLATES[status];
  if (!template) return; // No email for statuses like "new"

  try {
    await transporter.sendMail({
      from: `"The GoJobSync" <hr@gojobsync.com>`,
      replyTo: process.env.SMTP_EMAIL || 'thejobsyncit@gmail.com',
      to: email,
      subject: template.subject,
      html: template.html(name),
    });
    console.log(`✅ Email sent to ${email} for status: ${status}`);
  } catch (error) {
    console.error(`❌ Failed to send email to ${email}:`, error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '25', 10);
    const search = searchParams.get('search') || '';
    const sourceTab = searchParams.get('sourceTab') || 'all';

    const department = searchParams.get('department') || '';
    const stateFilter = searchParams.get('state') || '';
    const cityFilter = searchParams.get('city') || '';
    const salary = searchParams.get('salary') || '';
    const experienceFilter = searchParams.get('experience') || '';
    const employmentType = searchParams.get('employmentType') || '';
    const education = searchParams.get('education') || '';
    const noticePeriod = searchParams.get('noticePeriod') || '';
    const relocation = searchParams.get('relocation') || '';
    const diversity = searchParams.get('diversity') || '';

    const andConditions: any[] = [];

    if (search) {
      const fields = ['name', 'email', 'phone', 'currentRole'];
      if (search.includes(' OR ') || search.includes(' AND ') || search.includes(' NOT ')) {
        const orParts = search.split(/\s+OR\s+/i);
        const orConditions = orParts.map(part => {
          const andParts = part.split(/\s+AND\s+/i);
          const andConditionsList = andParts.map(term => {
            const isNot = term.trim().toUpperCase().startsWith('NOT ');
            const actualTerm = isNot ? term.trim().substring(4).trim() : term.trim();
            const cleanTerm = actualTerm.replace(/^"|"$/g, '');

            const fieldConditions = fields.map(f => ({
              [f]: { contains: cleanTerm, mode: 'insensitive' }
            }));

            if (isNot) {
              return { NOT: { OR: fieldConditions } };
            } else {
              return { OR: fieldConditions };
            }
          });

          return andConditionsList.length > 1 ? { AND: andConditionsList } : andConditionsList[0];
        });
        andConditions.push({ OR: orConditions });
      } else {
        andConditions.push({
          OR: fields.map(f => ({ [f]: { contains: search, mode: 'insensitive' } }))
        });
      }
    }

    // Advanced filters
    if (department) {
      andConditions.push({ currentRole: { contains: department.split(' ')[0], mode: 'insensitive' } }); // Approximate matching
    }
    if (stateFilter) {
      andConditions.push({ location: { contains: stateFilter, mode: 'insensitive' } });
    }
    if (cityFilter) {
      andConditions.push({
        OR: [
          { location: { contains: cityFilter, mode: 'insensitive' } },
          { preferredLocations: { contains: cityFilter, mode: 'insensitive' } }
        ]
      });
    }
    if (salary) {
      andConditions.push({ expectedSalary: { contains: salary, mode: 'insensitive' } });
    }
    if (experienceFilter) {
      if (experienceFilter === 'fresher') {
        andConditions.push({ OR: [{ experience: '0' }, { experience: 'fresher' }, { experience: { contains: 'fresher', mode: 'insensitive' } }] });
      } else {
        andConditions.push({ NOT: { OR: [{ experience: '0' }, { experience: 'fresher' }] } });
      }
    }
    if (education) {
      andConditions.push({ education: { contains: education, mode: 'insensitive' } });
    }
    if (noticePeriod) {
      andConditions.push({ noticePeriod: { contains: noticePeriod, mode: 'insensitive' } });
    }
    if (diversity && diversity !== 'Any Gender') {
      andConditions.push({ gender: { equals: diversity, mode: 'insensitive' } });
    }

    if (sourceTab === 'applied') {
      andConditions.push({
        OR: [
          { source: 'applied' },
          { appliedFor: { not: null } }
        ]
      });
    } else if (sourceTab === 'new_register') {
      andConditions.push({ source: 'portal_registration' });
    } else if (sourceTab === 'registered') {
      andConditions.push({
        source: { notIn: ['applied', 'excel_upload'] },
        appliedFor: null
      });
    } else if (sourceTab === 'excel_upload') {
      andConditions.push({ source: 'excel_upload' });
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {};
    let data, total;

    if (sourceTab === 'new_register') {
      const caConditions: any[] = [];
      if (search) {
        caConditions.push({
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
          ]
        });
      }
      if (stateFilter) {
        caConditions.push({ location: { contains: stateFilter, mode: 'insensitive' } });
      }
      if (cityFilter) {
        caConditions.push({ location: { contains: cityFilter, mode: 'insensitive' } });
      }
      const caWhere: any = caConditions.length > 0 ? { AND: caConditions } : {};

      const skip = (page - 1) * limit;

      const [caData, caTotal] = await Promise.all([
        (prisma as any).candidateAccount.findMany({
          where: caWhere,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            subscriptions: {
              where: { status: 'active' },
              select: { id: true, amount: true, totalAmount: true, planName: true, razorpayOrderId: true, status: true, expiresAt: true }
            }
          }
        }),
        (prisma as any).candidateAccount.count({ where: caWhere })
      ]);

      data = caData.map((a: any) => {
        const passInfo = classifyCandidatePass(a.subscriptions, a.source);
        return {
          id: a.id,
          name: a.name,
          email: a.email,
          phone: a.phone,
          skills: a.skills || '[]',
          experience: a.experience || '',
          education: a.education || '',
          location: a.location || 'Not specified',
          currentRole: a.headline || '',
          source: 'portal_registration',
          status: 'new',
          createdAt: a.createdAt || new Date(),
          resumeUrl: a.resumeUrl || null,
          isPaid: passInfo.isPaid,
          hasPaidCareer: passInfo.hasPaidCareer,
          hasPaidJobFair: passInfo.hasPaidJobFair,
          hasFreeJobFair: passInfo.hasFreeJobFair,
          isFreePass: passInfo.isFreePass,
          passType: passInfo.passType,
          passName: passInfo.passName
        };
      });
      total = caTotal;
    } else {
      const skip = (page - 1) * limit;

      const [candData, candTotal] = await Promise.all([
        prisma.candidate.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            assignedSupport: { select: { id: true, name: true } },
            requirement: { select: { title: true } }
          } as any
        }),
        prisma.candidate.count({ where })
      ]);

      const emails = candData.map((c: any) => c.email).filter(Boolean);
      const accountsWithSub = await (prisma as any).candidateAccount.findMany({
        where: { email: { in: emails } },
        select: {
          email: true,
          subscriptions: {
            where: { status: 'active' },
            select: { amount: true, totalAmount: true, planName: true, razorpayOrderId: true, status: true, expiresAt: true, features: true }
          }
        }
      });

      const accMap = new Map<string, any>(accountsWithSub.map((acc: any) => [acc.email, acc]));

      data = candData.map((c: any) => {
        const acc = accMap.get(c.email);
        const passInfo = classifyCandidatePass(acc?.subscriptions, c.source);
        return {
          ...c,
          isPaid: passInfo.isPaid,
          hasPaidCareer: passInfo.hasPaidCareer,
          hasPaidJobFair: passInfo.hasPaidJobFair,
          hasFreeJobFair: passInfo.hasFreeJobFair,
          isFreePass: passInfo.isFreePass,
          passType: passInfo.passType,
          passName: passInfo.passName
        };
      });
      total = candTotal;
    }

    // Advanced Filters for Summary
    const advancedFiltersForSummary: any[] = [];
    if (department) {
      advancedFiltersForSummary.push({ currentRole: { contains: department.split(' ')[0], mode: 'insensitive' } });
    }
    if (stateFilter) {
      advancedFiltersForSummary.push({ location: { contains: stateFilter, mode: 'insensitive' } });
    }
    if (cityFilter) {
      advancedFiltersForSummary.push({
        OR: [
          { location: { contains: cityFilter, mode: 'insensitive' } },
          { preferredLocations: { contains: cityFilter, mode: 'insensitive' } }
        ]
      });
    }
    if (salary) {
      advancedFiltersForSummary.push({ expectedSalary: { contains: salary, mode: 'insensitive' } });
    }
    if (experienceFilter) {
      if (experienceFilter === 'fresher') {
        advancedFiltersForSummary.push({ OR: [{ experience: '0' }, { experience: 'fresher' }, { experience: { contains: 'fresher', mode: 'insensitive' } }] });
      } else {
        advancedFiltersForSummary.push({ NOT: { OR: [{ experience: '0' }, { experience: 'fresher' }] } });
      }
    }
    if (education) {
      advancedFiltersForSummary.push({ education: { contains: education, mode: 'insensitive' } });
    }
    if (noticePeriod) {
      advancedFiltersForSummary.push({ noticePeriod: { contains: noticePeriod, mode: 'insensitive' } });
    }
    if (diversity && diversity !== 'Any Gender') {
      advancedFiltersForSummary.push({ gender: { equals: diversity, mode: 'insensitive' } });
    }

    const summaryWhere: any = {};
    const summaryAndConditions: any[] = [...advancedFiltersForSummary];

    if (search) {
      const fields = ['name', 'email', 'phone', 'currentRole'];
      if (search.includes(' OR ') || search.includes(' AND ') || search.includes(' NOT ')) {
        const orParts = search.split(/\s+OR\s+/i);
        const orConditions = orParts.map(part => {
          const andParts = part.split(/\s+AND\s+/i);
          const andConditionsList = andParts.map(term => {
            const isNot = term.trim().toUpperCase().startsWith('NOT ');
            const actualTerm = isNot ? term.trim().substring(4).trim() : term.trim();
            const cleanTerm = actualTerm.replace(/^"|"$/g, '');

            const fieldConditions = fields.map(f => ({
              [f]: { contains: cleanTerm, mode: 'insensitive' }
            }));

            if (isNot) {
              return { NOT: { OR: fieldConditions } };
            } else {
              return { OR: fieldConditions };
            }
          });

          return andConditionsList.length > 1 ? { AND: andConditionsList } : andConditionsList[0];
        });
        summaryAndConditions.push({ OR: orConditions });
      } else {
        summaryAndConditions.push({
          OR: fields.map(f => ({ [f]: { contains: search, mode: 'insensitive' } }))
        });
      }
    }

    if (summaryAndConditions.length > 0) {
      summaryWhere.AND = summaryAndConditions;
    }
    const [allCount, appliedCount, newRegisterCount, registeredCount, excelCount] = await Promise.all([
      prisma.candidate.count({ where: summaryWhere }),
      prisma.candidate.count({
        where: {
          AND: [
            summaryWhere,
            { OR: [{ source: 'applied' }, { appliedFor: { not: null } }] }
          ]
        }
      }),
      (prisma as any).candidateAccount.count({
        where: search ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } }
          ]
        } : {}
      }),
      prisma.candidate.count({
        where: {
          AND: [
            summaryWhere,
            { source: { notIn: ['applied', 'excel_upload'] }, appliedFor: null }
          ]
        }
      }),
      prisma.candidate.count({
        where: {
          AND: [
            summaryWhere,
            { source: 'excel_upload' }
          ]
        }
      }),
    ]);

    return NextResponse.json({
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      summary: {
        all: allCount,
        applied: appliedCount,
        new_register: newRegisterCount,
        registered: registeredCount,
        excel_upload: excelCount
      }
    });
  } catch (error: any) {
    console.error('Candidate API GET Error:', error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, ...data } = await request.json();

    const oldCandidate = await prisma.candidate.findUnique({
      where: { id },
      select: { status: true }
    });

    const candidate = await prisma.candidate.update({
      where: { id },
      data,
      include: { requirement: { select: { title: true } } }
    });

    // Send auto email in background (fire-and-forget, don't block the response)
    if (data.status) {
      sendStatusEmail(candidate.email, candidate.name, data.status).catch(() => { });

      if (oldCandidate && oldCandidate.status !== data.status && candidate.phone) {
        notifyCandidateStatusChange(
          candidate.phone,
          candidate.name,
          candidate.requirement?.title || 'Job Application',
          data.status
        ).catch(console.error);
      }
    }

    return NextResponse.json(candidate);
  } catch (error: any) {
    console.error('Candidate API GET Error:', error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    await prisma.candidate.delete({ where: { id } });
    return NextResponse.json({ message: 'Candidate deleted' });
  } catch (error: any) {
    console.error('Candidate API GET Error:', error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
