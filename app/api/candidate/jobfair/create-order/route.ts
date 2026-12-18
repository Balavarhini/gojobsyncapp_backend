import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { prisma } from '@/lib/db';
import { sendEmail } from '@/lib/mail';
import { syncCandidateAccountToCrm } from '@/lib/candidateSync';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      candidateId,
      name,
      email,
      phone,
      password,
      collegeName,
      degree,
      department,
      cgpa,
      passingYear,
      skills,
      experience,
      location,
      resumeUrl,
      jobFairEventId,
      selectedLocationId,
      selectedCity,
      selectedVenue,
      selectedEventDate,
      selectedTagCode,
    } = body;

    let targetCandidateId = candidateId;

    // If candidate is not already logged in, create or update CandidateAccount
    if (!targetCandidateId) {
      if (!name || !email || !phone) {
        return NextResponse.json(
          { error: 'Name, email, and phone number are required.' },
          { status: 400 }
        );
      }

      const cleanEmail = email.trim().toLowerCase();
      let account = await (prisma as any).candidateAccount.findUnique({
        where: { email: cleanEmail },
      });

      if (account) {
        // Update account with latest academic & resume info
        account = await (prisma as any).candidateAccount.update({
          where: { id: account.id },
          data: {
            name: name.trim(),
            phone: phone.trim(),
            ...(password ? { password } : {}),
            education: degree ? `${degree} (${collegeName || ''})` : account.education,
            skills: typeof skills === 'string' ? skills : JSON.stringify(skills || []),
            experience: experience || account.experience,
            location: location || account.location,
            resumeUrl: resumeUrl || account.resumeUrl,
          },
        });
      } else {
        // Create new CandidateAccount
        account = await (prisma as any).candidateAccount.create({
          data: {
            name: name.trim(),
            email: cleanEmail,
            phone: phone.trim(),
            password: password || 'Candidate@123',
            education: degree ? `${degree} (${collegeName || ''})` : '',
            skills: typeof skills === 'string' ? skills : JSON.stringify(skills || []),
            experience: experience || 'Fresher',
            location: location || 'Tamil Nadu',
            resumeUrl: resumeUrl || null,
          },
        });
      }

      // Automatically sync to CRM Candidate table using centralized engine
      await syncCandidateAccountToCrm({
        name: account.name,
        email: account.email,
        phone: account.phone,
        skills: account.skills,
        experience: account.experience,
        education: account.education,
        location: account.location,
        resumeUrl: account.resumeUrl,
        source: 'mega_job_fair_2026',
      });

      targetCandidateId = account.id;
    }

    // Fetch site popup config for fee and settings
    const popupConfig = await (prisma as any).sitePopupConfig.findFirst({
      orderBy: { updatedAt: 'desc' },
    });

    const feeAmount = popupConfig?.megaJobFairFee !== undefined ? Number(popupConfig.megaJobFairFee) : 99.0;
    const gstRate = 18;
    const gstAmount = Number(((feeAmount * gstRate) / 100).toFixed(2));
    const totalAmount = Number((feeAmount + gstAmount).toFixed(2));

    // Find the Career Bundle package from DB to dynamically inherit duration & features
    const careerBundlePkg = await (prisma as any).package.findFirst({
      where: {
        OR: [
          { name: { contains: 'Career Bundle', mode: 'insensitive' } },
          { name: { contains: 'Bundle', mode: 'insensitive' } },
        ],
      },
    });

    const pkgDuration = careerBundlePkg?.duration || 30; // Auto-read package duration from DB
    const packageId = careerBundlePkg?.id || null;

    // =========================================================================
    // FREE REGISTRATION FLOW (When SuperAdmin sets megaJobFairFee = 0)
    // =========================================================================
    if (feeAmount === 0) {
      const tagPrefix = popupConfig?.tagPrefix || 'MJF-';
      const eventDate = popupConfig?.eventDate || '12 December 2026';
      const venue = popupConfig?.megaJobFairVenue || 'Dr. M.G.R. University';
      const helpline = popupConfig?.megaJobFairHelpline || '7305940312';
      const eventTitle = popupConfig?.megaJobFairTitle || 'MEGA JOB FAIR 2026';

      const venueToUse = selectedVenue || venue;
      const dateToUse = selectedEventDate || eventDate;
      const expiresAt = new Date(Date.now() + pkgDuration * 24 * 60 * 60 * 1000);

      // Fetch latest candidate account details
      const candidateAccount = await (prisma as any).candidateAccount.findUnique({
        where: { id: targetCandidateId },
      });

      // Free registration: Mega Job Fair Entry Pass is issued, but Career Bundle remains locked for paid users
      // Generate unique Tag ID (e.g. MJF-MGR-8942)
      const randomCode = Math.floor(1000 + Math.random() * 9000);
      const year = new Date().getFullYear();
      const tagPrefixToUse = selectedTagCode
        ? `${tagPrefix}${selectedTagCode}-`
        : `${tagPrefix}${year}-`;
      const tagNumber = `${tagPrefixToUse}${randomCode}`;

      // Create Active Free Event Pass Subscription (Pass only, Career Bundle remains locked)
      await (prisma as any).candidateSubscription.create({
        data: {
          candidateAccountId: targetCandidateId,
          planName: `${eventTitle} Official Entry Pass (Free Pass)`,
          amount: 0,
          gstAmount: 0,
          totalAmount: 0,
          currency: 'INR',
          razorpayOrderId: 'free_registration',
          razorpayPaymentId: 'free_registration',
          status: 'active',
          features: JSON.stringify(['mega_job_fair_pass']),
          expiresAt,
        },
      });

      // Create Free Candidate Invoice
      const invoiceNumber = `CINV-MJF-FREE-${Date.now()}`;
      await (prisma as any).candidateInvoice.create({
        data: {
          invoiceNumber,
          candidateAccountId: targetCandidateId,
          candidateName: candidateAccount?.name || 'Candidate',
          email: candidateAccount?.email || '',
          planName: `${eventTitle} (${venueToUse}) Pass + Career Bundle [FREE]`,
          amount: 0,
          gstAmount: 0,
          totalAmount: 0,
          status: 'paid',
          paidAt: new Date(),
        },
      });

      // Resolve matching jobFairEventId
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

      // Create MegaJobFairRegistration Record (Free Registration)
      const registration = await (prisma as any).megaJobFairRegistration.create({
        data: {
          tagNumber,
          candidateAccountId: targetCandidateId,
          jobFairEventId: finalJobFairEventId || null,
          collegeName: collegeName || venueToUse,
          degree: degree || 'B.E / B.Tech',
          department: department || 'Engineering',
          cgpa: cgpa || 'N/A',
          passingYear: passingYear || '2026',
          amount: 0,
          paymentStatus: 'free',
          razorpayOrderId: 'free_registration',
          razorpayPaymentId: 'free_registration',
          razorpaySignature: 'free_registration',
          invoiceNumber,
          profileSnapshot: JSON.stringify({
            name: candidateAccount?.name,
            email: candidateAccount?.email,
            phone: candidateAccount?.phone,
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
            isFree: true,
          }),
        },
      });

      // Dispatch automated confirmation email
      if (candidateAccount?.email) {
        const emailHtml = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0;">
            <div style="background: linear-gradient(135deg, #03045E, #0077B6); padding: 32px 24px; text-align: center; color: #ffffff;">
              <div style="background: #10B981; display: inline-block; padding: 6px 14px; border-radius: 20px; color: #ffffff; font-weight: 800; font-size: 12px; margin-bottom: 12px;">
                FREE REGISTRATION CONFIRMED
              </div>
              <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.02em;">
                ${eventTitle}
              </h1>
              <p style="margin: 6px 0 0; font-size: 14px; color: #e0f2fe;">
                Official Digital Entry Pass & Candidate Tag ID
              </p>
            </div>

            <div style="padding: 28px 24px;">
              <p style="font-size: 15px; color: #334155; margin-top: 0;">
                Hello <strong>${candidateAccount.name}</strong>,
              </p>
              <p style="font-size: 14px; color: #64748b; line-height: 1.6;">
                Congratulations! Your free registration for <strong>${eventTitle}</strong> has been successfully confirmed. Here is your official entry pass:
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
                <p style="margin: 0 0 8px;"><strong>🧾 Registration Status:</strong> Free Pass Confirmed (₹0)</p>
                <p style="margin: 0;"><strong>📞 Event Helpline:</strong> ${helpline}</p>
              </div>

              <div style="background: #eff6ff; border-radius: 12px; padding: 16px; margin-bottom: 24px; border: 1px solid #bfdbfe;">
                <h3 style="margin: 0 0 6px; font-size: 14px; color: #1e40af; font-weight: 800;">
                  🎟️ Official Mega Job Fair Entry Pass Ready!
                </h3>
                <p style="margin: 0; font-size: 13px; color: #1e3a8a; line-height: 1.5;">
                  Your pass with Tag Number <strong>${tagNumber}</strong> is generated and active in your profile. You can log in to <a href="https://gojobsync.com/careers/mega-job-fair" style="color: #0077B6; font-weight: 700;">gojobsync.com/careers/mega-job-fair</a> anytime to view or print your Hall Ticket pass for event check-in.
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
          to: candidateAccount.email,
          subject: `Your Mega Job Fair 2026 Free Entry Pass [${tagNumber}]`,
          html: emailHtml,
        }).catch((e) => console.error('Failed to send Job Fair free confirmation email:', e));
      }

      return NextResponse.json({
        success: true,
        isFree: true,
        tagNumber,
        invoiceNumber,
        candidateId: targetCandidateId,
        registration,
        expiresAt,
      });
    }

    // =========================================================================
    // PAID FLOW (Razorpay Gateway)
    // =========================================================================
    // Initialize Razorpay
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID || '',
      key_secret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
    });

    const options = {
      amount: Math.round(totalAmount * 100), // amount in paise including 18% GST
      currency: 'INR',
      receipt: `mjf_${Date.now()}_${targetCandidateId.substring(0, 5)}`,
    };

    const order = await razorpay.orders.create(options);

    // Create pending subscription record
    await (prisma as any).candidateSubscription.create({
      data: {
        candidateAccountId: targetCandidateId,
        planName: 'Mega Job Fair 2026 Pass + Career Bundle',
        amount: feeAmount,
        gstAmount,
        totalAmount,
        currency: 'INR',
        razorpayOrderId: order.id,
        status: 'pending',
        features: JSON.stringify(['__FOCUS__:all']),
        expiresAt: new Date(Date.now() + pkgDuration * 24 * 60 * 60 * 1000),
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      feeAmount,
      gstAmount,
      totalAmount,
      keyId: process.env.RAZORPAY_KEY_ID,
      candidateId: targetCandidateId,
      packageId,
      pkgDuration,
      profileSnapshot: {
        collegeName: collegeName || selectedVenue || 'Dr. M.G.R. University',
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
      },
    });
  } catch (error: any) {
    console.error('Error creating Job Fair Razorpay order:', error);
    return NextResponse.json(
      { error: 'Failed to create order: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
