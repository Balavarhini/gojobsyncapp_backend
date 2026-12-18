import fs from 'fs';
import path from 'path';
import { SendRawEmailCommand, SESClient } from '@aws-sdk/client-ses';
import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer';
import { validateEmail } from '@/lib/emailValidator';
import { GOJOBSYNC_LOGO_CID } from '@/lib/emailTemplate';

let cachedLogoBuffer: Buffer | null | undefined;
function getGoJobSyncLogoBuffer(): Buffer | null {
  if (cachedLogoBuffer !== undefined) return cachedLogoBuffer;
  try {
    const logoPath = path.join(process.cwd(), 'public', 'gojobsync-logo.png');
    if (fs.existsSync(logoPath)) {
      cachedLogoBuffer = fs.readFileSync(logoPath);
      return cachedLogoBuffer;
    }
  } catch {
    /* ignore */
  }
  cachedLogoBuffer = null;
  return null;
}

const DEFAULT_SMTP_HOST = 'jwij4ht3pzhr.hkph.mail-manager-smtp.amazonaws.com';

export function getSmtpHost(): string {
  return (process.env.SMTP_HOST || DEFAULT_SMTP_HOST).trim();
}

export function getSmtpPort(): number {
  const parsed = Number(process.env.SMTP_PORT || 587);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 587;
}

export function getSenderEmail(): string {
  return (process.env.SMTP_FROM || process.env.SES_FROM_EMAIL || 'hr@gojobsync.com').trim();
}

export function getSenderFrom(): string {
  const email = getSenderEmail();
  return email.includes('<') ? email : `"GoJobSync" <${email}>`;
}

export function getSmtpAuth() {
  return {
    user: process.env.SMTP_USER?.trim(),
    pass: (process.env.SMTP_PASSWORD || process.env.SMTP_PASS)?.trim(),
  };
}

export function hasSmtpConfig(): boolean {
  const auth = getSmtpAuth();
  return Boolean(getSmtpHost() && auth.user && auth.pass);
}

export function validateEmailConfig(): {
  smtpConfigured: boolean;
  sesConfigured: boolean;
  missingSmtpVars: string[];
  missingSesVars: string[];
  senderEmail: string;
  smtpHost: string;
  smtpPort: number;
} {
  const missingSmtpVars: string[] = [];
  if (!process.env.SMTP_HOST?.trim()) missingSmtpVars.push('SMTP_HOST');
  if (!process.env.SMTP_USER?.trim()) missingSmtpVars.push('SMTP_USER');
  if (!(process.env.SMTP_PASSWORD || process.env.SMTP_PASS)?.trim()) missingSmtpVars.push('SMTP_PASSWORD');
  if (!(process.env.SMTP_FROM || process.env.SES_FROM_EMAIL)?.trim()) missingSmtpVars.push('SES_FROM_EMAIL');

  const missingSesVars: string[] = [];
  if (!(process.env.AWS_SES_REGION || process.env.AWS_REGION)?.trim()) missingSesVars.push('AWS_REGION');
  if (!process.env.AWS_ACCESS_KEY_ID?.trim()) missingSesVars.push('AWS_ACCESS_KEY_ID');
  if (!process.env.AWS_SECRET_ACCESS_KEY?.trim()) missingSesVars.push('AWS_SECRET_ACCESS_KEY');

  const smtpConfigured = hasSmtpConfig();
  const sesConfigured = missingSesVars.length === 0;

  if (!smtpConfigured) {
    console.warn(`[mail] Missing SMTP configuration variable(s): ${missingSmtpVars.join(', ')}`);
  }

  return {
    smtpConfigured,
    sesConfigured,
    missingSmtpVars,
    missingSesVars,
    senderEmail: getSenderEmail(),
    smtpHost: getSmtpHost(),
    smtpPort: getSmtpPort(),
  };
}

// Startup configuration check (logs only missing variable names, never secret values)
validateEmailConfig();

/**
 * Creates a pooled SMTP transporter for bulk/cron sends so connections are reused safely
 * without opening thousands of fresh TCP/TLS handshakes. Call `.close()` in `finally`.
 */
export function createPooledTransporter(maxConnections = 8) {
  const port = getSmtpPort();
  return nodemailer.createTransport({
    host: getSmtpHost(),
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    tls: {
      minVersion: 'TLSv1.2',
    },
    pool: true,
    maxConnections,
    maxMessages: 250,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    auth: getSmtpAuth(),
  });
}

export const transporter = createPooledTransporter(5);

export async function testSmtpConnection(): Promise<{
  ok: boolean;
  host: string;
  port: number;
  tls: boolean;
  authConfigured: boolean;
  senderEmail: string;
  missingVars?: string[];
  code?: string;
  error?: string;
}> {
  const cfg = validateEmailConfig();
  if (!cfg.smtpConfigured) {
    return {
      ok: false,
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      tls: cfg.smtpPort !== 465,
      authConfigured: false,
      senderEmail: cfg.senderEmail,
      missingVars: cfg.missingSmtpVars,
      code: 'SMTP_CONFIG_MISSING',
      error: 'Email delivery is not configured on the server – SMTP credentials missing.',
    };
  }

  const testTransport = nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.smtpPort === 465,
    requireTLS: cfg.smtpPort !== 465,
    tls: { minVersion: 'TLSv1.2' },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: getSmtpAuth(),
  });

  try {
    await testTransport.verify();
    return {
      ok: true,
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      tls: true,
      authConfigured: true,
      senderEmail: cfg.senderEmail,
    };
  } catch (err: any) {
    const code = err?.code || err?.name || 'SMTP_VERIFY_FAILED';
    console.error('SMTP connection verify failed:', code);
    return {
      ok: false,
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      tls: cfg.smtpPort !== 465,
      authConfigured: true,
      senderEmail: cfg.senderEmail,
      code,
      error: `SMTP connection/authentication failed (${code}).`,
    };
  } finally {
    testTransport.close();
  }
}

/**
 * Checks whether a candidate email stored in DB is valid and safe to send to.
 * Filters empty, placeholder `noemail-*`, typo TLDs, and disposable domains.
 */
export function isDeliverableEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false;
  const clean = email.trim().toLowerCase();
  if (!clean || clean === 'na' || clean.startsWith('noemail') || clean.startsWith('no-email')) {
    return false;
  }
  return validateEmail(clean).isValid;
}

/**
 * Escapes HTML special characters for user-supplied fields in transactional/digest emails.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function resolveAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'https://www.gojobsync.com').replace(/\/+$/, '');
}

export function resolveDispatchOrigin(reqOrigin?: string): string {
  if (reqOrigin) {
    const trimmed = reqOrigin.replace(/\/+$/, '');
    if (trimmed === 'https://gojobsync.com') {
      return 'https://www.gojobsync.com';
    }
    return trimmed;
  }
  return resolveAppBaseUrl();
}

function createSesClient(): SESClient | null {
  const region = process.env.AWS_SES_REGION || process.env.AWS_REGION;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  if (!region && !accessKeyId) return null;

  return new SESClient({
    region: region || 'ap-south-1',
    ...(accessKeyId && secretAccessKey
      ? { credentials: { accessKeyId, secretAccessKey } }
      : {}),
  });
}

function maskRecipientForLog(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  return `${local.slice(0, 2)}***@${domain}`;
}

export type EmailAttachment = {
  filename: string;
  content: Buffer;
  contentType?: string;
};

export async function sendEmailWithSesFallback({
  from,
  to,
  subject,
  html,
  text,
  replyTo,
  attachments,
}: {
  from?: string;
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}): Promise<{
  success: boolean;
  provider: 'ses' | 'smtp' | 'none';
  messageId?: string;
  timestamp: string;
  code?: string;
  error?: string;
}> {
  const timestamp = new Date().toISOString();
  const maskedTo = maskRecipientForLog(to);
  const senderFrom = from || getSenderFrom();
  const sesClient = createSesClient();
  const smtpReady = hasSmtpConfig();

  if (!smtpReady && !sesClient) {
    console.warn(`[mail-diag] ${timestamp} provider=none to=${maskedTo} status=config_missing`);
    return {
      success: false,
      provider: 'none',
      timestamp,
      code: 'SMTP_CONFIG_MISSING',
      error: 'Email delivery is not configured on the server – SMTP credentials missing.',
    };
  }

  const logoBuffer = html.includes(`cid:${GOJOBSYNC_LOGO_CID}`) ? getGoJobSyncLogoBuffer() : null;
  const inlineAttachments = logoBuffer
    ? [
      {
        filename: 'gojobsync-logo.png',
        content: logoBuffer,
        cid: GOJOBSYNC_LOGO_CID,
        contentDisposition: 'inline' as const,
        contentType: 'image/png',
      },
    ]
    : [];
  const allAttachments = [
    ...inlineAttachments,
    ...(attachments || []).map((a) => ({
      filename: a.filename,
      content: a.content,
      contentDisposition: 'attachment' as const,
      contentType: a.contentType || 'application/pdf',
    })),
  ];

  // Preferred: AWS SES SDK when configured (using SendRawEmailCommand to embed inline CID logo)
  if (sesClient && process.env.EMAIL_PRIMARY !== 'smtp') {
    try {
      const rawMessage = await new MailComposer({
        from: senderFrom,
        to,
        subject,
        html,
        ...(text ? { text } : {}),
        ...(replyTo ? { replyTo } : {}),
        ...(allAttachments.length > 0 ? { attachments: allAttachments } : {}),
      })
        .compile()
        .build();

      const cmd = new SendRawEmailCommand({
        RawMessage: { Data: rawMessage },
      });
      const res = await sesClient.send(cmd);
      console.info(
        `[mail-diag] ${timestamp} provider=ses to=${maskedTo} status=accepted messageId=${res.MessageId || 'none'}`
      );
      return { success: true, provider: 'ses', messageId: res.MessageId, timestamp };
    } catch (err: any) {
      const reason = err?.name || err?.Code || 'SESError';
      console.warn(`[mail-diag] ${timestamp} provider=ses to=${maskedTo} status=failed reason=${reason}`);
      if (!smtpReady) {
        return {
          success: false,
          provider: 'ses',
          timestamp,
          code: 'EMAIL_SEND_FAILED',
          error: 'Unable to send verification email. Please try again.',
        };
      }
    }
  }

  // Fallback (or primary if EMAIL_PRIMARY=smtp): AWS Mail Manager SMTP
  if (smtpReady) {
    const smtpTransport = createPooledTransporter(2);
    try {
      const info = await smtpTransport.sendMail({
        from: senderFrom,
        to,
        subject,
        html,
        ...(text ? { text } : {}),
        ...(replyTo ? { replyTo } : {}),
        ...(allAttachments.length > 0 ? { attachments: allAttachments } : {}),
      });
      console.info(
        `[mail-diag] ${timestamp} provider=smtp to=${maskedTo} status=accepted messageId=${info.messageId || 'none'} response=${String(info.response || '').slice(0, 60)}`
      );
      return { success: true, provider: 'smtp', messageId: info.messageId, timestamp };
    } catch (err: any) {
      const reason = err?.code || err?.name || 'SMTPError';
      console.error(`[mail-diag] ${timestamp} provider=smtp to=${maskedTo} status=failed reason=${reason}`);
      return {
        success: false,
        provider: 'smtp',
        timestamp,
        code: 'EMAIL_SEND_FAILED',
        error: 'Unable to send verification email. Please try again.',
      };
    } finally {
      smtpTransport.close();
    }
  }

  return {
    success: false,
    provider: 'none',
    timestamp,
    code: 'SMTP_CONFIG_MISSING',
    error: 'Email delivery is not configured on the server – SMTP credentials missing.',
  };
}

export const sendEmail = async ({
  to,
  subject,
  html,
  text,
  replyTo,
  attachments,
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}) => {
  const result = await sendEmailWithSesFallback({ to, subject, html, text, replyTo, attachments });
  return result;
};
