import { prisma } from '@/lib/db';
import { resolveCanonicalPackage } from '@/lib/candidatePackages';
import {
  generateSequentialInvoiceNumber,
  sendPurchaseConfirmationEmail,
} from '@/lib/purchaseEmail';

export async function finalizeVerifiedCandidatePayment(params: {
  candidateId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature?: string | null;
}) {
  const { candidateId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = params;

  const subscription = await (prisma as any).candidateSubscription.findFirst({
    where: {
      razorpayOrderId,
      candidateAccountId: candidateId,
    },
  });

  if (!subscription) {
    return { notFound: true as const };
  }

  const canonical = resolveCanonicalPackage({
    planName: subscription.planName,
    features: subscription.features,
  });

  // Check if invoice already exists for this payment ID or order (idempotent)
  const existingInvoice = await (prisma as any).candidateInvoice.findFirst({
    where: {
      OR: [
        { razorpayPaymentId },
        ...(subscription.status === 'active'
          ? [{ razorpayOrderId, candidateAccountId: candidateId }]
          : []),
      ],
    },
  });

  if (subscription.status === 'active' && existingInvoice) {
    const cand = await (prisma as any).candidateAccount.findUnique({
      where: { id: candidateId },
      select: { portfolioSlug: true },
    });
    return {
      success: true,
      alreadyVerified: true,
      subscription,
      invoice: existingInvoice,
      packageKey: canonical?.key || null,
      portfolioSlug: cand?.portfolioSlug || null,
      emailSent: existingInvoice.emailStatus === 'sent',
    };
  }

  // 1. Activate subscription
  const activeSubscription =
    subscription.status === 'active'
      ? subscription
      : await (prisma as any).candidateSubscription.update({
          where: { id: subscription.id },
          data: {
            status: 'active',
            razorpayPaymentId,
            ...(razorpaySignature ? { razorpaySignature } : {}),
          },
        });

  const candidate = await (prisma as any).candidateAccount.findUnique({
    where: { id: candidateId },
  });

  // 2. Create invoice if not already created
  let invoice = existingInvoice;
  if (!invoice) {
    const invoiceNumber = await generateSequentialInvoiceNumber();
    const gstRate =
      subscription.amount > 0
        ? Math.round((Number(subscription.gstAmount || 0) / Number(subscription.amount)) * 100)
        : 18;

    invoice = await (prisma as any).candidateInvoice.create({
      data: {
        invoiceNumber,
        candidateAccountId: candidateId,
        candidateName: candidate?.name || 'Candidate',
        email: candidate?.email || '',
        packageId: canonical?.defaultId || canonical?.key || null,
        planName: subscription.planName,
        razorpayOrderId,
        razorpayPaymentId,
        amount: subscription.amount,
        gstRate,
        gstAmount: subscription.gstAmount,
        totalAmount: subscription.totalAmount,
        status: 'paid',
        emailStatus: 'pending',
        paidAt: new Date(),
      },
    });

    const pdfUrl = `/api/candidate/invoices/${invoice.id}/pdf`;
    invoice = await (prisma as any).candidateInvoice.update({
      where: { id: invoice.id },
      data: { pdfUrl },
    });
  }

  // 3. Activate ONLY the entitlements belonging to the verified package
  const updateData: any = {};
  const featsStr = String(subscription.features || '[]');

  const unlocksResume = canonical
    ? canonical.unlocks.resumeBuilder || canonical.unlocks.atsScore
    : featsStr.includes('__FEAT__:resume') || featsStr.includes('__FOCUS__:resume');

  const unlocksPortfolio = canonical
    ? canonical.unlocks.portfolio
    : featsStr.includes('__FEAT__:portfolio') || featsStr.includes('__FOCUS__:portfolio');

  const unlocksEnrollment = canonical
    ? canonical.unlocks.enrollmentPackage || canonical.unlocks.hrContacts
    : featsStr.includes('__FEAT__:hr_contacts') ||
      featsStr.includes('__FOCUS__:enrollment_package');

  if (unlocksResume) {
    updateData.hasResumePackage = true;
  }

  if (unlocksPortfolio) {
    updateData.hasPortfolioPackage = true;
    if (!candidate?.portfolioSlug) {
      const baseSlug =
        (candidate?.name || 'user')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '') || 'candidate';
      const randomStr = Math.random().toString(36).substring(2, 6);
      updateData.portfolioSlug = `${baseSlug}-${randomStr}`;
    }
  }

  if (unlocksEnrollment) {
    updateData.hasHrContactPackage = true;
    updateData.hrContactUnlocksLeft = Math.max(Number(candidate?.hrContactUnlocksLeft || 0), 5);
  }

  if (Object.keys(updateData).length > 0) {
    await (prisma as any).candidateAccount.update({
      where: { id: candidateId },
      data: updateData,
    });
  }

  // 4. Send purchase confirmation email with PDF invoice (non-blocking if SMTP fails)
  const emailRes = await sendPurchaseConfirmationEmail(invoice.id);
  const latestInvoice = await (prisma as any).candidateInvoice.findUnique({
    where: { id: invoice.id },
  });

  return {
    success: true,
    alreadyVerified: false,
    subscription: activeSubscription,
    invoice: latestInvoice || invoice,
    packageKey: canonical?.key || null,
    portfolioSlug: updateData.portfolioSlug || candidate?.portfolioSlug || null,
    emailSent: emailRes.sent,
    emailError: emailRes.error || null,
  };
}

