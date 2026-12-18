import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Allow up to 60s for bulk email batches

export async function POST(req: NextRequest) {
  try {
    const { candidateIds, subject, message } = await req.json();

    if (!candidateIds || !Array.isArray(candidateIds) || candidateIds.length === 0) {
      return NextResponse.json({ error: 'No candidates selected' }, { status: 400 });
    }

    if (!subject || !message) {
      return NextResponse.json({ error: 'Missing subject or message' }, { status: 400 });
    }

    const candidates = await prisma.candidate.findMany({
      where: {
        id: { in: candidateIds }
      }
    });

    const validCandidates = candidates.filter(c => {
      const isAlreadySent = (c as any).emailSent || c.status === 'completed';
      const hasEmail = c.email && !c.email.startsWith('noemail-');
      return hasEmail && !isAlreadySent;
    });

    // If all candidates in this batch already received email or have invalid emails, return 200 skipped
    if (validCandidates.length === 0) {
      return NextResponse.json({ 
        success: true, 
        count: 0, 
        skipped: candidates.length,
        message: 'All candidates in this batch have already received an email or have invalid emails. Skipped duplicate send.' 
      }, { status: 200 });
    }

    const sender = 'hr@gojobsync.com';

    // Use SMTP connection pooling and socket timeouts to prevent timeouts and dropped sockets
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'jwij4ht3pzhr.hkph.mail-manager-smtp.amazonaws.com',
      port: 587,
      secure: false, // TLS
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD || process.env.SMTP_PASS,
      }
    });

    let successCount = 0;
    let failCount = 0;

    const htmlTemplate = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background: #f0f4f8; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 32px auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
          .header { background: linear-gradient(135deg, #03045E, #0077B6); padding: 32px 40px; text-align: center; }
          .header h1 { color: white; margin: 0; font-size: 22px; font-weight: 800; }
          .body { padding: 32px 40px; color: #1e293b; font-size: 15px; line-height: 1.6; }
          .footer { background: #f8fafc; padding: 20px 40px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${subject}</h1>
          </div>
          <div class="body">
            ${message.replace(/\n/g, '<br/>')}
          </div>
          <div class="footer">
            © 2026 GoJobSync — All Rights Reserved<br/>
            www.gojobsync.com
          </div>
        </div>
      </body>
      </html>
    `;

    // Process in parallel batches of 3 for fast, non-blocking delivery
    const CONCURRENCY = 3;
    for (let i = 0; i < validCandidates.length; i += CONCURRENCY) {
      const batch = validCandidates.slice(i, i + CONCURRENCY);
      await Promise.all(batch.map(async (c) => {
        try {
          await transporter.sendMail({
            from: `"GoJobSync" <${sender}>`,
            to: c.email,
            replyTo: process.env.SMTP_EMAIL || 'thejobsyncit@gmail.com',
            subject: subject,
            html: htmlTemplate,
          });

          // Mark as completed and record emailSent
          await (prisma.candidate as any).update({
            where: { id: c.id },
            data: { status: 'completed', emailSent: true, updatedAt: new Date() }
          });
          successCount++;
        } catch (err: any) {
          console.error(`Failed to send email to ${c.email}:`, err?.message || err);
          failCount++;
        }
      }));
    }

    return NextResponse.json({ 
      success: true, 
      count: successCount,
      failed: failCount,
      skipped: candidates.length - validCandidates.length,
      message: `Successfully sent ${successCount} emails. Failed: ${failCount}` 
    });
  } catch (error: any) {
    console.error('Error sending bulk emails:', error);
    return NextResponse.json({ error: `Server Error: ${error.message || 'Unknown'}` }, { status: 500 });
  }
}
