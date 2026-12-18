import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { validateEmail } from '@/lib/emailValidator';
import {
  generateVerificationTokenPair,
  sendCandidateVerificationEmail,
} from '@/lib/emailVerification';
import { checkRateLimit } from '@/lib/rate-limit';

const GENERIC_RESEND_MSG =
  'If an unverified account exists for this email, a new verification link has been sent.';

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown';

    if (!checkRateLimit(`resend_ip:${ip}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'Too many verification requests. Please wait a few minutes before trying again.' },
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
    if (!checkRateLimit(`resend_email:${cleanEmail}`, 3, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'Too many verification emails requested for this address. Please try again later.' },
        { status: 429 }
      );
    }

    const account = await (prisma as any).candidateAccount.findUnique({
      where: { email: cleanEmail },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
      },
    });

    // Avoid revealing whether an email address exists or is already verified
    if (!account || account.emailVerified) {
      return NextResponse.json({ ok: true, message: GENERIC_RESEND_MSG });
    }

    const { rawToken, hashedToken, expiresAt } = generateVerificationTokenPair();
    await (prisma as any).candidateAccount.update({
      where: { id: account.id },
      data: {
        emailVerificationToken: hashedToken,
        emailVerificationExpires: expiresAt,
      },
    });

    const mailResult = await sendCandidateVerificationEmail({
      name: account.name,
      email: account.email,
      rawToken,
      origin: req.nextUrl.origin,
    });

    if (!mailResult.success) {
      return NextResponse.json(
        {
          error: mailResult.error || 'Unable to send verification email right now. Please try again shortly.',
          code: mailResult.code || 'EMAIL_SEND_FAILED',
        },
        { status: mailResult.code === 'SMTP_CONFIG_MISSING' ? 503 : 502 }
      );
    }

    return NextResponse.json({ ok: true, message: GENERIC_RESEND_MSG });
  } catch {
    return NextResponse.json(
      { error: 'Could not process resend request.' },
      { status: 500 }
    );
  }
}

