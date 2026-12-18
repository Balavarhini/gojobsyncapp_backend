import crypto from 'crypto';
import {
  buildPasswordResetTemplate,
  buildRegistrationVerificationTemplate,
} from '@/lib/emailTemplate';
import {
  resolveDispatchOrigin,
  escapeHtml,
  sendEmailWithSesFallback,
} from '@/lib/mail';

export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

export function hashVerificationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateVerificationTokenPair(): {
  rawToken: string;
  hashedToken: string;
  expiresAt: Date;
} {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return {
    rawToken,
    hashedToken: hashVerificationToken(rawToken),
    expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
  };
}

export function buildVerificationEmailHtml({
  name,
  email,
  verifyUrl,
  logoUrl,
}: {
  name: string;
  email: string;
  verifyUrl: string;
  logoUrl: string;
}): string {
  const safeName = escapeHtml(name || 'Candidate');
  const safeEmail = escapeHtml(email);
  const safeUrl = escapeHtml(verifyUrl);
  const safeLogo = escapeHtml(logoUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your GoJobSync email</title>
</head>
<body style="margin:0;padding:0;background-color:#ECFEFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#ECFEFF;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border-radius:16px;border:1px solid #CFFAFE;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#0E7490,#0891B2,#06B6D4);padding:28px 32px;text-align:center;">
              <img src="${safeLogo}" alt="GoJobSync" width="48" height="48" style="border-radius:12px;background:#FFFFFF;padding:4px;display:inline-block;margin-bottom:12px;" />
              <div style="font-size:22px;font-weight:800;color:#FFFFFF;letter-spacing:-0.3px;">GoJobSync</div>
              <div style="font-size:13px;color:#CFFAFE;margin-top:4px;">Verify your candidate email address</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0F172A;">Welcome to GoJobSync, ${safeName}!</h1>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
                Thank you for creating your GoJobSync account for <strong>${safeEmail}</strong>. Please verify your email address to activate your account and apply to jobs.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td align="center" style="background-color:#0891B2;border-radius:10px;">
                    <a href="${safeUrl}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;color:#FFFFFF;text-decoration:none;">
                      Verify Email
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#64748B;">
                This verification link will expire in <strong>24 hours</strong>. If the button does not work, copy and paste this secure link into your browser:
              </p>
              <p style="margin:0 0 20px;font-size:12px;line-height:1.5;word-break:break-all;color:#0E7490;background-color:#F0FDFA;padding:12px;border-radius:8px;border:1px solid #CCFBF1;">
                ${safeUrl}
              </p>
              <hr style="border:none;border-top:1px solid #E2E8F0;margin:24px 0;" />
              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748B;">
                Need help? Contact our support team at <a href="mailto:careers@gojobsync.com" style="color:#0891B2;text-decoration:none;">careers@gojobsync.com</a> or <a href="mailto:hr@gojobsync.com" style="color:#0891B2;text-decoration:none;">hr@gojobsync.com</a>.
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

export async function sendCandidateVerificationEmail({
  name,
  email,
  rawToken,
  origin,
}: {
  name: string;
  email: string;
  rawToken: string;
  origin?: string;
}) {
  const baseUrl = resolveDispatchOrigin(origin);
  const verifyUrl = `${baseUrl}/careers/verify-email?token=${encodeURIComponent(rawToken)}`;
  const { subject, html } = buildRegistrationVerificationTemplate({ name, email, verifyUrl });

  return sendEmailWithSesFallback({
    to: email,
    subject,
    html,
    replyTo: 'careers@gojobsync.com',
  });
}

export async function sendCandidatePasswordResetEmail({
  name,
  email,
  rawToken,
  origin,
}: {
  name: string;
  email: string;
  rawToken: string;
  origin?: string;
}) {
  const baseUrl = resolveDispatchOrigin(origin);
  const resetUrl = `${baseUrl}/careers/reset-password?token=${encodeURIComponent(rawToken)}`;
  const { subject, html } = buildPasswordResetTemplate({ name, email, resetUrl });

  return sendEmailWithSesFallback({
    to: email,
    subject,
    html,
    replyTo: 'careers@gojobsync.com',
  });
}

