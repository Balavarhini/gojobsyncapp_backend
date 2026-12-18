import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';
import { syncEmployerJobToRequirement } from '@/lib/employerJobSync';

export async function POST(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await req.json();
    const { candidateId, jobId, source } = body;

    if (!candidateId) {
      return NextResponse.json({ error: 'candidateId is required' }, { status: 400 });
    }

    // Resolve requirementId
    let requirementId: string | null = null;
    if (jobId) {
      const existingReq = await prisma.jobRequirement.findUnique({
        where: { id: jobId }
      });
      if (existingReq) {
        requirementId = existingReq.id;
      } else {
        const synced = await syncEmployerJobToRequirement(jobId);
        if (synced) {
          requirementId = synced.id;
        }
      }
    }

    // If still no requirement, fallback to employer's first active requirement or employerJob
    if (!requirementId) {
      const employer = await prisma.employer.findUnique({
        where: { id: employerId },
        include: { jobs: { take: 1, orderBy: { createdAt: 'desc' } } }
      });
      if (employer?.jobs?.[0]) {
        const synced = await syncEmployerJobToRequirement(employer.jobs[0].id);
        if (synced) requirementId = synced.id;
      }
    }

    const isCrm = source === 'crm' || String(candidateId).startsWith('crm-');
    const cleanCandId = String(candidateId).replace('crm-', '');

    if (isCrm) {
      // Update CRM Candidate record
      const crmCand = await prisma.candidate.findUnique({
        where: { id: cleanCandId }
      });

      if (!crmCand) {
        return NextResponse.json({ error: 'Candidate not found in CRM pool' }, { status: 404 });
      }

      await prisma.candidate.update({
        where: { id: cleanCandId },
        data: {
          status: 'shortlisted',
          ...(requirementId ? { appliedFor: requirementId } : {})
        }
      });
    } else {
      // Portal CandidateAccount
      const candAccount = await prisma.candidateAccount.findUnique({
        where: { id: cleanCandId }
      });

      if (!candAccount) {
        return NextResponse.json({ error: 'Candidate account not found' }, { status: 404 });
      }

      // Check existing application
      const existing = await (prisma as any).candidateApplication.findFirst({
        where: {
          candidateAccountId: cleanCandId,
          ...(requirementId ? { requirementId } : {})
        }
      });

      if (existing) {
        await (prisma as any).candidateApplication.update({
          where: { id: existing.id },
          data: { status: 'shortlisted', updatedAt: new Date() }
        });
      } else {
        await (prisma as any).candidateApplication.create({
          data: {
            candidateAccountId: cleanCandId,
            requirementId: requirementId || null,
            status: 'shortlisted',
            coverNote: 'Shortlisted by employer from AI-Matched Talent Pool',
            appliedAt: new Date()
          }
        });
      }

      // Track usage on employer's active subscription
      await (prisma as any).employerSubscription.updateMany({
        where: { employerId, status: 'active' },
        data: { resumeViewsUsed: { increment: 1 } }
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Candidate successfully shortlisted to your pipeline!'
    });
  } catch (error: any) {
    console.error('[Shortlist Candidate Error]:', error);
    return NextResponse.json({ error: error.message || 'Failed to shortlist candidate' }, { status: 500 });
  }
}

