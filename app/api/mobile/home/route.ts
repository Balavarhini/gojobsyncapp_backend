export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { verifyCandidateAuth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { JOB_SELECT, toMobileJob } from '@/lib/mobileBridge';

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyCandidateAuth(req);
    const candidateId = auth.success && auth.data?.candidateId ? auth.data.candidateId : null;

    const jobsPromise = prisma.jobRequirement.findMany({
      where: { status: 'open' },
      select: JOB_SELECT,
      orderBy: { createdAt: 'desc' },
      take: 40,
    });

    let candidateLoc = '';
    if (candidateId) {
      const account = await (prisma as any).candidateAccount.findUnique({
        where: { id: candidateId },
        select: { city: true, location: true },
      });
      candidateLoc = (account?.city || account?.location || '').trim();
    }

    const appsPromise = candidateId
      ? prisma.candidateApplication.findMany({
          where: { candidateAccountId: candidateId },
          select: {
            id: true,
            status: true,
            appliedAt: true,
            requirementId: true,
            requirement: {
              select: {
                id: true,
                title: true,
                location: true,
                salaryRange: true,
                experience: true,
                client: { select: { companyName: true } },
              },
            },
          },
          orderBy: { appliedAt: 'desc' },
          take: 25,
        })
      : Promise.resolve([]);

    const nearbyPromise = candidateLoc
      ? prisma.jobRequirement.count({
          where: {
            status: 'open',
            location: { contains: candidateLoc, mode: 'insensitive' },
          },
        })
      : Promise.resolve(0);

    const unreadPromise = candidateId
      ? (prisma as any).candidateMessage.count({
          where: {
            candidateAccountId: candidateId,
            senderType: { not: 'candidate' },
            isRead: false,
          },
        }).catch(() => 0)
      : Promise.resolve(0);

    const [rawJobs, applications, nearbyCount, unreadMessages] = await Promise.all([
      jobsPromise,
      appsPromise,
      nearbyPromise,
      unreadPromise,
    ]);

    const jobs = rawJobs.map(toMobileJob);

    return NextResponse.json(
      {
        jobs,
        applications,
        nearbyCount,
        unreadMessages,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (e) {
    console.error('mobile home error', e);
    return NextResponse.json({ error: 'Failed to load home data' }, { status: 500 });
  }
}

