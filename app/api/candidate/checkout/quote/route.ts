import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { computeServerPackageQuote } from '@/lib/candidatePackages';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const packageId = searchParams.get('packageId');
    const planName = searchParams.get('planName');

    let pkg: any = null;
    if (packageId) {
      pkg = await (prisma as any).package.findUnique({ where: { id: packageId } });
    }
    if (!pkg && planName) {
      pkg = await (prisma as any).package.findFirst({
        where: { name: { equals: planName, mode: 'insensitive' } },
      });
    }

    const quote = computeServerPackageQuote({ pkg, packageId, planName });
    if (!quote) {
      return NextResponse.json({ error: 'Unknown package' }, { status: 404 });
    }

    return NextResponse.json(
      {
        packageKey: quote.packageKey,
        packageId: quote.packageId,
        planName: quote.planName,
        baseAmount: quote.baseAmount,
        gstRate: quote.gstRate,
        gstAmount: quote.gstAmount,
        discountAmount: quote.discountAmount,
        totalAmount: quote.totalAmount,
        amountInPaise: quote.amountInPaise,
        durationDays: quote.durationDays,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to compute package quote' },
      { status: 500 }
    );
  }
}

