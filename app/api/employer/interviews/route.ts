import { NextRequest, NextResponse } from 'next/server';
import { getEmployerId } from '@/lib/auth';
import { getEmployerInterviewScope } from '@/lib/employerInterviewAccess';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const employerId = await getEmployerId(req);
  if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  const scope = await getEmployerInterviewScope(employerId);
  if (!scope) return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
  if (scope.clientIds.length === 0) return NextResponse.json([]);

  const interviews = await prisma.interview.findMany({
    where: { requirement: { clientId: { in: scope.clientIds } } },
    include: {
      candidateApplication: {
        include: {
          candidateAccount: { select: { id: true, name: true, email: true, phone: true } },
        },
      },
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
  return NextResponse.json(interviews);
}
