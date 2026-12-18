import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyCandidateAuth } from '@/lib/auth';
import { generateCandidateInvoicePdfBuffer } from '@/lib/candidateInvoicePdf';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyCandidateAuth(req);
    if (!auth.success) {
      return auth.response!;
    }

    const { id } = await context.params;
    const invoice = await (prisma as any).candidateInvoice.findUnique({
      where: { id },
      include: {
        candidateAccount: {
          select: { name: true, email: true, phone: true, location: true, city: true, state: true },
        },
      },
    });

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }
    if (invoice.candidateAccountId !== auth.data!.candidateId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const pdfBuffer = generateCandidateInvoicePdfBuffer({
      invoiceNumber: invoice.invoiceNumber,
      invoiceDate: invoice.paidAt || invoice.createdAt,
      candidateName: invoice.candidateName || invoice.candidateAccount?.name || 'Candidate',
      candidateEmail: invoice.email || invoice.candidateAccount?.email || '',
      candidatePhone: invoice.candidateAccount?.phone,
      candidateLocation:
        invoice.candidateAccount?.location ||
        [invoice.candidateAccount?.city, invoice.candidateAccount?.state].filter(Boolean).join(', '),
      packageName: invoice.planName,
      razorpayOrderId: invoice.razorpayOrderId,
      razorpayPaymentId: invoice.razorpayPaymentId,
      amount: invoice.amount,
      gstRate: invoice.gstRate ?? 18,
      gstAmount: invoice.gstAmount,
      totalAmount: invoice.totalAmount,
      status: invoice.status === 'paid' ? 'PAID' : invoice.status,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${invoice.invoiceNumber}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err: any) {
    console.error('[invoice-pdf] Error:', err?.message || err);
    return NextResponse.json({ error: 'Failed to generate PDF invoice' }, { status: 500 });
  }
}

