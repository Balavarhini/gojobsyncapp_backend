import crypto from 'crypto';
import { prisma } from '@/lib/db';
import { buildGoJobSyncEmail } from '@/lib/email/layout';
import {
  buildNewEmailOtpTemplate,
} from '@/lib/emailTemplate';
import { escapeHtml, sendEmailWithSesFallback } from '@/lib/mail';

export type OtpPurpose = '2fa_setup' | '2fa_login' | 'change_email' | 'email_verification' | 'password_reset';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_REQUESTS_IN_WINDOW = 5;

export function buildOtpEmailHtml({
  otp,
  purpose,
  logoUrl,
}: {
  otp: string;
  purpose: OtpPurpose;
  logoUrl: string;
}): string {
  const safeOtp = escapeHtml(otp);
  const safeLogo = escapeHtml(logoUrl);
  const intro =
    purpose === 'change_email'
      ? 'You requested to change the email address associated with your GoJobSync account.'
      : 'You requested a two-factor verification code for your GoJobSync account.';
  const actionLine =
    purpose === 'change_email'
      ? 'Enter this code in your GoJobSync application to verify your new email address.'
      : 'Enter this code in your GoJobSync application to complete verification.';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify Your New Email Address – GoJobSync</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F1F5F9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border-radius:16px;border:1px solid #E2E8F0;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;text-align:center;background-color:#FFFFFF;border-bottom:3px solid #06B6D4;">
              <img src="${safeLogo}" alt="GoJobSync" width="52" height="52" style="display:inline-block;vertical-align:middle;margin-bottom:8px;" />
              <div style="font-size:22px;font-weight:800;letter-spacing:-0.4px;">
                <span style="color:#0A2E5C;">GoJob</span><span style="color:#06B6D4;">Sync</span>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;background-color:#FFFFFF;">
              <p style="margin:0 0 14px;font-size:16px;font-weight:600;color:#0A2E5C;">Hello Candidate,</p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
                ${escapeHtml(intro)}
              </p>
              <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#0F172A;">
                Your verification code is:
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;">
                <tr>
                  <td align="center" style="background-color:#F0FDFA;border:1px solid #99F6E4;border-radius:12px;padding:18px 20px;">
                    <span style="font-size:32px;font-weight:800;letter-spacing:8px;color:#0A2E5C;font-family:'Courier New',Courier,monospace;">
                      ${safeOtp}
                    </span>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#334155;">
                This code is valid for <strong>10 minutes</strong>.
              </p>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
                ${escapeHtml(actionLine)}
              </p>
              <p style="margin:0 0 24px;font-size:13px;line-height:1.6;color:#64748B;">
                If you did not request this change, please ignore this email.
              </p>
              <hr style="border:none;border-top:1px solid #E2E8F0;margin:0 0 20px;" />
              <p style="margin:0;font-size:13px;line-height:1.6;color:#334155;">
                Regards,<br />
                <strong style="color:#0A2E5C;">GoJobSync HR Team</strong><br />
                <a href="https://www.gojobsync.com" style="color:#06B6D4;text-decoration:none;font-weight:600;">www.gojobsync.com</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background-color:#F8FAFC;text-align:center;border-top:1px solid #E2E8F0;">
              <p style="margin:0;font-size:11px;color:#64748B;">
                &copy; ${new Date().getFullYear()} GoJobSync. Automated security verification email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function hashOtp(otp: string): string {
  const secret = process.env.CANDIDATE_JWT_SECRET || process.env.JWT_SECRET || 'gojobsync_otp_secret';
  return crypto.createHmac('sha256', secret).update(otp).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export async function issueAndSendOtp({
  candidateAccountId,
  purpose,
  targetEmail,
}: {
  candidateAccountId: string;
  purpose: OtpPurpose;
  targetEmail: string;
}): Promise<{ ok: true; cooldownSeconds: number } | { ok: false; error: string; status: number }> {
  const now = new Date();

  const latest = await (prisma as any).candidateOtp.findFirst({
    where: { candidateAccountId, purpose },
    orderBy: { createdAt: 'desc' },
  });

  if (latest) {
    const elapsed = now.getTime() - new Date(latest.createdAt).getTime();
    if (elapsed < RESEND_COOLDOWN_MS) {
      const wait = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
      return {
        ok: false,
        error: `Please wait ${wait}s before requesting another verification code.`,
        status: 429,
      };
    }
  }

  const recentCount = await (prisma as any).candidateOtp.count({
    where: {
      candidateAccountId,
      purpose,
      createdAt: { gte: new Date(now.getTime() - RATE_WINDOW_MS) },
    },
  });
  if (recentCount >= MAX_REQUESTS_IN_WINDOW) {
    return {
      ok: false,
      error: 'Too many OTP requests. Please try again in an hour.',
      status: 429,
    };
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  // Invalidate any previous unused OTPs for the same purpose
  await (prisma as any).candidateOtp.updateMany({
    where: { candidateAccountId, purpose, used: false },
    data: { used: true },
  });

  const record = await (prisma as any).candidateOtp.create({
    data: {
      candidateAccountId,
      purpose,
      targetEmail,
      otpHash,
      expiresAt,
    },
  });

  const tpl =
    purpose === 'email_verification'
      ? buildGoJobSyncEmail({
        subject: 'Verify your GoJobSync email address',
        pill: 'VERIFICATION CODE',
        title: 'Verify your email',
        paragraphs: [
          'Enter the 6-digit verification code below in your GoJobSync app to verify your email address.',
        ],
        otpCode: otp,
        otpValidityText: 'Expires in 10 minutes',
        secondaryNote: 'If you did not create a GoJobSync account, you can safely ignore this email.',
        reasonText: 'You received this email to verify your GoJobSync email address.',
      })
      : purpose === 'change_email'
        ? buildNewEmailOtpTemplate(otp, 10)
        : purpose === 'password_reset'
          ? buildGoJobSyncEmail({
              subject: 'Your GoJobSync Password Reset Code',
              pill: 'PASSWORD RESET',
              title: 'Reset your password',
              paragraphs: [
                'Use the 6-digit verification code below in the GoJobSync app to reset your password.',
              ],
              otpCode: otp,
              otpValidityText: 'Expires in 10 minutes',
              secondaryNote: 'If you did not request a password reset, you can safely ignore this email.',
              reasonText: 'You received this email because a password reset was requested on GoJobSync.',
            })
          : buildGoJobSyncEmail({
          subject: 'Your Two-Factor Verification Code – GoJobSync',
          pill: 'TWO-FACTOR CODE',
          title: 'Two-factor verification',
          paragraphs: [
            'Use the single-use verification code below to complete your sign-in or security verification.',
          ],
          otpCode: otp,
          otpValidityText: 'Expires in 10 minutes',
          secondaryNote: 'If you did not request this code, please ignore this email and secure your account.',
          reasonText: 'You received this email because two-factor authentication was triggered on your GoJobSync account.',
        });

  const mailResult = await sendEmailWithSesFallback({
    to: targetEmail,
    subject: tpl.subject,
    text: tpl.text,
    html: tpl.html,
  });

  if (!mailResult.success) {
    await (prisma as any).candidateOtp.update({
      where: { id: record.id },
      data: { used: true },
    });
    return {
      ok: false,
      error:
        mailResult.code === 'SMTP_CONFIG_MISSING'
          ? mailResult.error || 'Email delivery is not configured on the server.'
          : 'Unable to send verification email. Please try again.',
      status: mailResult.code === 'SMTP_CONFIG_MISSING' ? 503 : 502,
    };
  }

  return { ok: true, cooldownSeconds: Math.round(RESEND_COOLDOWN_MS / 1000) };
}

export async function verifyOtpCode({
  candidateAccountId,
  purpose,
  otp,
  targetEmail,
}: {
  candidateAccountId: string;
  purpose: OtpPurpose;
  otp: string;
  targetEmail?: string;
}): Promise<{ ok: true; targetEmail: string } | { ok: false; error: string; status: number }> {
  const cleanOtp = String(otp || '').trim();
  if (!/^\d{6}$/.test(cleanOtp)) {
    return { ok: false, error: 'Enter the 6-digit verification code.', status: 400 };
  }

  const record = await (prisma as any).candidateOtp.findFirst({
    where: {
      candidateAccountId,
      purpose,
      used: false,
      ...(targetEmail ? { targetEmail } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) {
    return { ok: false, error: 'No active verification code found. Please request a new code.', status: 400 };
  }

  if (new Date(record.expiresAt).getTime() < Date.now()) {
    await (prisma as any).candidateOtp.update({ where: { id: record.id }, data: { used: true } });
    return { ok: false, error: 'Verification code expired. Request a new code.', status: 400 };
  }

  if (record.attempts >= record.maxAttempts) {
    await (prisma as any).candidateOtp.update({ where: { id: record.id }, data: { used: true } });
    return { ok: false, error: 'Too many incorrect attempts. Please request a new code.', status: 429 };
  }

  const candidateHash = hashOtp(cleanOtp);
  if (!safeEqualHex(candidateHash, record.otpHash)) {
    const nextAttempts = record.attempts + 1;
    await (prisma as any).candidateOtp.update({
      where: { id: record.id },
      data: {
        attempts: nextAttempts,
        ...(nextAttempts >= record.maxAttempts ? { used: true } : {}),
      },
    });
    const remaining = record.maxAttempts - nextAttempts;
    return {
      ok: false,
      error:
        remaining > 0
          ? `Invalid verification code (${remaining} attempt(s) remaining).`
          : 'Too many incorrect attempts. Please request a new code.',
      status: 401,
    };
  }

  await (prisma as any).candidateOtp.update({
    where: { id: record.id },
    data: { used: true },
  });

  return { ok: true, targetEmail: record.targetEmail };
}

