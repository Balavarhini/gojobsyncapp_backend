import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate, serializeJob } from '@/lib/mobileApi';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  const { id } = await ctx.params;

  const job = await prisma.jobRequirement.findUnique({
    where: { id },
    include: { client: { select: { companyName: true, industry: true } } },
  });
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

  const [app, save] = await Promise.all([
    prisma.candidateApplication.findFirst({ where: { candidateAccountId: auth.candidateId, requirementId: id }, select: { id: true } }),
    prisma.candidateSavedJob.findFirst({ where: { candidateAccountId: auth.candidateId, requirementId: id }, select: { id: true } }),
  ]);
  return NextResponse.json(serializeJob(job, { applied: !!app, saved: !!save }));
}
