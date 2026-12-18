import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { signCandidateToken } from '@/lib/auth';
import { syncCandidateAccountToCrm } from '@/lib/candidateSync';
import { validateEmail } from '@/lib/emailValidator';
import { firstZodError, mobileRegisterSchema } from '@/lib/mobileValidation';
import { issueAndSendOtp } from '@/lib/otpService';

// POST /api/candidate-auth/register
export async function POST(request: NextRequest) {
  try {
    const rawData = await request.json().catch(() => ({}));
    const parsed = mobileRegisterSchema.safeParse(rawData);
    if (!parsed.success) {
      return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
    }
    const { name, email, phone, password } = parsed.data;

    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      return NextResponse.json({ error: emailValidation.error }, { status: 400 });
    }

    const cleanEmail = emailValidation.cleanEmail;
    const existing = await (prisma as any).candidateAccount.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }

    // Hash password with bcrypt
    const hashedPassword = await bcrypt.hash(password, 12);

    const account = await (prisma as any).candidateAccount.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        password: hashedPassword,
      },
    });

    // Automatically sync to CRM Candidate table using centralized engine
    await syncCandidateAccountToCrm({
      name: name.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      source: 'portal_registration',
    });

    // Send 6-digit email verification OTP for newly registered unverified accounts
    let verificationEmailSent = false;
    try {
      const otpRes = await issueAndSendOtp({
        candidateAccountId: account.id,
        purpose: 'email_verification',
        targetEmail: cleanEmail,
      });
      verificationEmailSent = otpRes.ok;
    } catch (otpErr) {
      console.error('Registration verification OTP failed:', otpErr);
    }

    const { password: _, ...safeAccount } = account;

    // Issue candidate session token
    const token = await signCandidateToken({
      id: account.id,
      email: account.email,
      name: account.name,
    });

    const isLocalhost = request.nextUrl.hostname === 'localhost' || request.nextUrl.hostname === '127.0.0.1';
    const isSecure = process.env.NODE_ENV === 'production' && request.nextUrl.protocol === 'https:' && !isLocalhost;

    const response = NextResponse.json({ ...safeAccount, verificationEmailSent }, { status: 201 });
    response.cookies.set('candidate_token', token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60, // 30 days
    });

    return response;
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  }
}
