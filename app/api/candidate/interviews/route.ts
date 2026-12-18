import { NextRequest, NextResponse } from 'next/server';
import { requireCandidate } from '@/lib/mobileApi';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;

  const interviews = await prisma.interview.findMany({
    where: { candidateApplication: { is: { candidateAccountId: auth.candidateId } } },
    include: {
      candidateApplication: { select: { id: true, status: true } },
      requirement: {
        select: {
          id: true,
          title: true,
          client: { select: { companyName: true } },
        },
      },
    },
    orderBy: { scheduledAt: 'asc' },
  });
  return NextResponse.json(interviews.map((interview) => ({
    ...interview,
    jobTitle: interview.requirement.title,
    companyName: interview.requirement.client.companyName,
    applicationStatus: interview.candidateApplication?.status ?? null,
  })));
}
