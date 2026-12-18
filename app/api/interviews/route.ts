import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { notifyInterviewScheduled } from '@/lib/whatsapp';
import nodemailer from 'nodemailer';

// GET /api/interviews
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || '';
    const interviewerId = searchParams.get('interviewerId') || '';

    const where: Record<string, unknown> = {};
    if (status && status !== 'all') where.status = status;
    if (interviewerId) where.interviewerId = interviewerId;

    const interviews = await prisma.interview.findMany({
      where: where as any,
      include: {
        candidate: { select: { name: true } },
        requirement: { select: { title: true } },
        interviewer: { select: { name: true } },
      },
      orderBy: { scheduledAt: 'desc' },
    });

    const parsed = interviews.map(i => ({
      ...i,
      candidateName: i.candidate?.name ?? null,
      requirementTitle: i.requirement.title,
      interviewerName: i.interviewer?.name ?? null,
    }));

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Error fetching interviews:', error);
    return NextResponse.json({ error: 'Failed to fetch interviews' }, { status: 500 });
  }
}

// POST /api/interviews
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    const errors: string[] = [];
    if (!data.candidateId) errors.push('Candidate is required');
    if (!data.requirementId) errors.push('Requirement is required');
    if (!data.interviewerId) errors.push('Interviewer is required');
    if (!data.scheduledAt) errors.push('Schedule date/time is required');

    if (errors.length > 0) {
      return NextResponse.json({ error: 'Validation failed', errors }, { status: 400 });
    }

    const interview = await prisma.interview.create({
      data: {
        candidateId: data.candidateId,
        requirementId: data.requirementId,
        interviewerId: data.interviewerId,
        scheduledAt: data.scheduledAt,
        duration: Number(data.duration) || 60,
        type: data.type || 'technical',
        status: 'scheduled',
      },
      include: {
        candidate: { select: { name: true } },
        requirement: { select: { title: true } },
        interviewer: { select: { name: true } },
      },
    });

    // Update candidate status
    await prisma.candidate.update({
      where: { id: data.candidateId },
      data: { status: 'interview_scheduled' },
    });

    // Send WhatsApp notification to candidate (fire-and-forget)
    try {
      const candidate = await prisma.candidate.findUnique({
        where: { id: data.candidateId },
        select: { phone: true, name: true, email: true },
      });
      const phone = candidate?.phone;
      const email = candidate?.email;
      const name = candidate?.name || 'Candidate';
      const dt = new Date(data.scheduledAt);
      const dateStr = dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
      const timeStr = dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
      
      if (phone) {
        notifyInterviewScheduled(
          phone,
          name,
          interview.requirement.title,
          dateStr,
          timeStr,
          data.type || 'Technical',
          data.notes
        ).catch(console.error);
      }
      
      // Send Email Notification
      if (email) {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'jwij4ht3pzhr.hkph.mail-manager-smtp.amazonaws.com',
          port: 587,
          secure: false, // TLS
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD || process.env.SMTP_PASS,
          }
        });

        const subject = `Interview Scheduled: ${interview.requirement.title}`;
        const message = `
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
                <h1>Interview Scheduled</h1>
              </div>
              <div class="body">
                <p>Dear ${name},</p>
                <p>We are pleased to inform you that your interview for the <strong>${interview.requirement.title}</strong> role has been scheduled.</p>
                
                <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 16px; margin: 24px 0; border-radius: 4px;">
                  <h3 style="color: #b45309; margin-top: 0; font-size: 16px;">Meeting Details & Instructions</h3>
                  <p style="margin-bottom: 8px;"><strong>Date:</strong> ${dateStr}</p>
                  <p style="margin-bottom: 8px;"><strong>Time:</strong> ${timeStr}</p>
                  <p style="margin-bottom: 8px;"><strong>Type:</strong> ${data.type || 'Technical'} Interview</p>
                  <p style="margin-bottom: 8px; display: flex; align-items: center;">
                    <strong>Meeting Link:</strong> 
                    <a href="https://meet.jit.si/GoJobSync-Interview-${interview.id}" target="_blank" style="display: inline-block; background-color: #2563eb; color: white; text-decoration: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; margin-left: 12px;">Join Interview Now</a>
                  </p>
                  <p style="margin-bottom: 8px; font-size: 13px; color: #78350f;">(If using the app manually, use Meet ID: <strong>GoJobSync-Interview-${interview.id}</strong>)</p>
                  
                  <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #fde68a;">
                    <p style="font-weight: bold; color: #92400e; margin-bottom: 8px;">🚨 Important Instructions:</p>
                    <ol style="margin-top: 0; padding-left: 20px; color: #92400e; font-size: 14px;">
                      <li style="margin-bottom: 4px;">Please install the <a href="https://play.google.com/store/apps/details?id=org.jitsi.meet" target="_blank" style="color: #b45309; font-weight: bold; text-decoration: underline;">Jitsi Meet app</a> on your mobile device (If using a laptop, it will open in the browser directly).</li>
                      <li style="margin-bottom: 4px;">Set your display name and email (<strong>${email}</strong>) in the app settings.</li>
                      <li>Click the blue <strong>"Join Interview Now"</strong> button above to connect at the scheduled time.</li>
                    </ol>
                  </div>
                </div>

                <p>Please be prepared and ensure you are available at the scheduled time.</p>
                <br/>
                <p>Best regards,<br/>GoJobSync HR Team</p>
              </div>
              <div class="footer">
                © ${new Date().getFullYear()} GoJobSync — All Rights Reserved<br/>
                www.gojobsync.com
              </div>
            </div>
          </body>
          </html>
        `;

        await transporter.sendMail({
          from: '"GoJobSync" <hr@gojobsync.com>',
          to: email,
          subject: subject,
          html: message,
        });
      }
    } catch (waErr) {
      console.error('[Notification] Interview notification failed:', waErr);
    }

    return NextResponse.json({
      ...interview,
      candidateName: interview.candidate?.name ?? null,
      requirementTitle: interview.requirement.title,
      interviewerName: interview.interviewer?.name ?? null,
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating interview:', error);
    return NextResponse.json({ error: 'Failed to create interview' }, { status: 500 });
  }
}

// DELETE /api/interviews
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Interview ID is required' }, { status: 400 });
    }

    const interview = await prisma.interview.findUnique({
      where: { id },
      select: { candidateId: true }
    });

    if (!interview) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }

    await prisma.interview.delete({ where: { id } });

    // Mark candidate back to 'new' (or a different status) since interview was deleted
    if (interview.candidateId) {
      await prisma.candidate.update({
        where: { id: interview.candidateId },
        data: { status: 'new' }
      });
    }

    return NextResponse.json({ success: true, message: 'Interview deleted successfully' });
  } catch (error) {
    console.error('Error deleting interview:', error);
    return NextResponse.json({ error: 'Failed to delete interview' }, { status: 500 });
  }
}

