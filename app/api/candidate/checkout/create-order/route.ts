import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { prisma } from '@/lib/db';
import { verifyCandidateAuth } from '@/lib/auth';
import {
  buildCanonicalFeatures,
  computeServerPackageQuote,
  resolveCandidateEntitlements,
} from '@/lib/candidatePackages';

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyCandidateAuth(req);
    if (!auth.success) {
      return auth.response!;
    }
    const candidateId = auth.data!.candidateId;

    const body = await req.json();
    const { candidateId: bodyCandidateId, packageId: rawPackageId, planName: rawPlanName } = body || {};

    if (bodyCandidateId && bodyCandidateId !== candidateId) {
      return NextResponse.json({ error: 'Forbidden: Candidate session mismatch' }, { status: 403 });
    }

    // 1. Resolve package strictly on server (never trust client amount)
    let pkg: any = null;
    if (rawPackageId) {
      pkg = await (prisma as any).package.findUnique({ where: { id: String(rawPackageId) } });
    }
    if (!pkg && rawPlanName) {
      pkg = await (prisma as any).package.findFirst({
        where: { name: { equals: String(rawPlanName), mode: 'insensitive' } },
      });
    }

    const quote = computeServerPackageQuote({
      pkg,
      packageId: rawPackageId,
      planName: rawPlanName,
    });

    if (!quote) {
      return NextResponse.json({ error: 'Invalid or unknown package selected.' }, { status: 400 });
    }

    // 2. Prevent charging again if candidate already has an active purchase for this package
    const account = await (prisma as any).candidateAccount.findUnique({
      where: { id: candidateId },
      include: {
        subscriptions: { orderBy: { createdAt: 'desc' }, take: 20 },
        megaJobFairRegistrations: { take: 1 },
      },
    });
    if (account && quote.packageKey) {
      const { entitlements } = resolveCandidateEntitlements(account);
      const alreadyOwned =
        (quote.packageKey === 'portfolio_generator' && entitlements.portfolio) ||
        (quote.packageKey === 'ats_resume' && entitlements.atsScore && entitlements.resumeBuilder) ||
        (quote.packageKey === 'enrollment_package' && entitlements.hrContacts) ||
        (quote.packageKey === 'career_pro_bundle' &&
          entitlements.portfolio &&
          entitlements.atsScore &&
          entitlements.mockInterview);
      if (alreadyOwned) {
        return NextResponse.json(
          { error: `You already have an active ${quote.planName} purchase.` },
          { status: 409 }
        );
      }
    }

    const razorpayKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    const razorpayKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!razorpayKeyId || !razorpayKeySecret) {
      return NextResponse.json(
        {
          error:
            'Razorpay payment gateway is not configured on the server (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing).',
          code: 'RAZORPAY_NOT_CONFIGURED',
        },
        { status: 503 }
      );
    }

    const razorpay = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    });

    let featuresList: string[] = [];
    if (quote.canonical) {
      featuresList = buildCanonicalFeatures(quote.canonical);
    } else if (pkg?.features) {
      try {
        const feats = JSON.parse(pkg.features || '[]');
        featuresList = Array.isArray(feats) ? feats : [];
      } catch {
        featuresList = [];
      }
    }

    // Always generate a fresh Razorpay Order ID for each payment attempt using the latest price
    const order = await razorpay.orders.create({
      amount: quote.amountInPaise,
      currency: 'INR',
      receipt: `receipt_${Date.now()}_${candidateId.substring(0, 5)}`,
      notes: {
        candidateId,
        packageKey: quote.packageKey || pkg?.id || 'custom',
        planName: quote.planName,
      },
    });

    console.info(
      `[checkout/create-order] candidate=${candidateId} pkg=${quote.packageKey || quote.planName} base=₹${quote.baseAmount} gst=${quote.gstRate}%(₹${quote.gstAmount}) total=₹${quote.totalAmount} paise=${order.amount} orderId=${order.id}`
    );

    await (prisma as any).candidateSubscription.create({
      data: {
        candidateAccountId: candidateId,
        planName: quote.planName,
        amount: quote.baseAmount,
        gstAmount: quote.gstAmount,
        totalAmount: quote.totalAmount,
        currency: 'INR',
        razorpayOrderId: order.id,
        status: 'pending',
        features: JSON.stringify(featuresList),
        expiresAt: new Date(Date.now() + quote.durationDays * 24 * 60 * 60 * 1000),
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: 'INR',
      keyId: razorpayKeyId,
      packageKey: quote.packageKey,
      planName: quote.planName,
      baseAmount: quote.baseAmount,
      gstRate: quote.gstRate,
      gstAmount: quote.gstAmount,
      discountAmount: quote.discountAmount,
      totalAmount: quote.totalAmount,
    });
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    return NextResponse.json(
      { error: 'Failed to create order: ' + (error as any).message },
      { status: 500 }
    );
  }
}
