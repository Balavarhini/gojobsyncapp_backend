import { NextRequest, NextResponse, after } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';
import { syncEmployerJobToRequirement } from '@/lib/employerJobSync';
import { dispatchNewJobAlert } from '@/lib/bulkJobMailer';
import { encodeExternalApplyUrl, stripApplyMetadata } from '@/lib/jobApplyUtils';
import { cleanLocation } from '@/lib/formatters';

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const employerId = await getEmployerId(req);
  if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const rawJobs = await prisma.employerJob.findMany({
    where: { employerId },
    orderBy: { createdAt: 'desc' },
  });

  // Calculate applicants count and deduplicate identical active jobs
  const employer = await prisma.employer.findUnique({ where: { id: employerId } });
  let jobsWithMetrics = rawJobs;

  if (employer) {
    const clients = await prisma.client.findMany({
      where: {
        OR: [
          { email: { equals: (employer.email || '').trim().toLowerCase(), mode: 'insensitive' } },
          { companyName: { equals: (employer.companyName || '').trim(), mode: 'insensitive' } }
        ]
      }
    });
    const clientIds = clients.map(c => c.id);
    const reqs = await prisma.jobRequirement.findMany({
      where: { clientId: { in: clientIds } },
      select: { id: true, title: true }
    });
    const reqIds = reqs.map(r => r.id);

    const apps = await prisma.candidateApplication.findMany({
      where: { requirementId: { in: reqIds } },
      select: { requirementId: true, requirement: { select: { title: true } } }
    });

    const countByNormTitle = new Map<string, number>();
    apps.forEach(a => {
      const t = (a.requirement?.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (t) countByNormTitle.set(t, (countByNormTitle.get(t) || 0) + 1);
    });

    jobsWithMetrics = rawJobs.map((j: any) => {
      const normTitle = (j.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
      return {
        ...j,
        applicantsCount: countByNormTitle.get(normTitle) || 0
      };
    });
  }

  // Deduplicate jobs by unique title so duplicate posts don't appear double in All Jobs list
  const seenJobTitles = new Set<string>();
  const deduplicatedJobs: typeof jobsWithMetrics = [];
  for (const job of jobsWithMetrics) {
    const normKey = `${(job.title || '').trim().toLowerCase().replace(/\s+/g, ' ')}:::${job.status}`;
    if (!seenJobTitles.has(normKey)) {
      seenJobTitles.add(normKey);
      deduplicatedJobs.push(job);
    }
  }

  return NextResponse.json({ jobs: deduplicatedJobs });
}

export async function POST(req: NextRequest) {
  const employerId = await getEmployerId(req);
  if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  try {
    const body = await req.json();
    const { id, title, description, skills, experience, location, salaryRange, jobType, field, openings, scheduledAt, hrName, hrEmail, hrPhone, hrWhatsapp, isDraft, applyMethod, externalApplyUrl } = body;

    const draftMode = Boolean(isDraft || body.status === 'draft');

    if (draftMode) {
      if (!title || !title.trim()) {
        return NextResponse.json({ error: 'Job title is required to save a draft' }, { status: 400 });
      }
    } else {
      if (!title || !description || !location || !field) {
        return NextResponse.json({ error: 'Title, description, location and field are required' }, { status: 400 });
      }
    }

    let finalDescription = stripApplyMetadata(description || (draftMode ? `Draft for ${title.trim()}` : ''));
    if (applyMethod === 'external' && externalApplyUrl) {
      finalDescription = `${finalDescription}\n\n${encodeExternalApplyUrl(externalApplyUrl)}`.trim();
    }

    const finalLocation = cleanLocation(location || (draftMode ? 'Not specified' : 'India'));
    const finalField = field || (draftMode ? 'General' : '');
    const finalExperience = experience || 'Any';
    const finalSalary = salaryRange || 'Negotiable';
    const finalJobType = jobType || 'full-time';
    const numOpenings = parseInt(String(openings || 1), 10) || 1;

    // Check subscription plan if publishing (not saving as draft)
    let activeSub: any = null;
    if (!draftMode) {
      const activeSubs = await (prisma as any).employerSubscription.findMany({
        where: {
          employerId,
          status: 'active',
          planType: 'job_posting',
          expiresAt: { gt: new Date() }
        },
        orderBy: { createdAt: 'asc' } // Use oldest valid one first
      });

      activeSub = activeSubs.find((sub: any) => sub.jobsUsed < sub.jobsAllowed);

      if (!activeSub) {
        return NextResponse.json({ error: 'No active job posting package found or limits reached. Please purchase a new package.' }, { status: 403 });
      }
    }

    let skillsString = '[]';
    if (Array.isArray(skills)) {
      skillsString = JSON.stringify(skills);
    } else if (typeof skills === 'string') {
      const trimmed = skills.trim();
      if (trimmed.startsWith('[')) {
        skillsString = trimmed;
      } else if (trimmed) {
        skillsString = JSON.stringify(trimmed.split(',').map((s: string) => s.trim()).filter(Boolean));
      }
    }

    // Identify target existing job (by provided ID or matching recent draft for auto-save)
    let targetJobId = id;
    if (!targetJobId && draftMode) {
      const existingDraft = await (prisma as any).employerJob.findFirst({
        where: { employerId, title: title.trim(), status: 'draft' },
        orderBy: { updatedAt: 'desc' }
      });
      if (existingDraft) {
        targetJobId = existingDraft.id;
      }
    }

    // 1. If an existing job/draft exists, update it
    if (targetJobId) {
      const existing = await (prisma as any).employerJob.findFirst({
        where: { id: targetJobId, employerId }
      });

      if (existing) {
        const nextStatus = draftMode ? 'draft' : (scheduledAt && new Date(scheduledAt) > new Date() ? 'scheduled' : 'active');
        const updatedJob = await (prisma as any).employerJob.update({
          where: { id: existing.id },
          data: {
            title: title.trim(),
            description: finalDescription,
            skills: skillsString,
            experience: finalExperience,
            location: finalLocation,
            salaryRange: finalSalary,
            jobType: finalJobType,
            field: finalField,
            openings: numOpenings,
            hrName: hrName || null,
            hrEmail: hrEmail || null,
            hrPhone: hrPhone || null,
            hrWhatsapp: hrWhatsapp || null,
            status: nextStatus,
            scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
          }
        });

        // If transitioning from draft to published/active, consume subscription & notify when active
        if (!draftMode && existing.status === 'draft') {
          if (activeSub) {
            await (prisma as any).employerSubscription.update({
              where: { id: activeSub.id },
              data: { jobsUsed: activeSub.jobsUsed + 1 }
            });
          }

          if (nextStatus === 'active') {
            let syncedReqId = updatedJob.id;
            try {
              const synced = await syncEmployerJobToRequirement(updatedJob.id);
              if (synced?.id) syncedReqId = synced.id;
            } catch (bridgeErr) {
              console.error('Failed to bridge employer job to CRM:', bridgeErr);
            }

            const dispatchOrigin = req.nextUrl.origin;
            after(async () => {
              await dispatchNewJobAlert({
                dispatchOrigin,
                payload: {
                  jobId: syncedReqId,
                  employerId,
                  title: updatedJob.title,
                  skills,
                  location: finalLocation,
                  field: finalField,
                  jobType: finalJobType,
                  salaryRange: finalSalary,
                  openings: numOpenings,
                  experience: finalExperience,
                  description: finalDescription,
                },
              });
            });
          }
        }

        return NextResponse.json({ success: true, job: updatedJob, updated: true });
      }
    }

    // 2. Guard against accidental double-submission (within 15 seconds) for non-drafts
    if (!draftMode) {
      const recentDuplicate = await prisma.employerJob.findFirst({
        where: {
          employerId,
          title: title.trim(),
          status: { not: 'draft' },
          createdAt: { gte: new Date(Date.now() - 15 * 1000) }
        }
      });

      if (recentDuplicate) {
        return NextResponse.json({ success: true, job: recentDuplicate, deduplicated: true });
      }
    }

    // 3. Create fresh job
    const job = await (prisma as any).employerJob.create({
      data: {
        employerId,
        title: title.trim(),
        description: finalDescription,
        skills: skillsString,
        experience: finalExperience,
        location: finalLocation,
        salaryRange: finalSalary,
        jobType: finalJobType,
        field: finalField,
        openings: numOpenings,
        hrName: hrName || null,
        hrEmail: hrEmail || null,
        hrPhone: hrPhone || null,
        hrWhatsapp: hrWhatsapp || null,
        status: draftMode ? 'draft' : (scheduledAt && new Date(scheduledAt) > new Date() ? 'scheduled' : 'active'),
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      },
    });

    if (!draftMode && activeSub) {
      // Increment jobs used in the subscription
      await (prisma as any).employerSubscription.update({
        where: { id: activeSub.id },
        data: { jobsUsed: activeSub.jobsUsed + 1 }
      });
    }

    if (draftMode || job.status === 'scheduled') {
      return NextResponse.json({ success: true, job });
    }

    // Bridge: Create Client and JobRequirement so it appears in CRM & Careers
    let syncedReqId = job.id;
    try {
      const synced = await syncEmployerJobToRequirement(job.id);
      if (synced?.id) syncedReqId = synced.id;
    } catch (bridgeError) {
      console.error('Failed to bridge employer job to CRM:', bridgeError);
    }

    const dispatchOrigin = req.nextUrl.origin;
    after(async () => {
      await dispatchNewJobAlert({
        dispatchOrigin,
        payload: {
          jobId: syncedReqId,
          employerId,
          title: job.title,
          skills,
          location: finalLocation,
          field: finalField,
          jobType: finalJobType,
          salaryRange: finalSalary,
          openings: numOpenings,
          experience: finalExperience,
          description: finalDescription,
        },
      });
    });

    return NextResponse.json({ success: true, job });
  } catch (err) {
    console.error('create job error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const employerId = await getEmployerId(req);
  if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  try {
    let id: string | null = null;
    try {
      const body = await req.json();
      id = body?.id;
    } catch {
      // Body might be empty or already consumed
    }

    if (!id) {
      const url = new URL(req.url);
      id = url.searchParams.get('id');
    }

    if (!id) return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });

    const job = await (prisma as any).employerJob.findUnique({ where: { id } });

    if (job) {
      if (job.employerId !== employerId) {
        return NextResponse.json({ error: 'Job not found or unauthorized' }, { status: 403 });
      }

      await (prisma as any).employerJob.delete({ where: { id } });

      // Clean up corresponding bridged CRM JobRequirement and candidate applications
      try {
        const employer = await (prisma as any).employer.findUnique({ where: { id: employerId } });
        if (employer) {
          const client = await (prisma as any).client.findFirst({ 
            where: { 
              OR: [
                { email: employer.email },
                { companyName: employer.companyName }
              ]
            } 
          });
          if (client) {
            const requirements = await (prisma as any).jobRequirement.findMany({
              where: { clientId: client.id, title: job.title },
              orderBy: { createdAt: 'desc' },
              take: 5
            });
            for (const r of requirements) {
              await (prisma as any).candidateApplication.deleteMany({ where: { requirementId: r.id } }).catch(() => {});
              await (prisma as any).candidateSavedJob.deleteMany({ where: { requirementId: r.id } }).catch(() => {});
              await (prisma as any).interview.deleteMany({ where: { requirementId: r.id } }).catch(() => {});
              await (prisma as any).jobRequirement.delete({ where: { id: r.id } }).catch(() => {});
            }
          }
        }
      } catch (e) {
        console.error('Failed to delete bridged requirement', e);
      }

      return NextResponse.json({ success: true, message: 'Job deleted successfully' });
    }

    // Fallback: Check if this was a JobRequirement directly created under this employer's client
    const employer = await (prisma as any).employer.findUnique({ where: { id: employerId } });
    if (employer) {
      const client = await (prisma as any).client.findFirst({
        where: {
          OR: [
            { email: employer.email },
            { companyName: employer.companyName }
          ]
        }
      });
      if (client) {
        const reqJob = await (prisma as any).jobRequirement.findFirst({
          where: { id, clientId: client.id }
        });
        if (reqJob) {
          await (prisma as any).candidateApplication.deleteMany({ where: { requirementId: reqJob.id } }).catch(() => {});
          await (prisma as any).candidateSavedJob.deleteMany({ where: { requirementId: reqJob.id } }).catch(() => {});
          await (prisma as any).interview.deleteMany({ where: { requirementId: reqJob.id } }).catch(() => {});
          await (prisma as any).jobRequirement.delete({ where: { id: reqJob.id } });
          return NextResponse.json({ success: true, message: 'Job deleted successfully' });
        }
      }
    }

    return NextResponse.json({ error: 'Job not found or already deleted' }, { status: 404 });
  } catch (err: any) {
    console.error('delete job error:', err);
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const employerId = await getEmployerId(req);
  if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  try {
    const data = await req.json();
    const { id, title, description, skills, experience, location, salaryRange, jobType, field, openings, hrName, hrEmail, hrPhone, hrWhatsapp, status, applyMethod, externalApplyUrl } = data;
    const targetId = id || data.jobId;

    if (!targetId) return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });

    const existingJob = await (prisma as any).employerJob.findUnique({ where: { id: targetId } });
    if (!existingJob || existingJob.employerId !== employerId) {
      return NextResponse.json({ error: 'Job not found or unauthorized' }, { status: 403 });
    }

    // Quick status toggle (e.g. pause/reopen/close)
    if (status && (!title || !description)) {
      const updatedJob = await (prisma as any).employerJob.update({
        where: { id: targetId },
        data: { status }
      });
      try {
        await syncEmployerJobToRequirement(targetId);
      } catch (e) {}
      return NextResponse.json({ success: true, job: updatedJob });
    }

    if (!title || !description || !location || !field) {
      return NextResponse.json({ error: 'Title, description, location and field are required' }, { status: 400 });
    }

    let finalDescription = stripApplyMetadata(description);
    if (applyMethod === 'external' && externalApplyUrl) {
      finalDescription = `${finalDescription}\n\n${encodeExternalApplyUrl(externalApplyUrl)}`.trim();
    }

    const numOpenings = parseInt(String(openings || 1), 10) || 1;

    let skillsString = '[]';
    if (Array.isArray(skills)) {
      skillsString = JSON.stringify(skills);
    } else if (typeof skills === 'string') {
      const trimmed = skills.trim();
      if (trimmed.startsWith('[')) {
        skillsString = trimmed;
      } else if (trimmed) {
        skillsString = JSON.stringify(trimmed.split(',').map((s: string) => s.trim()).filter(Boolean));
      }
    }

    const updatedJob = await (prisma as any).employerJob.update({
      where: { id: targetId },
      data: {
        title,
        description: finalDescription,
        skills: skillsString,
        experience: experience || 'Any',
        location,
        salaryRange: salaryRange || 'Negotiable',
        jobType: jobType || 'full-time',
        field,
        openings: numOpenings,
        hrName,
        hrEmail,
        hrPhone,
        hrWhatsapp,
        ...(status ? { status } : {}),
      },
    });

    // Also update the bridged JobRequirement if it exists
    let syncedReqId = targetId;
    try {
      const synced = await syncEmployerJobToRequirement(targetId);
      if (synced?.id) syncedReqId = synced.id;
    } catch (e) {
      console.error('Failed to update bridged requirement', e);
    }

    if (
      (existingJob.status === 'draft' || existingJob.status === 'scheduled') &&
      updatedJob.status === 'active'
    ) {
      const dispatchOrigin = req.nextUrl.origin;
      after(async () => {
        await dispatchNewJobAlert({
          dispatchOrigin,
          payload: {
            jobId: syncedReqId,
            employerId,
            title: updatedJob.title,
            skills: updatedJob.skills,
            location: updatedJob.location,
            field: updatedJob.field,
            jobType: updatedJob.jobType,
            salaryRange: updatedJob.salaryRange,
            openings: updatedJob.openings,
            experience: updatedJob.experience,
            description: updatedJob.description,
          },
        });
      });
    }

    return NextResponse.json({ success: true, job: updatedJob });
  } catch (err) {
    console.error('update job error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
