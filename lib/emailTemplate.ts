import { buildGoJobSyncEmail, escapeEmailHtml, getAppUrl, getEmailLogoUrl } from './email/layout';

export const GOJOBSYNC_LOGO_CID = 'gojobsync-logo';
export { escapeEmailHtml };

export type BrandedEmailOptions = {
  subject: string;
  heading: string;
  greeting?: string;
  paragraphs: string[];
  otpCode?: string;
  otpValidityText?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  securityNote?: string;
  logoSrc?: string;
  pill?: string;
};

export function buildBrandedEmailHtml(opts: BrandedEmailOptions): string {
  const greetingName = (opts.greeting || '').replace(/^hi\s+|^hello\s+|,$/gi, '').trim();
  const res = buildGoJobSyncEmail({
    subject: opts.subject,
    pill: opts.pill || (opts.otpCode ? 'VERIFICATION CODE' : 'ACCOUNT UPDATE'),
    title: opts.heading,
    greetingName: greetingName || 'there',
    paragraphs: opts.paragraphs,
    otpCode: opts.otpCode,
    otpValidityText: opts.otpValidityText,
    ctaLabel: opts.ctaLabel,
    ctaUrl: opts.ctaUrl,
    secondaryNote: opts.securityNote,
    logoUrl: getEmailLogoUrl(opts.logoSrc),
  });
  return res.html;
}

export function buildNewEmailOtpTemplate(otp: string, validityMinutes = 10) {
  return buildGoJobSyncEmail({
    subject: 'Verify Your New Email Address – GoJobSync',
    pill: 'VERIFICATION CODE',
    title: 'Verify your new email',
    paragraphs: [
      'We received a request to update the email address associated with your GoJobSync account.',
      'Please use the verification code below to confirm your new email address.',
    ],
    otpCode: otp,
    otpValidityText: `Expires in ${validityMinutes} minutes`,
    secondaryNote:
      'If you did not request this change, please ignore this email. Your existing email address will remain unchanged.',
    reasonText: 'You received this email because an email change was requested on your GoJobSync account.',
  });
}

export function buildRegistrationVerificationTemplate({
  name,
  email,
  verifyUrl,
}: {
  name: string;
  email: string;
  verifyUrl: string;
}) {
  return buildGoJobSyncEmail({
    subject: 'Verify your GoJobSync email address',
    pill: 'WELCOME TO GOJOBSYNC',
    title: 'Welcome to GoJobSync',
    greetingName: name,
    paragraphs: [
      `Thank you for creating your GoJobSync account (${email}). Please verify your email address to activate your account and apply to jobs.`,
    ],
    ctaLabel: 'Complete your profile',
    ctaUrl: verifyUrl || `${getAppUrl()}/careers/profile`,
    secondaryNote:
      'This verification link will expire in 24 hours. If you did not create a GoJobSync account, please ignore this email.',
    reasonText: 'You received this email because you registered an account on GoJobSync.',
  });
}

export function buildPasswordResetTemplate({
  name,
  email,
  resetUrl,
}: {
  name: string;
  email: string;
  resetUrl: string;
}) {
  return buildGoJobSyncEmail({
    subject: 'Reset your GoJobSync password',
    pill: 'PASSWORD RESET',
    title: 'Reset your password',
    greetingName: name,
    paragraphs: [
      `We received a request to reset the password for your GoJobSync account (${email}).`,
      'Click the button below to choose a new password.',
    ],
    ctaLabel: 'Reset password',
    ctaUrl: resetUrl,
    secondaryNote:
      'This password reset link will expire in 1 hour. If you did not request this change, please ignore this email.',
    reasonText: 'You received this email because a password reset was requested for your GoJobSync account.',
  });
}

export function buildPasswordChangedConfirmationTemplate({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  return buildGoJobSyncEmail({
    subject: 'Your GoJobSync Password Was Changed',
    pill: 'SECURITY',
    title: 'Password updated',
    greetingName: name,
    paragraphs: [
      `The password for your GoJobSync account (${email}) was recently changed.`,
      'If you made this change, no further action is needed.',
    ],
    secondaryNote:
      'If you did not change your password, please reset your password immediately or contact hr@gojobsync.com.',
    reasonText: 'You received this security notice because your GoJobSync password was changed.',
  });
}

export function buildSecurityNotificationTemplate({
  name,
  title,
  message,
}: {
  name: string;
  title: string;
  message: string;
}) {
  return buildGoJobSyncEmail({
    subject: `Security Alert: ${title} – GoJobSync`,
    pill: 'SECURITY ALERT',
    title,
    greetingName: name,
    paragraphs: [message],
    secondaryNote:
      'If you did not recognize this activity, please update your password immediately and contact hr@gojobsync.com.',
    reasonText: 'You received this security alert for your GoJobSync account.',
  });
}
