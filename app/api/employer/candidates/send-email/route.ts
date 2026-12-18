import { NextRequest, NextResponse } from 'next/server';
import { getEmployerId } from '@/lib/auth';
import { sendEmailWithSesFallback } from '@/lib/mail';

export async function POST(req: NextRequest) {
  const employerId = await getEmployerId(req);
  if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  try {
    const { toEmail, subject, message, fromEmail, companyName, interviewDetails } = await req.json();

    if (!toEmail || !subject || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (interviewDetails?.date) {
      const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
      if (String(interviewDetails.date) < todayIst) {
        return NextResponse.json({ error: 'Past interview dates cannot be scheduled. Please select today or a future date.' }, { status: 400 });
      }
    }

    const senderDisplay = companyName ? `${companyName} via GoJobSync` : 'GoJobSync';
    const replyEmail = fromEmail || process.env.SMTP_EMAIL || 'thejobsyncit@gmail.com';

    // Format interview details box if provided
    let interviewHtml = '';
    if (interviewDetails && (interviewDetails.date || interviewDetails.time || interviewDetails.mode || interviewDetails.meetingLink)) {
      interviewHtml = `
        <div style="background: #f1f5f9; border-left: 4px solid #4F46E5; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
          <h3 style="margin: 0 0 10px 0; font-size: 15px; color: #1e293b; font-weight: 700;">📅 Interview Schedule Details</h3>
          ${interviewDetails.jobTitle ? `<div style="margin: 5px 0; font-size: 14px; color: #334155;"><strong>Position:</strong> ${interviewDetails.jobTitle}</div>` : ''}
          ${interviewDetails.date ? `<div style="margin: 5px 0; font-size: 14px; color: #334155;"><strong>Date:</strong> ${interviewDetails.date}</div>` : ''}
          ${interviewDetails.time ? `<div style="margin: 5px 0; font-size: 14px; color: #334155;"><strong>Time:</strong> ${interviewDetails.time}</div>` : ''}
          ${interviewDetails.mode ? `<div style="margin: 5px 0; font-size: 14px; color: #334155;"><strong>Mode / Platform:</strong> ${interviewDetails.mode}</div>` : ''}
          ${interviewDetails.meetingLink ? `<div style="margin: 5px 0; font-size: 14px; color: #334155;"><strong>Meeting Link / Venue:</strong> <a href="${interviewDetails.meetingLink}" style="color: #4F46E5; font-weight: 600; text-decoration: underline;">${interviewDetails.meetingLink}</a></div>` : ''}
        </div>
      `;
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background: #f0f4f8; margin: 0; padding: 0; }
          .container { max-width: 620px; margin: 32px auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
          .header { background: linear-gradient(135deg, #03045E, #0077B6); padding: 32px 40px; text-align: center; }
          .header h1 { color: white; margin: 0; font-size: 22px; font-weight: 800; }
          .header p { color: rgba(255,255,255,0.9); margin: 6px 0 0; font-size: 13px; }
          .body { padding: 32px 40px; color: #1e293b; font-size: 14.5px; line-height: 1.65; }
          .footer { background: #f8fafc; padding: 20px 40px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${subject}</h1>
            ${companyName ? `<p>Sent by <strong>${companyName}</strong> via GoJobSync</p>` : ''}
          </div>
          <div class="body">
            ${interviewHtml}
            <div style="white-space: pre-line;">
              ${message.replace(/\n/g, '<br/>')}
            </div>
          </div>
          <div class="footer">
            ${fromEmail ? `Reply directly to this email (<a href="mailto:${replyEmail}" style="color: #4F46E5;">${replyEmail}</a>) to respond to ${companyName || 'the employer'}.<br/>` : ''}
            © 2026 GoJobSync — All Rights Reserved<br/>
            www.gojobsync.com
          </div>
        </div>
      </body>
      </html>
    `;

    const result = await sendEmailWithSesFallback({
      from: `"${senderDisplay}" <${process.env.SMTP_FROM || 'hr@gojobsync.com'}>`,
      replyTo: replyEmail,
      to: toEmail,
      subject,
      html,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error || 'Unable to send email.' }, { status: 502 });
    }

    return NextResponse.json({ success: true, message: 'Email sent successfully' });
  } catch (error: any) {
    console.error('Error sending email:', error);
    return NextResponse.json({ error: `SMTP Error: ${error.message || 'Unknown'}` }, { status: 500 });
  }
}
