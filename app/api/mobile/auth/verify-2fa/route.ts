import { NextRequest, NextResponse } from 'next/server';
import { signCandidateToken } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { issueAndSendOtp, maskEmail, verifyOtpCode } from '@/lib/otpService';

export async function POST(req: NextRequest) {
  const { candidateId, otp, action } = await req.json().catch(() => ({}));
  if (!candidateId) {
    return NextResponse.json({ error: 'Candidate ID is required.' }, { status: 400 });
  }

  const acc = await (prisma as any).candidateAccount.findUnique({
    where: { id: String(candidateId) },
  });
  if (!acc) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });

  if (action === 'resend') {
    const sent = await issueAndSendOtp({
      candidateAccountId: acc.id,
      purpose: '2fa_login',
      targetEmail: acc.email,
    });
    if (!sent.ok) return NextResponse.json({ error: sent.error }, { status: sent.status });
    return NextResponse.json({
      ok: true,
      maskedEmail: maskEmail(acc.email),
      cooldownSeconds: sent.cooldownSeconds,
    });
  }

  const verified = await verifyOtpCode({
    candidateAccountId: acc.id,
    purpose: '2fa_login',
    otp: String(otp || ''),
  });
  if (!verified.ok) {
    return NextResponse.json({ error: verified.error }, { status: verified.status });
  }

  const token = await signCandidateToken({ id: acc.id, email: acc.email, name: acc.name });
  const { password: _pw, ...safe } = acc;
  return NextResponse.json({ token, candidate: safe });
}

