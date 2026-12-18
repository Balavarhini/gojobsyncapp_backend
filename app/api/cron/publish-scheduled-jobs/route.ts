import { NextRequest, NextResponse, after } from 'next/server';
import { prisma } from '@/lib/db';
import { syncEmployerJobToRequirement } from '@/lib/employerJobSync';
import { dispatchNewJobAlert } from '@/lib/bulkJobMailer';

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized: Invalid cron secret' }, { status: 401 });
    }

    const jobsToPublish = await prisma.employerJob.findMany({
      where: {
        status: 'scheduled',
        scheduledAt: { lte: new Date() },
      },
      include: {
        employer: true,
      },
    });

    if (jobsToPublish.length === 0) {
      return NextResponse.json({ success: true, message: 'No jobs to publish' });
    }

    const publishedJobs: Array<{
      jobId: string;
      employerId: string;
      companyName: string;
      title: string;
      skills: unknown;
      location: string;
      field: string;
      jobType: string;
      salaryRange: string;
      openings: number;
      experience: string;
      description: string;
    }> = [];

    for (const job of jobsToPublish) {
      await prisma.employerJob.update({
        where: { id: job.id },
        data: { status: 'active' },
      });

      let syncedReqId = job.id;
      try {
        const synced = await syncEmployerJobToRequirement(job.id);
        if (synced?.id) syncedReqId = synced.id;
      } catch (bridgeError) {
        console.error(`Failed to bridge scheduled job ${job.id} to CRM:`, bridgeError);
      }

      publishedJobs.push({
        jobId: syncedReqId,
        employerId: job.employerId,
        companyName: job.employer.companyName || 'GoJobSync Partner Company',
        title: job.title,
        skills: job.skills,
        location: job.location,
        field: job.field || 'General',
        jobType: job.jobType || 'Full-time',
        salaryRange: job.salaryRange || 'Negotiable',
        openings: job.openings || 1,
        experience: job.experience || 'Any',
        description: job.description,
      });
    }

    const dispatchOrigin = req.nextUrl.origin;
    after(async () => {
      for (const payload of publishedJobs) {
        try {
          await dispatchNewJobAlert({ payload, dispatchOrigin });
        } catch (err) {
          console.error(`[Cron publish-scheduled-jobs] Alert failed for job ${payload.jobId}:`, err);
        }
      }
    });

    return NextResponse.json({
      success: true,
      publishedCount: publishedJobs.length,
    });
  } catch (error) {
    console.error('Cron publish-scheduled-jobs error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
