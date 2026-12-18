import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { prisma } from '@/lib/db';
import { JWT_SECRET } from '@/lib/auth';

export const TIERS = {
  '2_rep': { reps: 2, fee: 499, gst: 89.82, total: 588.82, label: '2 Representatives' },
  '3_rep': { reps: 3, fee: 999, gst: 179.82, total: 1178.82, label: '3 Representatives' },
  '4_rep': { reps: 4, fee: 1499, gst: 269.82, total: 1768.82, label: '4 Representatives' },
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      companyName,
      companyEmail,
      companyPhone,
      companyAddress,
      gstNumber,
      country = 'India',
      state = '',
      city = '',
      specificAddress = '',
      contactPerson = '',
      natureOfCompany = '',
      aboutCompany = '',
      location,
      selectedCity,
      selectedVenue,
      selectedEventDate,
      selectedTagCode,
      jobFairEventId,
      repCount = 2,
      representatives = [],
      domain = '',
      totalOpenings = 0,
      jobRoles = [],
      tier = '2_rep',
      password,
    } = body;

    const emailToUse = companyEmail || body.workEmail;
    const phoneToUse = companyPhone || body.contactNumber;
    const addressToUse = specificAddress || companyAddress;

    if (!companyName || !emailToUse || !phoneToUse || !addressToUse) {
      return NextResponse.json(
        { error: 'Company Name, Work Email, Contact Number, and Specific Address are required.' },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: 'Please provide a password of at least 6 characters for your employer account.' },
        { status: 400 }
      );
    }

    const cleanEmail = (emailToUse || '').trim().toLowerCase();

    // Verify existing employer password if already registered
    const existingEmployer = await (prisma as any).employer.findUnique({
      where: { email: cleanEmail },
    });

    if (existingEmployer) {
      const isMatch = await bcrypt.compare(password, existingEmployer.password);
      if (!isMatch) {
        return NextResponse.json(
          {
            error:
              'An existing GoJobSync employer account with this email was found. Please enter your existing portal password to continue.',
          },
          { status: 400 }
        );
      }
    }

    // Fetch site popup config for employer fee settings
    const popupConfig = await (prisma as any).sitePopupConfig.findFirst({
      orderBy: { updatedAt: 'desc' },
    });

    const isFreeRegistration = popupConfig?.megaJobFairEmployerFee === 0;

    // Determine tier & pricing
    const tierConfig = TIERS[tier as keyof typeof TIERS] || TIERS['2_rep'];
    let feeAmount = isFreeRegistration ? 0 : tierConfig.fee;

    // If super admin set a custom non-zero employer fee and this is a standard 2_rep tier
    if (!isFreeRegistration && popupConfig?.megaJobFairEmployerFee && popupConfig.megaJobFairEmployerFee > 0) {
      if (tier === '2_rep') {
        feeAmount = popupConfig.megaJobFairEmployerFee;
      }
    }

    const gstRate = 18;
    const gstAmount = Number(((feeAmount * gstRate) / 100).toFixed(2));
    const totalAmount = Number((feeAmount + gstAmount).toFixed(2));

    // Find or locate corresponding JobFairEvent
    let targetEventId = jobFairEventId;
    if (!targetEventId && selectedCity) {
      const matchedEvent = await (prisma as any).jobFairEvent.findFirst({
        where: {
          OR: [
            { location: { contains: selectedCity, mode: 'insensitive' } },
            { collegeName: { contains: selectedVenue || '', mode: 'insensitive' } },
          ],
        },
      });
      if (matchedEvent) targetEventId = matchedEvent.id;
    }

    // If still no event, link to primary event
    if (!targetEventId) {
      const primaryEvent = await (prisma as any).jobFairEvent.findFirst({
        orderBy: { createdAt: 'asc' },
      });
      if (primaryEvent) targetEventId = primaryEvent.id;
    }

    // =========================================================================
    // FREE COMPANY REGISTRATION FLOW (When SuperAdmin sets megaJobFairEmployerFee = 0)
    // =========================================================================
    if (isFreeRegistration) {
      // 1. Find or Create Employer
      let employer = existingEmployer;
      if (!employer) {
        const hashedPassword = await bcrypt.hash(password || 'Employer@123', 10);
        employer = await (prisma as any).employer.create({
          data: {
            companyName: companyName.trim(),
            email: cleanEmail,
            password: hashedPassword,
            contactPerson: contactPerson.trim(),
            contactPhone: phoneToUse || '',
            address: addressToUse || '',
            industry: natureOfCompany || domain || 'General',
            gstNumber: (gstNumber || 'NA').trim(),
            about: aboutCompany || 'Mega Job Fair Participant',
            isVerified: true,
          },
        });
      } else {
        employer = await (prisma as any).employer.update({
          where: { id: employer.id },
          data: {
            companyName: companyName.trim() || employer.companyName,
            contactPerson: contactPerson.trim() || employer.contactPerson,
            contactPhone: phoneToUse || employer.contactPhone,
            address: addressToUse || employer.address,
            industry: natureOfCompany || domain || employer.industry,
            gstNumber: gstNumber ? gstNumber.trim() : employer.gstNumber,
            about: aboutCompany || employer.about,
            isVerified: true,
          },
        });
      }

      // 2. Credit 2 Free Job Postings in EmployerSubscription
      const expiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000); // 6 months validity
      try {
        await (prisma as any).employerSubscription.create({
          data: {
            employerId: employer.id,
            planName: `Mega Job Fair Pass (${tierConfig.reps} Reps - Free Registration)`,
            planType: 'job_posting',
            jobsAllowed: 2,
            jobsUsed: 0,
            amount: 0,
            gstAmount: 0,
            totalAmount: 0,
            currency: 'INR',
            razorpayOrderId: 'free_company_pass',
            razorpayPaymentId: 'free_company_pass',
            status: 'active',
            expiresAt,
          },
        });
      } catch (subErr) {
        console.warn('EmployerSubscription insert note:', subErr);
      }

      // 3. Generate Unique Mega Job Fair Company Tag ID
      const randomDigits = Math.floor(1000 + Math.random() * 9000);
      const codePrefix = selectedTagCode ? selectedTagCode.toUpperCase() : 'COMP';
      const tagNumber = `MJF-${codePrefix}-C${randomDigits}`;
      const invoiceNumber = `COMP-INV-MJF-FREE-${Date.now()}`;

      // 4. Create JobFairCompanyRegistration Record
      const companyRegistration = await (prisma as any).jobFairCompanyRegistration.create({
        data: {
          tagNumber,
          companyName: companyName.trim(),
          companyEmail: cleanEmail,
          companyPhone: (phoneToUse || '').trim(),
          companyAddress: (addressToUse || '').trim(),
          location: location || `${selectedCity || 'Chennai'}, Tamil Nadu`,
          selectedCity: selectedCity || 'Chennai',
          selectedVenue: selectedVenue || 'Dr. M.G.R. Educational and Research Institute',
          selectedEventDate: selectedEventDate || '12 December 2026',
          jobFairEventId: targetEventId || null,
          employerId: employer.id,
          repCount: Number(repCount) || tierConfig.reps,
          representatives: JSON.stringify(representatives || []),
          domain: domain || natureOfCompany || 'General',
          totalOpenings: parseInt(totalOpenings as any) || 0,
          jobRoles: JSON.stringify(jobRoles || []),
          tier,
          amount: 0,
          gstAmount: 0,
          totalAmount: 0,
          paymentStatus: 'free',
          razorpayOrderId: 'free_company_reg',
          razorpayPaymentId: 'free_company_reg',
          invoiceNumber,
          freeJobsAllocated: 2,
          freeJobsUsed: 0,
        },
      });

      // 5. Issue JWT session cookie for instant login
      const token = await new SignJWT({
        employerId: employer.id,
        email: employer.email,
        companyName: employer.companyName,
      })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('7d')
        .sign(JWT_SECRET);

      const response = NextResponse.json({
        success: true,
        isFree: true,
        tagNumber,
        invoiceNumber,
        registrationId: companyRegistration.id,
        companyName: employer.companyName,
        venue: selectedVenue || 'Dr. M.G.R. Educational and Research Institute',
        city: selectedCity || 'Chennai',
        eventDate: selectedEventDate || '12 December 2026',
        representatives,
        freeJobs: 2,
        totalAmount: 0,
        employer: {
          id: employer.id,
          companyName: employer.companyName,
          email: employer.email,
          contactPerson: employer.contactPerson,
        },
        message: 'Free Company Booth Registration Confirmed! 2 Free Job Postings Unlocked.',
      });

      response.cookies.set('employer_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60,
        path: '/',
      });

      return response;
    }

    // =========================================================================
    // PAID COMPANY REGISTRATION (Razorpay Gateway Flow)
    // =========================================================================
    // Initialize Razorpay
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: 'Razorpay configuration missing. Please check server settings.' },
        { status: 500 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const receipt = `mjf_co_${Date.now().toString().slice(-8)}_${Math.floor(1000 + Math.random() * 9000)}`;
    const options = {
      amount: Math.round(totalAmount * 100), // amount in paise
      currency: 'INR',
      receipt,
      notes: {
        companyName,
        companyEmail,
        tier,
        selectedCity: selectedCity || 'Tamil Nadu',
      },
    };

    const order = await razorpay.orders.create(options);

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      feeAmount,
      gstAmount,
      totalAmount,
      keyId,
      tier,
      repCount: tierConfig.reps,
      jobFairEventId: targetEventId,
    });
  } catch (error: any) {
    console.error('Error creating Employer Mega Job Fair Razorpay order:', error);
    return NextResponse.json(
      { error: 'Failed to initiate registration order: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
