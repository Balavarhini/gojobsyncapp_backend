import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { validateEmail } from '@/lib/emailValidator';
import { issueAndSendOtp } from '@/lib/otpService';
import { checkRateLimit } from '@/lib/rate-limit';

const GENERIC_MSG =
  'If an account exists for this email, a 6-digit verification code has been sent.';

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown';

    if (!checkRateLimit(`forgot_pw_ip:${ip}`, 10, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'Too many password reset requests. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const emailValidation = validateEmail(String(body?.email || ''));
    if (!emailValidation.isValid) {
      return NextResponse.json(
        { error: emailValidation.error || 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const cleanEmail = emailValidation.cleanEmail;
    if (!checkRateLimit(`forgot_pw_email:${cleanEmail}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'Too many reset requests for this email. Please wait a few minutes.' },
        { status: 429 }
      );
    }

    const account = await (prisma as any).candidateAccount.findUnique({
      where: { email: cleanEmail },
      select: { id: true, name: true, email: true },
    });

    if (!account) {
      return NextResponse.json({ ok: true, cooldownSeconds: 60, message: GENERIC_MSG });
    }

    const otpResult = await issueAndSendOtp({
      candidateAccountId: account.id,
      purpose: 'password_reset',
      targetEmail: account.email,
    });

    if (!otpResult.ok) {
      return NextResponse.json(
        { error: otpResult.error },
        { status: otpResult.status }
      );
    }

    return NextResponse.json({
      ok: true,
      cooldownSeconds: otpResult.cooldownSeconds,
      message: GENERIC_MSG,
    });
  } catch (error: any) {
    console.error('Forgot password OTP error:', error?.code || 'ForgotPasswordError');
    return NextResponse.json(
      { error: 'Could not process password reset request.' },
      { status: 500 }
    );
  }
}
