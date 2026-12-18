import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';

function getPlanLimits(planName: string) {
  // Fallback hardcoded limits (used when no packageId provided)
  const plan = planName.trim();
  
  if (plan === 'Single Post' || plan === 'Trial Pack') {
    return { planType: 'job_posting', jobsAllowed: 1, resumeViewsAllowed: 0, durationDays: 30 };
  } else if (plan === 'Standard') {
    return { planType: 'job_posting', jobsAllowed: 2, resumeViewsAllowed: 0, durationDays: 30 }; // 1 + 1 (1 Free)
  } else if (plan === '3-Job Pack') {
    return { planType: 'job_posting', jobsAllowed: 3, resumeViewsAllowed: 0, durationDays: 30 };
  } else if (plan === 'Classified') {
    return { planType: 'job_posting', jobsAllowed: 4, resumeViewsAllowed: 40, durationDays: 30 }; // 3 + 1 (1 Free)
  } else if (plan === 'Hot Vacancy') {
    return { planType: 'job_posting', jobsAllowed: 5, resumeViewsAllowed: 100, durationDays: 30 }; // 4 + 1 (1 Free)
  } else if (plan === '5-Job Pack') {
    return { planType: 'job_posting', jobsAllowed: 5, resumeViewsAllowed: 0, durationDays: 30 };
  } else if (plan.includes('RESDEX')) {
    return { planType: 'resdex', jobsAllowed: 0, resumeViewsAllowed: 100, durationDays: 15 };
  }
  
  return { planType: 'job_posting', jobsAllowed: 1, resumeViewsAllowed: 0, durationDays: 30 };
}

export async function POST(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { razorpay_payment_id, razorpay_order_id, razorpay_signature, planName, packageId, amount, gstAmount, totalAmount } = await req.json();

    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keySecret) {
      console.error('RAZORPAY_KEY_SECRET missing in environment');
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    const text = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(text.toString())
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
    }

    // Fetch employer details first
    const employer = await prisma.employer.findUnique({
      where: { id: employerId }
    });

    const numAmount = parseFloat(amount) || 0;
    const numGst = parseFloat(gstAmount) || Math.round(numAmount * 0.18 * 100) / 100;
    const numTotal = parseFloat(totalAmount) || Math.round((numAmount + numGst) * 100) / 100;

    // Payment is successful, create subscription
    // If packageId provided, fetch limits from DB; otherwise use hardcoded fallback
    let limits = getPlanLimits(planName);
    if (packageId) {
      try {
        const dbPkg = await (prisma as any).package.findUnique({ where: { id: packageId } });
        if (dbPkg) {
          limits = {
            planType: dbPkg.packageType === 'candidate' ? 'resdex' : 'job_posting',
            jobsAllowed: dbPkg.jobPosts || 0,
            resumeViewsAllowed: dbPkg.resumeViews || 0,
            durationDays: dbPkg.duration || 30,
          };
        }
      } catch (pkgErr) {
        console.error('[Checkout] Failed to fetch package from DB, using fallback:', pkgErr);
      }
    }
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + limits.durationDays);

    // Enforce single active plan: supersede all previous active subscriptions
    await (prisma as any).employerSubscription.updateMany({
      where: {
        employerId,
        status: 'active'
      },
      data: {
        status: 'superseded'
      }
    });

    const subscription = await (prisma as any).employerSubscription.create({
      data: {
        employerId,
        planName,
        planType: limits.planType,
        jobsAllowed: limits.jobsAllowed,
        jobsUsed: 0,
        resumeViewsAllowed: limits.resumeViewsAllowed,
        resumeViewsUsed: 0,
        amount: numAmount,
        gstAmount: numGst,
        totalAmount: numTotal,
        currency: 'INR',
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        status: 'active',
        expiresAt,
      }
    });

    // Record an official Tax Invoice
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
    const inv = await (prisma as any).invoice.create({
      data: {
        invoiceNumber,
        companyName: employer?.companyName || "Employer Company",
        email: employer?.email || "employer@email.com",
        packageName: planName,
        amount: numAmount,
        gstAmount: numGst,
        totalAmount: numTotal,
        status: 'paid',
        paidAt: new Date()
      }
    });

    // Send WhatsApp notification to the employer (fire-and-forget)
    if (employer?.contactPhone) {
      try {
        const { notifyInvoiceSent } = await import('@/lib/whatsapp');
        notifyInvoiceSent(
          employer.contactPhone,
          employer.contactPerson || employer.companyName,
          inv.invoiceNumber,
          parseFloat(totalAmount).toFixed(2)
        ).catch(console.error);
      } catch (waErr) {
        console.error('[WhatsApp] Invoice notification failed:', waErr);
      }
    }

    return NextResponse.json({ success: true, subscription, invoice: inv });
  } catch (error: any) {
    console.error('Error verifying payment:', error);
    return NextResponse.json({ error: 'Failed to verify payment' }, { status: 500 });
  }
}
