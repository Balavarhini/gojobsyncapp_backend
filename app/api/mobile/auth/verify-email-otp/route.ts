import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { signCandidateToken } from '@/lib/auth';
import { verifyOtpCode } from '@/lib/otpService';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const otp = typeof body?.otp === 'string' ? body.otp.trim() : '';
    if (!email || !otp) {
      return NextResponse.json({ error: 'Email and verification code are required.' }, { status: 400 });
    }

    const account = await (prisma as any).candidateAccount.findUnique({
      where: { email },
    });
    if (!account) {
      return NextResponse.json({ error: 'No account was found for this email address.' }, { status: 404 });
    }

    if (account.emailVerified) {
      const {
        password: _password,
        emailVerificationToken: _verificationToken,
        emailVerificationExpires: _verificationExpires,
        passwordResetToken: _resetToken,
        passwordResetExpires: _resetExpires,
        ...candidate
      } = account;
      const token = await signCandidateToken({
        id: account.id,
        email: account.email,
        name: account.name,
      });
      const isLocalhost = req.nextUrl.hostname === 'localhost' || req.nextUrl.hostname === '127.0.0.1';
      const response = NextResponse.json({
        ok: true,
        verified: true,
        alreadyVerified: true,
        token,
        candidate,
        user: candidate,
      });
      response.cookies.set('candidate_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production' && req.nextUrl.protocol === 'https:' && !isLocalhost,
        sameSite: 'lax',
        path: '/',
        maxAge: 30 * 24 * 60 * 60,
      });
      return response;
    }

    const verified = await verifyOtpCode({
      candidateAccountId: account.id,
      purpose: 'email_verification',
      otp,
      targetEmail: email,
    });
    if (!verified.ok) {
      return NextResponse.json({ error: verified.error }, { status: verified.status });
    }

    const updatedAccount = await (prisma as any).candidateAccount.update({
      where: { id: account.id },
      data: {
        emailVerified: true,
        emailVerifiedAt: account.emailVerifiedAt || new Date(),
        emailVerificationToken: null,
        emailVerificationExpires: null,
      },
    });
    const {
      password: _password,
      emailVerificationToken: _verificationToken,
      emailVerificationExpires: _verificationExpires,
      passwordResetToken: _resetToken,
      passwordResetExpires: _resetExpires,
      ...candidate
    } = updatedAccount;
    const token = await signCandidateToken({
      id: updatedAccount.id,
      email: updatedAccount.email,
      name: updatedAccount.name,
    });

    const isLocalhost = req.nextUrl.hostname === 'localhost' || req.nextUrl.hostname === '127.0.0.1';
    const response = NextResponse.json({ ok: true, verified: true, token, candidate, user: candidate });
    response.cookies.set('candidate_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' && req.nextUrl.protocol === 'https:' && !isLocalhost,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    console.error('Mobile email verification failed:', error);
    return NextResponse.json({ error: 'Email verification failed.' }, { status: 500 });
  }
}
