import { NextRequest, NextResponse } from 'next/server';
import { requireCandidate } from '@/lib/mobileApi';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  const { id } = await params;
  const interview = await prisma.interview.findUnique({
    where: { id },
    include: {
      candidateApplication: { select: { candidateAccountId: true, id: true, status: true } },
      requirement: {
        select: {
          id: true,
          title: true,
          location: true,
          client: { select: { companyName: true } },
        },
      },
    },
  });
  if (!interview || interview.candidateApplication?.candidateAccountId !== auth.candidateId) {
    return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
  }
  return NextResponse.json({
    ...interview,
    jobTitle: interview.requirement.title,
    companyName: interview.requirement.client.companyName,
    applicationStatus: interview.candidateApplication.status,
  });
}
