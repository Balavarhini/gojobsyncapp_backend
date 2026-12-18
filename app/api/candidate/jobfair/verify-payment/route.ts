import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/db';
import { sendEmail } from '@/lib/mail';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      candidateId,
      collegeName,
      degree,
      department,
      cgpa,
      passingYear,
      jobFairEventId,
      selectedLocationId,
      selectedCity,
      selectedVenue,
      selectedEventDate,
      selectedTagCode,
    } = body;

    if (!candidateId) {
      return NextResponse.json({ error: 'Candidate ID is required' }, { status: 400 });
    }

    // Verify Razorpay HMAC signature
    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', (process.env.RAZORPAY_KEY_SECRET || '').trim())
      .update(text)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
    }

    // Fetch site popup configuration for tagPrefix, title, and venue
    const popupConfig = await (prisma as any).sitePopupConfig.findFirst({
      orderBy: { updatedAt: 'desc' },
    });

    const tagPrefix = popupConfig?.tagPrefix || 'MJF-';
    const eventDate = popupConfig?.eventDate || '12 December 2026';
    const venue = popupConfig?.megaJobFairVenue || 'Dr. M.G.R. University';
    const helpline = popupConfig?.megaJobFairHelpline || '7305940312';
    const eventTitle = popupConfig?.megaJobFairTitle || 'MEGA JOB FAIR 2026';

    // Fetch Career Bundle package duration from DB dynamically
    const careerBundlePkg = await (prisma as any).package.findFirst({
      where: {
        OR: [
          { name: { contains: 'Career Bundle', mode: 'insensitive' } },
          { name: { contains: 'Bundle', mode: 'insensitive' } },
        ],
      },
    });

    const pkgDuration = careerBundlePkg?.duration || 30; // Dynamic duration from SuperAdmin package settings
    const expiresAt = new Date(Date.now() + pkgDuration * 24 * 60 * 60 * 1000);

    // Find pending subscription for this order
    const subscription = await (prisma as any).candidateSubscription.findFirst({
      where: {
        razorpayOrderId: razorpay_order_id,
        candidateAccountId: candidateId,
      },
    });

    if (subscription) {
      await (prisma as any).candidateSubscription.update({
        where: { id: subscription.id },
        data: {
          status: 'active',
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          expiresAt,
        },
      });
    }

    // Update candidate account: unlock full bundle tools
    const candidate = await (prisma as any).candidateAccount.findUnique({
      where: { id: candidateId },
    });

    const updateAccountData: any = {
      hasResumePackage: true,
      hasPortfolioPackage: true,
      hasHrContactPackage: true,
    };

    if (!candidate?.portfolioSlug) {
      const baseSlug = (candidate?.name || 'user').toLowerCase().replace(/[^a-z0-9]/g, '-');
      const randomStr = Math.random().toString(36).substring(2, 6);
      updateAccountData.portfolioSlug = `${baseSlug}-${randomStr}`;
    }

    await (prisma as any).candidateAccount.update({
      where: { id: candidateId },
      data: updateAccountData,
    });

    // Generate unique Tag ID (e.g. MJF-MGR-8942 or MJF-CBE-8942)
    const venueToUse = selectedVenue || venue;
    const dateToUse = selectedEventDate || eventDate;
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const year = new Date().getFullYear();
    const tagPrefixToUse = selectedTagCode
      ? `${tagPrefix}${selectedTagCode}-`
      : `${tagPrefix}${year}-`;
    const tagNumber = `${tagPrefixToUse}${randomCode}`;

    // Generate Candidate Invoice
    const invoiceNumber = `CINV-MJF-${Date.now()}`;
    await (prisma as any).candidateInvoice.create({
      data: {
        invoiceNumber,
        candidateAccountId: candidateId,
        candidateName: candidate?.name || 'Candidate',
        email: candidate?.email || '',
        planName: `${eventTitle} (${venueToUse}) Pass + Career Bundle`,
        amount: subscription?.amount || 99.0,
        gstAmount: subscription?.gstAmount || 17.82,
        totalAmount: subscription?.totalAmount || 116.82,
        status: 'paid',
        paidAt: new Date(),
      },
    });

    // Resolve matching jobFairEventId if not provided
    let finalJobFairEventId = jobFairEventId;
    if (!finalJobFairEventId) {
      try {
        const matchedEvent = await (prisma as any).jobFairEvent.findFirst({
          where: {
            OR: [
              ...(selectedTagCode ? [{ tagCode: selectedTagCode }] : []),
              { tagCode: 'MGR' },
              { status: 'upcoming' },
            ],
          },
          orderBy: { createdAt: 'desc' },
        });
        if (matchedEvent) {
          finalJobFairEventId = matchedEvent.id;
        }
      } catch (e) {
        console.warn('Could not auto-resolve jobFairEventId:', e);
      }
    }

    // Create MegaJobFairRegistration Record
    const registration = await (prisma as any).megaJobFairRegistration.create({
      data: {
        tagNumber,
        candidateAccountId: candidateId,
        jobFairEventId: finalJobFairEventId || null,
        collegeName: collegeName || venueToUse,
        degree: degree || 'B.E / B.Tech',
        department: department || 'Engineering',
        cgpa: cgpa || 'N/A',
        passingYear: passingYear || '2026',
        amount: subscription?.totalAmount || 116.82,
        paymentStatus: 'paid',
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        invoiceNumber,
        profileSnapshot: JSON.stringify({
          name: candidate?.name,
          email: candidate?.email,
          phone: candidate?.phone,
          collegeName: collegeName || venueToUse,
          degree,
          department,
          cgpa,
          passingYear,
          selectedLocationId: selectedLocationId || null,
          selectedCity: selectedCity || null,
          selectedVenue: venueToUse,
          selectedEventDate: dateToUse,
          selectedTagCode: selectedTagCode || null,
          registeredAt: new Date().toISOString(),
        }),
      },
    });

    // Dispatch automated confirmation email
    if (candidate?.email) {
      const emailHtml = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0;">
          <div style="background: linear-gradient(135deg, #03045E, #0077B6); padding: 32px 24px; text-align: center; color: #ffffff;">
            <div style="background: #ffffff; display: inline-block; padding: 6px 14px; border-radius: 20px; color: #0077B6; font-weight: 800; font-size: 12px; margin-bottom: 12px;">
              REGISTRATION CONFIRMED
            </div>
            <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.02em;">
              ${eventTitle}
            </h1>
            <p style="margin: 6px 0 0; font-size: 14px; color: #e0f2fe;">
              Official Digital Entry Pass & Career Bundle
            </p>
          </div>

          <div style="padding: 28px 24px;">
            <p style="font-size: 15px; color: #334155; margin-top: 0;">
              Hello <strong>${candidate.name}</strong>,
            </p>
            <p style="font-size: 14px; color: #64748b; line-height: 1.6;">
              Congratulations! Your registration for <strong>${eventTitle}</strong> has been successfully processed. Here is your official entry pass:
            </p>

            <div style="background: #f8fafc; border: 2px dashed #0077B6; border-radius: 14px; padding: 20px; text-align: center; margin: 24px 0;">
              <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">YOUR OFFICIAL TAG NUMBER</span>
              <div style="font-size: 30px; font-weight: 900; color: #0077B6; font-family: monospace; letter-spacing: 2px; margin: 8px 0;">
                ${tagNumber}
              </div>
              <p style="font-size: 12px; color: #475569; margin: 0;">
                Please present this Tag Number at the registration desk on the event day.
              </p>
            </div>

            <div style="background: #f1f5f9; border-radius: 12px; padding: 16px; margin-bottom: 24px; font-size: 13px; color: #334155;">
              <p style="margin: 0 0 8px;"><strong>📍 City / Venue:</strong> ${venueToUse}</p>
              <p style="margin: 0 0 8px;"><strong>📅 Event Date:</strong> ${dateToUse}</p>
              <p style="margin: 0 0 8px;"><strong>🎓 College / Institute:</strong> ${collegeName || venueToUse}</p>
              <p style="margin: 0 0 8px;"><strong>🧾 Invoice Number:</strong> ${invoiceNumber} (₹${(subscription?.totalAmount || 116.82).toFixed(2)} Paid)</p>
              <p style="margin: 0;"><strong>📞 Event Helpline:</strong> ${helpline}</p>
            </div>

            <div style="background: #ecfdf5; border-radius: 12px; padding: 16px; margin-bottom: 24px; border: 1px solid #a7f3d0;">
              <h3 style="margin: 0 0 6px; font-size: 14px; color: #065f46; font-weight: 800;">
                🎁 Your Career Bundle is Activated!
              </h3>
              <p style="margin: 0; font-size: 13px; color: #047857; line-height: 1.5;">
                You can now log in to <a href="https://gojobsync.com/careers/login" style="color: #0077B6; font-weight: 700;">gojobsync.com/careers</a> to access your Dynamic Resume Builder, ATS Checker, AI Mock Interview, and Portfolio Website.
              </p>
            </div>

            <div style="text-align: center; margin-top: 24px;">
              <a href="https://gojobsync.com/careers/mega-job-fair" style="background: #0077B6; color: #ffffff; font-weight: 800; font-size: 14px; padding: 12px 28px; border-radius: 10px; text-decoration: none; display: inline-block;">
                View Your Digital Pass
              </a>
            </div>
          </div>

          <div style="background: #f8fafc; padding: 16px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9;">
            GoJobSync • Connecting Talent, Building Futures • www.gojobsync.com
          </div>
        </div>
      `;

      sendEmail({
        to: candidate.email,
        subject: `Your Mega Job Fair 2026 Pass & Career Bundle Confirmation [${tagNumber}]`,
        html: emailHtml,
      }).catch((e) => console.error('Failed to send Job Fair email:', e));
    }

    return NextResponse.json({
      success: true,
      tagNumber,
      invoiceNumber,
      registration,
      expiresAt,
    });
  } catch (error: any) {
    console.error('Error verifying Job Fair payment:', error);
    return NextResponse.json(
      { error: 'Failed to verify payment: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
