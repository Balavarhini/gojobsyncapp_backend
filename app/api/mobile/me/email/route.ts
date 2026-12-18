import { NextRequest, NextResponse } from 'next/server';
import { signCandidateToken } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import { issueAndSendOtp, verifyOtpCode } from '@/lib/otpService';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const { action, newEmail, otp } = await req.json().catch(() => ({}));
  const cleanEmail = String(newEmail || '').trim().toLowerCase();

  if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: { id: true, name: true, email: true },
  });
  if (!account) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (account.email.toLowerCase() === cleanEmail) {
    return NextResponse.json(
      { error: 'New email must be different from your current email.' },
      { status: 400 }
    );
  }

  const existing = await (prisma as any).candidateAccount.findUnique({
    where: { email: cleanEmail },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json({ error: 'This email address is already registered.' }, { status: 409 });
  }

  if (action === 'send_otp') {
    const sent = await issueAndSendOtp({
      candidateAccountId: account.id,
      purpose: 'change_email',
      targetEmail: cleanEmail,
    });
    if (!sent.ok) return NextResponse.json({ error: sent.error }, { status: sent.status });

    return NextResponse.json({
      ok: true,
      cooldownSeconds: sent.cooldownSeconds,
      message: 'Verification code sent successfully.',
    });
  }

  if (action === 'verify_otp') {
    const verified = await verifyOtpCode({
      candidateAccountId: account.id,
      purpose: 'change_email',
      otp: String(otp || ''),
      targetEmail: cleanEmail,
    });
    if (!verified.ok) return NextResponse.json({ error: verified.error }, { status: verified.status });

    const oldEmail = account.email;
    await (prisma as any).candidateAccount.update({
      where: { id: account.id },
      data: {
        email: cleanEmail,
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
      },
    });
    await prisma.candidate.updateMany({
      where: { email: oldEmail },
      data: { email: cleanEmail },
    });

    const token = await signCandidateToken({ id: account.id, email: cleanEmail, name: account.name });
    return NextResponse.json({
      ok: true,
      email: cleanEmail,
      token,
      message: 'Your email address has been successfully updated.',
    });
  }

  return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
}
