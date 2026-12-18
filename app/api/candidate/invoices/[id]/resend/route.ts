import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyCandidateAuth } from '@/lib/auth';
import { sendPurchaseConfirmationEmail } from '@/lib/purchaseEmail';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await verifyCandidateAuth(req);
  if (!auth.success) {
    return auth.response!;
  }

  const { id } = await context.params;
  const invoice = await (prisma as any).candidateInvoice.findUnique({
    where: { id },
    select: { id: true, candidateAccountId: true },
  });

  if (!invoice) {
    return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
  }
  if (invoice.candidateAccountId !== auth.data!.candidateId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const res = await sendPurchaseConfirmationEmail(invoice.id);
  return NextResponse.json(res, { status: res.sent ? 200 : 500 });
}

