import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';
import { validateEmail } from '@/lib/emailValidator';
import {
  escapeHtml,
  sendEmailWithSesFallback,
  testSmtpConnection,
  validateEmailConfig,
} from '@/lib/mail';

const ADMIN_ROLES = ['admin', 'ADMIN', 'superadmin', 'SUPERADMIN'];

export async function GET(req: NextRequest) {
  const auth = await verifyUserAuth(req, ADMIN_ROLES);
  if (!auth.success) return auth.response!;

  const config = validateEmailConfig();
  const smtpDiagnostics = await testSmtpConnection();

  return NextResponse.json({
    ok: smtpDiagnostics.ok || config.sesConfigured,
    config: {
      smtpConfigured: config.smtpConfigured,
      sesConfigured: config.sesConfigured,
      missingSmtpVars: config.missingSmtpVars,
      missingSesVars: config.missingSesVars,
      senderEmail: config.senderEmail,
      smtpHost: config.smtpHost,
      smtpPort: config.smtpPort,
    },
    smtpDiagnostics,
  });
}

export async function POST(req: NextRequest) {
  const auth = await verifyUserAuth(req, ADMIN_ROLES);
  if (!auth.success) return auth.response!;

  const body = await req.json().catch(() => ({}));
  const emailCheck = validateEmail(String(body?.email || body?.to || ''));
  if (!emailCheck.isValid) {
    return NextResponse.json(
      { error: emailCheck.error || 'Please provide a valid recipient email address.' },
      { status: 400 }
    );
  }

  const smtpDiagnostics = await testSmtpConnection();
  const result = await sendEmailWithSesFallback({
    to: emailCheck.cleanEmail,
    subject: 'GoJobSync – Email Delivery Test',
    html: `<div style="font-family:sans-serif;padding:20px;color:#0F172A;">
      <h2 style="color:#0E7490;margin-top:0;">GoJobSync Email Test</h2>
      <p>This is a diagnostic test email sent to <strong>${escapeHtml(emailCheck.cleanEmail)}</strong>.</p>
      <p>Timestamp: ${escapeHtml(new Date().toISOString())}</p>
    </div>`,
  });

  if (!result.success) {
    return NextResponse.json(
      {
        ok: false,
        provider: result.provider,
        code: result.code || 'EMAIL_SEND_FAILED',
        error: result.error || 'Unable to send test email.',
        smtpDiagnostics,
      },
      { status: result.code === 'SMTP_CONFIG_MISSING' ? 503 : 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: 'Test email sent successfully.',
    provider: result.provider,
    messageId: result.messageId || null,
    smtpDiagnostics,
  });
}

