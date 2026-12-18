import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import { issueAndSendOtp, maskEmail, verifyOtpCode } from '@/lib/otpService';

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const { action, otp, password } = await req.json().catch(() => ({}));
  const acc = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: { id: true, email: true, password: true, twoFactorEnabled: true },
  });
  if (!acc) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (action === 'send_setup') {
    const sent = await issueAndSendOtp({
      candidateAccountId: acc.id,
      purpose: '2fa_setup',
      targetEmail: acc.email,
    });
    if (!sent.ok) return NextResponse.json({ error: sent.error }, { status: sent.status });
    return NextResponse.json({
      ok: true,
      maskedEmail: maskEmail(acc.email),
      cooldownSeconds: sent.cooldownSeconds,
    });
  }

  if (action === 'enable') {
    const verified = await verifyOtpCode({
      candidateAccountId: acc.id,
      purpose: '2fa_setup',
      otp: String(otp || ''),
    });
    if (!verified.ok) return NextResponse.json({ error: verified.error }, { status: verified.status });

    await (prisma as any).candidateAccount.update({
      where: { id: acc.id },
      data: { twoFactorEnabled: true, twoFactorMethod: 'email_otp' },
    });
    return NextResponse.json({
      ok: true,
      twoFactorEnabled: true,
      message: 'Two-Factor Authentication is now enabled.',
    });
  }

  if (action === 'disable') {
    if (!password) {
      return NextResponse.json({ error: 'Password is required to disable 2FA.' }, { status: 400 });
    }
    const stored = String(acc.password || '');
    const valid =
      stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')
        ? await bcrypt.compare(String(password), stored.startsWith('$2y$') ? `$2b$${stored.slice(4)}` : stored)
        : stored === String(password);
    if (!valid) return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });

    await (prisma as any).candidateAccount.update({
      where: { id: acc.id },
      data: { twoFactorEnabled: false },
    });
    return NextResponse.json({
      ok: true,
      twoFactorEnabled: false,
      message: 'Two-Factor Authentication has been disabled.',
    });
  }

  return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
}

