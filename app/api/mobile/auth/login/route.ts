// POST /api/mobile/auth/login  -> { token, candidate } or { requires2FA, candidateId, maskedEmail, cooldownSeconds }
export const dynamic = 'force-dynamic';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, logSecurityEvent } from '@/lib/auditLog';
import { prisma } from '@/lib/db';
import { buildGoJobSyncEmail } from '@/lib/email/layout';
import { escapeHtml, sendEmailWithSesFallback } from '@/lib/mail';
import { resolveCandidatePhotoSignedUrl } from '@/lib/mobileBridge';
import { issueMobileSessionTokens } from '@/lib/mobileSession';
import { firstZodError, mobileLoginSchema } from '@/lib/mobileValidation';
import { issueAndSendOtp, maskEmail } from '@/lib/otpService';
import { checkRateLimit } from '@/lib/rate-limit';

const INVALID_CREDENTIALS_MSG = 'The email or password is incorrect.';
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json().catch(() => ({}));
    const parsed = mobileLoginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
    }
    const { email, password } = parsed.data;

    const cleanEmail = email.trim().toLowerCase();
    const ip = getClientIp(req) || 'unknown';
    if (
      !checkRateLimit(`mobile_login_ip:${ip}`, MAX_LOGIN_ATTEMPTS * 3, LOGIN_WINDOW_MS) ||
      !checkRateLimit(`mobile_login_email:${cleanEmail}:${ip}`, MAX_LOGIN_ATTEMPTS, LOGIN_WINDOW_MS)
    ) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
        { status: 429 }
      );
    }

    const account = await (prisma as any).candidateAccount.findUnique({
      where: { email: cleanEmail },
    });

    if (!account) {
      return NextResponse.json({ error: INVALID_CREDENTIALS_MSG }, { status: 401 });
    }

    let isPasswordValid = false;
    let shouldMigrateToHash = false;

    if (
      account.password &&
      (account.password.startsWith('$2a$') ||
        account.password.startsWith('$2b$') ||
        account.password.startsWith('$2y$'))
    ) {
      const normalized = account.password.startsWith('$2y$')
        ? `$2b$${account.password.slice(4)}`
        : account.password;
      isPasswordValid = await bcrypt.compare(password, normalized);
    } else {
      isPasswordValid = account.password === password;
      shouldMigrateToHash = isPasswordValid;
    }

    if (!isPasswordValid) {
      return NextResponse.json({ error: INVALID_CREDENTIALS_MSG }, { status: 401 });
    }

    if (shouldMigrateToHash) {
      bcrypt.hash(password, 12).then((hashed) => {
        (prisma as any).candidateAccount
          .update({
            where: { id: account.id },
            data: { password: hashed },
          })
          .catch((err: any) => console.error('Failed to migrate candidate password to hash:', err));
      });
    }

    (prisma as any).candidateAccount
      .update({
        where: { id: account.id },
        data: { lastLoginAt: new Date() },
      })
      .catch(console.error);

    if (account.twoFactorEnabled) {
      const sent = await issueAndSendOtp({
        candidateAccountId: account.id,
        purpose: '2fa_login',
        targetEmail: account.email,
      });
      if (!sent.ok) {
        return NextResponse.json({ error: sent.error }, { status: sent.status });
      }
      return NextResponse.json({
        requires2FA: true,
        candidateId: account.id,
        maskedEmail: maskEmail(account.email),
        cooldownSeconds: sent.cooldownSeconds,
      });
    }

    const deviceName =
      typeof rawBody?.deviceName === 'string' && rawBody.deviceName.trim()
        ? rawBody.deviceName.trim().slice(0, 80)
        : 'Mobile device';
    const { accessToken, refreshToken, expiresIn } = await issueMobileSessionTokens({
      id: account.id,
      email: account.email,
      name: account.name,
    });

    logSecurityEvent({
      actorId: account.id,
      actorRole: 'candidate',
      action: 'login_success',
      details: deviceName,
      req,
    });

    if (account.email) {
      const loginTime = new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      const emailPayload = buildGoJobSyncEmail({
        subject: 'New login to your GoJobSync account',
        greetingName: (account.name || 'Candidate').split(/\s+/)[0],
        pill: 'SECURITY ALERT',
        title: 'New login to your GoJobSync account',
        subtitle: `${deviceName} · ${loginTime} IST`,
        paragraphs: [
          'A new sign-in to your GoJobSync account was detected.',
          `Device: ${deviceName} | Time: ${loginTime} IST`,
        ],
        ctaLabel: 'Open GoJobSync',
        ctaUrl: `${process.env.APP_URL || 'https://www.gojobsync.com'}/careers/profile`,
        secondaryNote:
          'If this was you, no action is needed. If you do not recognize this sign-in, please change your password immediately from Settings.',
      });
      sendEmailWithSesFallback({
        to: account.email,
        subject: 'New login to your GoJobSync account',
        html: emailPayload.html,
        text: emailPayload.text,
      }).catch((err: unknown) => console.error('New login alert email error:', err));
    }

    const {
      password: _,
      emailVerificationToken: _vt,
      emailVerificationExpires: _ve,
      passwordResetToken: _prt,
      passwordResetExpires: _pre,
      resumePath: _rp,
      tokenInvalidBefore: _tib,
      ...safeAccount
    } = account;

    return NextResponse.json({
      token: accessToken,
      accessToken,
      refreshToken,
      expiresIn,
      candidate: {
        ...safeAccount,
        photoUrl: await resolveCandidatePhotoSignedUrl({
          id: account.id,
          photoPath: account.photoPath,
          photoUrl: account.photoUrl,
          updatedAt: account.updatedAt,
        }),
        emailVerified: Boolean(account.emailVerified),
      },
    });
  } catch (error: any) {
    console.error('Mobile login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
