import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { signCandidateToken, verifyCandidateAuth } from '@/lib/auth';
import { sanitizeCandidatePhotoUrl } from '@/lib/mobileBridge';
import { issueAndSendOtp } from '@/lib/otpService';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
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
        ...user
      } = account;
      const auth = await verifyCandidateAuth(req);
      const freshToken =
        auth.success && auth.data?.candidateId === account.id
          ? await signCandidateToken({
              id: account.id,
              email: account.email,
              name: account.name,
            })
          : undefined;
      return NextResponse.json({
        ok: true,
        alreadyVerified: true,
        user: {
          ...user,
          photoUrl: sanitizeCandidatePhotoUrl({ id: account.id, photoUrl: account.photoUrl, updatedAt: account.updatedAt }),
        },
        ...(freshToken ? { token: freshToken } : {}),
      });
    }

    const result = await issueAndSendOtp({
      candidateAccountId: account.id,
      purpose: 'email_verification',
      targetEmail: email,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true, cooldownSeconds: result.cooldownSeconds });
  } catch (error) {
    console.error('Mobile email verification resend failed:', error);
    return NextResponse.json({ error: 'Could not send a verification code.' }, { status: 500 });
  }
}
