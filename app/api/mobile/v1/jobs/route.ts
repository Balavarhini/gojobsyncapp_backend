import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate, serializeJob } from '@/lib/mobileApi';

export const dynamic = 'force-dynamic';

// GET /api/mobile/v1/jobs?q=&location=&page=1&limit=20
export async function GET(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;

  const sp = new URL(req.url).searchParams;
  const q = (sp.get('q') ?? '').trim().slice(0, 80);
  const location = (sp.get('location') ?? '').trim().slice(0, 80);
  const page = Math.max(1, parseInt(sp.get('page') ?? '1', 10) || 1);
  const limit = Math.min(30, Math.max(1, parseInt(sp.get('limit') ?? '20', 10) || 20));

  const where: any = { status: 'open' };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { skills: { contains: q, mode: 'insensitive' } },
      { client: { companyName: { contains: q, mode: 'insensitive' } } },
    ];
  }
  if (location) where.location = { contains: location, mode: 'insensitive' };

  const rows = await prisma.jobRequirement.findMany({
    where,
    include: { client: { select: { companyName: true, industry: true } } },
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * limit,
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  const pageRows = rows.slice(0, limit);
  const ids = pageRows.map((r) => r.id);

  const [apps, saves] = await Promise.all([
    prisma.candidateApplication.findMany({
      where: { candidateAccountId: auth.candidateId, requirementId: { in: ids } },
      select: { requirementId: true },
    }),
    prisma.candidateSavedJob.findMany({
      where: { candidateAccountId: auth.candidateId, requirementId: { in: ids } },
      select: { requirementId: true },
    }),
  ]);
  const applied = new Set(apps.map((a) => a.requirementId));
  const saved = new Set(saves.map((s) => s.requirementId));

  return NextResponse.json({
    jobs: pageRows.map((r) => serializeJob(r, { applied: applied.has(r.id), saved: saved.has(r.id) })),
    page,
    hasMore,
  });
}
