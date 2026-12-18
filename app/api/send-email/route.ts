import { NextRequest, NextResponse } from 'next/server';
import {
  SESClient,
  SendEmailCommand,
  type SendEmailCommandInput,
} from '@aws-sdk/client-ses';
import nodemailer from 'nodemailer';

// ---------------------------------------------------------------------------
// AWS SES Client — ap-south-1 (Mumbai)
// ---------------------------------------------------------------------------
const sesClient = new SESClient({
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function parseEmails(toEmail: string | string[]): string[] {
  const raw = Array.isArray(toEmail) ? toEmail : String(toEmail).split(',');
  return raw
    .map(e => e.trim())
    .filter(e => e && e !== 'NA' && e.includes('@') && !e.startsWith('noemail'));
}

function buildHtml(subject: string, message: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        <tr>
          <td style="background:linear-gradient(135deg,#03045E,#0077B6);padding:32px 40px;text-align:center;">
            <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:800;">${subject}</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 40px;color:#1e293b;font-size:15px;line-height:1.7;">
            ${message.replace(/\n/g, '<br/>')}
          </td>
        </tr>
        <tr>
          <td style="background:#f8fafc;padding:20px 40px;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #e2e8f0;">
            &copy; 2026 GoJobSync &mdash; All Rights Reserved<br/>
            <a href="https://www.gojobsync.com" style="color:#0077B6;text-decoration:none;">www.gojobsync.com</a>
            &nbsp;&middot;&nbsp;
            <a href="mailto:unsubscribe@gojobsync.com?subject=Unsubscribe" style="color:#94a3b8;text-decoration:none;">Unsubscribe</a>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Send via AWS SES SDK
// ---------------------------------------------------------------------------
async function sendViaSES(emails: string[], subject: string, html: string) {
  const FROM = process.env.SES_FROM_EMAIL || 'hr@gojobsync.com';

  const results = await Promise.allSettled(
    emails.map(toAddress => {
      const params: SendEmailCommandInput = {
        Source: `GoJobSync <${FROM}>`,
        Destination: { ToAddresses: [toAddress] },
        ReplyToAddresses: [FROM],           // same domain — no mismatch
        Message: {
          Subject: { Data: subject, Charset: 'UTF-8' },
          Body: { Html: { Data: html, Charset: 'UTF-8' } },
        },
      };
      return sesClient.send(new SendEmailCommand(params));
    })
  );

  return results;
}

// ---------------------------------------------------------------------------
// Send via AWS Mail Manager SMTP (fallback)
// ---------------------------------------------------------------------------
async function sendViaSMTP(emails: string[], subject: string, html: string) {
  const FROM = `GoJobSync <${process.env.SES_FROM_EMAIL || 'hr@gojobsync.com'}>`;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'jwij4ht3pzhr.hkph.mail-manager-smtp.amazonaws.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD || process.env.SMTP_PASS,
    },
  });

  const results = await Promise.allSettled(
    emails.map(email =>
      transporter.sendMail({
        from: FROM,
        replyTo: process.env.SES_FROM_EMAIL || 'hr@gojobsync.com',
        to: email,
        subject,
        html,
        headers: {
          'X-Mailer': 'GoJobSync Mailer 1.0',
          'List-Unsubscribe': '<mailto:unsubscribe@gojobsync.com>',
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      })
    )
  );

  return results;
}

import { verifyUserAuth } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';

// ---------------------------------------------------------------------------
// POST /api/send-email
// ---------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  try {
    const { toEmail, subject, message } = await req.json();

    if (!toEmail || !subject || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const validEmails = parseEmails(toEmail);
    if (validEmails.length === 0) {
      return NextResponse.json({ error: 'No valid email addresses provided' }, { status: 400 });
    }

    // Security Check: Is this a public contact form message sent exclusively to official inboxes?
    const OFFICIAL_INBOXES = ['updates@gojobsync.com', 'hr@gojobsync.com', 'thejobsyncit@gmail.com', 'info@gojobsync.com'];
    const isInternalOfficialOnly = validEmails.every(e => OFFICIAL_INBOXES.includes(e.toLowerCase()));

    if (isInternalOfficialOnly) {
      // Public contact form: apply strict rate limiting (max 5 per minute per IP)
      const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
      if (!checkRateLimit(`contact_${ip}`, 5, 60000)) {
        return NextResponse.json({ error: 'Too many contact requests. Please wait a minute.' }, { status: 429 });
      }
    } else {
      // Arbitrary / external recipients (e.g., candidate emailing): MUST be authenticated CRM staff
      const auth = await verifyUserAuth(req);
      if (!auth.success) {
        return auth.response!;
      }
    }

    const html = buildHtml(subject, message);

    const hasSDKCredentials =
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_ACCESS_KEY_ID !== 'YOUR_AWS_ACCESS_KEY_ID' &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_SECRET_ACCESS_KEY !== 'YOUR_AWS_SECRET_ACCESS_KEY';

    // ── Primary: AWS SES SDK ──────────────────────────────────────────────
    if (hasSDKCredentials) {
      try {
        const results = await sendViaSES(validEmails, subject, html);
        const failed = results.filter(r => r.status === 'rejected');

        if (failed.length === validEmails.length) {
          throw new Error('All SES SDK sends failed — trying SMTP fallback');
        }

        return NextResponse.json({
          success: true,
          provider: 'aws-ses-sdk',
          message: `Emails sent (${validEmails.length - failed.length}/${validEmails.length})`,
        });
      } catch (sdkErr: any) {
        console.warn('[send-email] SES SDK failed, falling back to SMTP:', sdkErr.message);
      }
    }

    // ── Fallback: AWS Mail Manager SMTP ──────────────────────────────────
    const results = await sendViaSMTP(validEmails, subject, html);
    const failed = results.filter(r => r.status === 'rejected');

    if (failed.length === validEmails.length && validEmails.length > 0) {
      throw new Error(
        (failed[0] as PromiseRejectedResult).reason?.message || 'All SMTP sends failed'
      );
    }

    return NextResponse.json({
      success: true,
      provider: 'aws-ses-smtp',
      message: `Emails sent (${validEmails.length - failed.length}/${validEmails.length})`,
    });

  } catch (error: any) {
    console.error('[send-email] Fatal error:', error);
    return NextResponse.json(
      { error: `Email Error: ${error.message || 'Unknown'}` },
      { status: 500 }
    );
  }
}
