export const dynamic = 'force-dynamic';
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireCandidateSession } from '@/lib/mobileBridge';

const reportSchema = z.object({
  reason: z.enum(['fake_job', 'asks_for_money', 'offensive', 'other']),
  details: z.string().trim().max(1000).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const who = await requireCandidateSession(req);
  if ('error' in who) return who.error;

  const { id: jobId } = await context.params;
  const raw = await req.json().catch(() => ({}));
  const parsed = reportSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid report' }, { status: 400 });
  }

  const job = await prisma.jobRequirement.findUnique({
    where: { id: jobId },
    select: { id: true, clientId: true },
  });
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  await prisma.$executeRaw`
    INSERT INTO "JobReport" ("id", "jobRequirementId", "clientId", "candidateAccountId", "reason", "details")
    VALUES (${crypto.randomUUID()}, ${job.id}, ${job.clientId}, ${who.id}, ${parsed.data.reason}, ${parsed.data.details || null})
  `;

  return NextResponse.json({ ok: true, message: 'Thank you. Our team will review this report.' });
}

