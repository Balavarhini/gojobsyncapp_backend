export const dynamic = 'force-dynamic';
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireCandidateSession } from '@/lib/mobileBridge';

const blockSchema = z.object({
  companyName: z.string().trim().min(1).max(200),
});

export async function POST(req: NextRequest) {
  const who = await requireCandidateSession(req);
  if ('error' in who) return who.error;

  const raw = await req.json().catch(() => ({}));
  const parsed = blockSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Company name is required.' }, { status: 400 });
  }

  await prisma.$executeRaw`
    INSERT INTO "CandidateBlockedCompany" ("id", "candidateAccountId", "companyName")
    VALUES (${crypto.randomUUID()}, ${who.id}, ${parsed.data.companyName})
    ON CONFLICT ("candidateAccountId", "companyName") DO NOTHING
  `;

  return NextResponse.json({ ok: true, message: `${parsed.data.companyName} has been blocked.` });
}

