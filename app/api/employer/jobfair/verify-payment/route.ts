import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '@/lib/db';
import { JWT_SECRET } from '@/lib/auth';
import { TIERS } from '../create-order/route';

// Ensure Prisma Client has models loaded or safely reloads
function getPrisma(): any {
  if (
    defaultPrisma &&
    (defaultPrisma as any).jobFairCompanyRegistration &&
    (defaultPrisma as any).employerSubscription
  ) {
    return defaultPrisma;
  }

  // Purge require cache in long-lived development server
  if (typeof require !== 'undefined' && require.cache) {
    try {
      Object.keys(require.cache).forEach((k) => {
        if (k.includes('.prisma') || k.includes('@prisma')) {
          delete require.cache[k];
        }
      });
    } catch {}
  }

  try {
    const { PrismaClient: FreshClient } = require('@prisma/client');
    const fresh = new FreshClient();
    if (typeof globalThis !== 'undefined' && process.env.NODE_ENV !== 'production') {
      (globalThis as any).prisma = fresh;
    }
    return fresh;
  } catch {
    return defaultPrisma || new PrismaClient();
  }
}

export async function POST(req: NextRequest) {
  try {
    const prisma = getPrisma();
    const body = await req.json();
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      companyName,
      companyEmail,
      companyPhone,
      companyAddress,
      gstNumber,
      country = 'India',
      state = '',
      city = '',
      specificAddress = '',
      contactPerson: inputContactPerson = '',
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

    if (!emailToUse || !companyName) {
      return NextResponse.json({ error: 'Company email and name are required' }, { status: 400 });
    }

    // 1. Verify Razorpay HMAC signature (if signature provided)
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (razorpay_order_id && razorpay_payment_id && razorpay_signature && keySecret) {
      const text = `${razorpay_order_id}|${razorpay_payment_id}`;
      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(text)
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
      }
    }

    // Pricing calculation
    const tierConfig = TIERS[tier as keyof typeof TIERS] || TIERS['2_rep'];
    const feeAmount = tierConfig.fee;
    const gstRate = 18;
    const gstAmount = Number(((feeAmount * gstRate) / 100).toFixed(2));
    const totalAmount = Number((feeAmount + gstAmount).toFixed(2));

    const cleanEmail = (emailToUse || '').trim().toLowerCase();
    const firstRep = Array.isArray(representatives) && representatives.length > 0 ? representatives[0] : null;
    const finalContactPerson = inputContactPerson?.trim() || firstRep?.name?.trim() || companyName?.trim();
    const finalNature = natureOfCompany || domain || 'General';
    const finalAbout = aboutCompany || (typeof body.about === 'string' ? body.about : 'Mega Job Fair Participant');
    const finalGst = (gstNumber || 'NA').trim();
    const finalCountry = country || 'India';
    const finalState = state || '';
    const finalCity = city || selectedCity || 'Chennai';

    // Safe DB column migration check
    try {
      await (prisma as any).$executeRawUnsafe(`
        ALTER TABLE "JobFairCompanyRegistration" 
        ADD COLUMN IF NOT EXISTS "gstNumber" TEXT DEFAULT 'NA',
        ADD COLUMN IF NOT EXISTS "country" TEXT DEFAULT 'India',
        ADD COLUMN IF NOT EXISTS "state" TEXT,
        ADD COLUMN IF NOT EXISTS "city" TEXT,
        ADD COLUMN IF NOT EXISTS "contactPerson" TEXT,
        ADD COLUMN IF NOT EXISTS "natureOfCompany" TEXT,
        ADD COLUMN IF NOT EXISTS "aboutCompany" TEXT;
      `);
    } catch {
      // Columns may already exist or table managed
    }

    // 2. Find or Create Employer in Database
    let employer: any = null;
    if ((prisma as any).employer?.findUnique) {
      employer = await (prisma as any).employer.findUnique({
        where: { email: cleanEmail },
      });
    }

    if (!employer) {
      const hashedPassword = await bcrypt.hash(password || 'Employer@123', 10);
      if ((prisma as any).employer?.create) {
        employer = await (prisma as any).employer.create({
          data: {
            companyName: companyName.trim(),
            email: cleanEmail,
            password: hashedPassword,
            contactPerson: finalContactPerson,
            contactPhone: phoneToUse || '',
            address: addressToUse || '',
            industry: finalNature,
            gstNumber: finalGst,
            about: finalAbout,
            isVerified: true,
          },
        });
      } else {
        const newEmpId = `emp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        await (prisma as any).$executeRawUnsafe(`
          INSERT INTO "Employer" 
          ("id", "companyName", "email", "password", "contactPerson", "contactPhone", "address", "industry", "gstNumber", "about", "isVerified", "createdAt", "updatedAt")
          VALUES
          ('${newEmpId}', '${companyName.trim().replace(/'/g, "''")}', '${cleanEmail}', '${hashedPassword}', '${finalContactPerson.replace(/'/g, "''")}', '${(phoneToUse || '').replace(/'/g, "''")}', '${(addressToUse || '').replace(/'/g, "''")}', '${finalNature.replace(/'/g, "''")}', '${finalGst.replace(/'/g, "''")}', '${finalAbout.replace(/'/g, "''")}', true, NOW(), NOW())
        `);
        employer = { id: newEmpId, companyName: companyName.trim(), email: cleanEmail, contactPerson: finalContactPerson };
      }
    } else {
      if (password && employer.password) {
        const isMatch = await bcrypt.compare(password, employer.password);
        if (!isMatch) {
          return NextResponse.json(
            { error: 'Invalid password for this existing employer account.' },
            { status: 400 }
          );
        }
      }
      if ((prisma as any).employer?.update) {
        employer = await (prisma as any).employer.update({
          where: { id: employer.id },
          data: {
            companyName: companyName.trim() || employer.companyName,
            contactPerson: finalContactPerson || employer.contactPerson,
            contactPhone: phoneToUse || employer.contactPhone,
            address: addressToUse || employer.address,
            industry: finalNature || employer.industry,
            gstNumber: finalGst !== 'NA' ? finalGst : employer.gstNumber,
            about: finalAbout || employer.about,
            isVerified: true,
          },
        });
      }
    }

    // 3. Credit 2 Free Job Postings via EmployerSubscription
    const expiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000); // 6 months validity
    try {
      if ((prisma as any).employerSubscription?.create) {
        await (prisma as any).employerSubscription.create({
          data: {
            employerId: employer.id,
            planName: `Mega Job Fair Pass (${tierConfig.reps} Reps - 2 Free Jobs)`,
            planType: 'job_posting',
            jobsAllowed: 2,
            jobsUsed: 0,
            amount: feeAmount,
            gstAmount,
            totalAmount,
            currency: 'INR',
            razorpayOrderId: razorpay_order_id || null,
            razorpayPaymentId: razorpay_payment_id || null,
            razorpaySignature: razorpay_signature || null,
            status: 'active',
            expiresAt,
          },
        });
      } else {
        const subId = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        await (prisma as any).$executeRawUnsafe(`
          INSERT INTO "EmployerSubscription" 
          ("id", "employerId", "planName", "planType", "jobsAllowed", "jobsUsed", "amount", "gstAmount", "totalAmount", "currency", "razorpayOrderId", "razorpayPaymentId", "razorpaySignature", "status", "expiresAt", "createdAt", "updatedAt")
          VALUES
          ('${subId}', '${employer.id}', 'Mega Job Fair Pass (2 Free Jobs)', 'job_posting', 2, 0, ${feeAmount}, ${gstAmount}, ${totalAmount}, 'INR', ${razorpay_order_id ? `'${razorpay_order_id}'` : 'NULL'}, ${razorpay_payment_id ? `'${razorpay_payment_id}'` : 'NULL'}, ${razorpay_signature ? `'${razorpay_signature}'` : 'NULL'}, 'active', NOW() + INTERVAL '180 days', NOW(), NOW())
        `);
      }
    } catch (subErr) {
      console.warn('EmployerSubscription insert note:', subErr);
    }

    // 4. Generate Unique Mega Job Fair Company Tag ID
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const codePrefix = selectedTagCode ? selectedTagCode.toUpperCase() : 'COMP';
    const tagNumber = `MJF-${codePrefix}-C${randomDigits}`;

    // 5. Link to JobFairEvent
    let targetEventId = jobFairEventId;
    if (!targetEventId && (selectedCity || finalCity)) {
      const searchCity = selectedCity || finalCity;
      if ((prisma as any).jobFairEvent?.findFirst) {
        const matchedEvent = await (prisma as any).jobFairEvent.findFirst({
          where: {
            OR: [
              { location: { contains: searchCity, mode: 'insensitive' } },
              { collegeName: { contains: selectedVenue || '', mode: 'insensitive' } },
            ],
          },
        });
        if (matchedEvent) targetEventId = matchedEvent.id;
      }
    }

    if (!targetEventId && (prisma as any).jobFairEvent?.findFirst) {
      const primaryEvent = await (prisma as any).jobFairEvent.findFirst({
        orderBy: { createdAt: 'asc' },
      });
      if (primaryEvent) targetEventId = primaryEvent.id;
    }

    // 6. Create JobFairCompanyRegistration Record
    const invoiceNumber = `COMP-INV-MJF-${Date.now()}`;
    let registrationId = `reg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    if ((prisma as any).jobFairCompanyRegistration?.create) {
      const companyRegistration = await (prisma as any).jobFairCompanyRegistration.create({
        data: {
          tagNumber,
          companyName: companyName.trim(),
          companyEmail: cleanEmail,
          companyPhone: phoneToUse ? phoneToUse.trim() : '',
          companyAddress: addressToUse ? addressToUse.trim() : '',
          location: location || `${finalCity}, ${finalState || 'Tamil Nadu'}`,
          selectedCity: finalCity,
          selectedVenue: selectedVenue || 'Dr. M.G.R. Educational and Research Institute',
          selectedEventDate: selectedEventDate || '12 December 2026',
          jobFairEventId: targetEventId || null,
          employerId: employer.id,
          repCount: Number(repCount) || tierConfig.reps,
          representatives: JSON.stringify(representatives || []),
          domain: domain || finalNature || 'General',
          totalOpenings: parseInt(totalOpenings as any) || 0,
          jobRoles: JSON.stringify(jobRoles || []),
          tier,
          amount: feeAmount,
          gstAmount,
          totalAmount,
          paymentStatus: 'paid',
          razorpayOrderId: razorpay_order_id || null,
          razorpayPaymentId: razorpay_payment_id || null,
          razorpaySignature: razorpay_signature || null,
          invoiceNumber,
          freeJobsAllocated: 2,
          freeJobsUsed: 0,
        },
      });
      registrationId = companyRegistration.id;

      // Safely update newly added columns in PostgreSQL directly to ensure backward compatibility
      try {
        await (prisma as any).$executeRawUnsafe(`
          UPDATE "JobFairCompanyRegistration"
          SET 
            "gstNumber" = '${finalGst.replace(/'/g, "''")}',
            "country" = '${finalCountry.replace(/'/g, "''")}',
            "state" = '${finalState.replace(/'/g, "''")}',
            "city" = '${finalCity.replace(/'/g, "''")}',
            "contactPerson" = '${finalContactPerson.replace(/'/g, "''")}',
            "natureOfCompany" = '${finalNature.replace(/'/g, "''")}',
            "aboutCompany" = '${finalAbout.replace(/'/g, "''")}'
          WHERE "id" = '${registrationId}'
        `);
      } catch (updErr) {
        console.warn('Could not update extra columns on registration:', updErr);
      }
    } else {
      // 100% Bulletproof Raw SQL fallback insertion if prisma client is stale in runtime memory
      await (prisma as any).$executeRawUnsafe(`
        INSERT INTO "JobFairCompanyRegistration" 
        ("id", "tagNumber", "companyName", "companyEmail", "companyPhone", "companyAddress", "gstNumber", "country", "state", "city", "contactPerson", "natureOfCompany", "aboutCompany", "location", "selectedCity", "selectedVenue", "selectedEventDate", "jobFairEventId", "employerId", "repCount", "representatives", "domain", "totalOpenings", "jobRoles", "tier", "amount", "gstAmount", "totalAmount", "paymentStatus", "razorpayOrderId", "razorpayPaymentId", "razorpaySignature", "invoiceNumber", "freeJobsAllocated", "freeJobsUsed", "registeredAt")
        VALUES 
        (
          '${registrationId}',
          '${tagNumber}',
          '${companyName.trim().replace(/'/g, "''")}',
          '${cleanEmail}',
          '${(phoneToUse || '').trim().replace(/'/g, "''")}',
          '${(addressToUse || '').trim().replace(/'/g, "''")}',
          '${finalGst.replace(/'/g, "''")}',
          '${finalCountry.replace(/'/g, "''")}',
          '${finalState.replace(/'/g, "''")}',
          '${finalCity.replace(/'/g, "''")}',
          '${finalContactPerson.replace(/'/g, "''")}',
          '${finalNature.replace(/'/g, "''")}',
          '${finalAbout.replace(/'/g, "''")}',
          '${(location || `${finalCity}, ${finalState || 'Tamil Nadu'}`).replace(/'/g, "''")}',
          '${finalCity.replace(/'/g, "''")}',
          '${(selectedVenue || 'Dr. M.G.R. Educational and Research Institute').replace(/'/g, "''")}',
          '${(selectedEventDate || '12 December 2026').replace(/'/g, "''")}',
          ${targetEventId ? `'${targetEventId}'` : 'NULL'},
          '${employer.id}',
          ${Number(repCount) || tierConfig.reps},
          '${JSON.stringify(representatives || []).replace(/'/g, "''")}',
          '${(domain || finalNature || 'General').replace(/'/g, "''")}',
          ${parseInt(totalOpenings as any) || 0},
          '${JSON.stringify(jobRoles || []).replace(/'/g, "''")}',
          '${tier}',
          ${feeAmount},
          ${gstAmount},
          ${totalAmount},
          'paid',
          ${razorpay_order_id ? `'${razorpay_order_id}'` : 'NULL'},
          ${razorpay_payment_id ? `'${razorpay_payment_id}'` : 'NULL'},
          ${razorpay_signature ? `'${razorpay_signature}'` : 'NULL'},
          '${invoiceNumber}',
          2,
          0,
          NOW()
        )
      `);
    }

    // 7. Auto-authenticate Employer by issuing employer_token JWT Cookie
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
      tagNumber,
      invoiceNumber,
      registrationId,
      employer: {
        id: employer.id,
        companyName: employer.companyName,
        email: employer.email,
        contactPerson: employer.contactPerson,
      },
      message: 'Mega Job Fair Company Registration Completed Successfully! 2 Free Job Postings Unlocked.',
    });

    response.cookies.set('employer_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('Error verifying employer job fair payment:', error);
    return NextResponse.json(
      { error: 'Payment verification failed: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
