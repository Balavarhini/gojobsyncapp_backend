import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { logSecurityEvent } from '@/lib/auditLog';
import { prisma } from '@/lib/db';
import { hashVerificationToken } from '@/lib/emailVerification';
import { revokeMobileRefreshSessions } from '@/lib/mobileSession';
import { verifyOtpCode } from '@/lib/otpService';
import { validatePassword } from '@/lib/passwordRules';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const otp = typeof body?.otp === 'string' ? body.otp.trim() : '';
    const rawToken = typeof body?.token === 'string' ? body.token.trim() : '';
    const newPassword = String(body?.newPassword || '');

    if (!newPassword || (!otp && !rawToken)) {
      return NextResponse.json(
        { error: 'Verification code and new password are required.' },
        { status: 400 }
      );
    }

    const pwErr = validatePassword(newPassword);
    if (pwErr) {
      return NextResponse.json({ error: pwErr }, { status: 400 });
    }

    // OTP-based password reset (primary mobile & web flow)
    if (otp) {
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
      }
      const account = await (prisma as any).candidateAccount.findUnique({
        where: { email },
        select: { id: true },
      });
      if (!account) {
        return NextResponse.json({ error: 'Invalid email or verification code.' }, { status: 400 });
      }
      const verified = await verifyOtpCode({
        candidateAccountId: account.id,
        purpose: 'password_reset',
        otp,
        targetEmail: email,
      });
      if (!verified.ok) {
        return NextResponse.json({ error: verified.error }, { status: verified.status });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await (prisma as any).candidateAccount.update({
        where: { id: account.id },
        data: {
          password: hashedPassword,
          passwordResetToken: null,
          passwordResetExpires: null,
        },
      });
      await revokeMobileRefreshSessions({ candidateId: account.id });
      await logSecurityEvent({ actorId: account.id, actorRole: 'candidate', action: 'password_reset_otp', req });

      return NextResponse.json({
        ok: true,
        message: 'Password reset successful. You can now sign in with your new password.',
      });
    }

    // Legacy token-link fallback
    const hashedToken = hashVerificationToken(rawToken);
    const account = await (prisma as any).candidateAccount.findFirst({
      where: { passwordResetToken: hashedToken },
      select: { id: true, passwordResetExpires: true },
    });

    if (!account) {
      return NextResponse.json(
        { error: 'This password reset link is invalid or has already been used.', code: 'INVALID_TOKEN' },
        { status: 400 }
      );
    }

    if (!account.passwordResetExpires || new Date(account.passwordResetExpires).getTime() <= Date.now()) {
      return NextResponse.json(
        { error: 'This password reset link has expired. Please request a new one.', code: 'EXPIRED_TOKEN' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await (prisma as any).candidateAccount.update({
      where: { id: account.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
      },
    });
    await revokeMobileRefreshSessions({ candidateId: account.id });
    await logSecurityEvent({ actorId: account.id, actorRole: 'candidate', action: 'password_reset_token', req });

    return NextResponse.json({
      ok: true,
      message: 'Password reset successful. You can now sign in with your new password.',
    });
  } catch (error: any) {
    console.error('Reset password error:', error?.code || 'ResetPasswordError');
    return NextResponse.json(
      { error: 'Could not reset password.' },
      { status: 500 }
    );
  }
}
