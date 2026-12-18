import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';

export async function GET(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const invoices = await (prisma as any).candidateInvoice.findMany({
    where: { candidateAccountId: who.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ invoices });
}

