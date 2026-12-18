import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/mail";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get("filter") || "upcoming";

    // Auto-complete any meetings that have passed their end time (assumes 60 mins duration)
    const now = new Date();
    const pastMeetings = await prisma.meeting.findMany({
      where: { status: "scheduled", date: { lt: now.toISOString() } }
    });

    for (const m of pastMeetings) {
      const endTime = new Date(new Date(m.date).getTime() + 60 * 60000);
      if (endTime < now) {
        await prisma.meeting.update({
          where: { id: m.id },
          data: { status: "completed" }
        });
      }
    }

    // Build the query conditionally
    let whereClause = {};
    if (filter === "upcoming") {
      // Show meetings from the beginning of today onwards
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      whereClause = {
        date: { gte: today.toISOString() },
        status: "scheduled"
      };
    } else if (filter === "completed") {
      whereClause = { status: "completed" };
    }

    const meetings = await prisma.meeting.findMany({
      where: whereClause,
      orderBy: { date: "asc" },
    });

    return NextResponse.json(meetings);
  } catch (error) {
    console.error("Error fetching meetings:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { 
      title, 
      description, 
      meetingDate, 
      time, 
      duration = 60, 
      meetingLink,
      clientId,
      organizerName,
      organizerEmail,
      participantUserIds = [],
      participantNames = [],
      participantEmails = [],
      notifyAttendees = true
    } = body;

    if (!title || !meetingDate) {
      return new NextResponse("Missing required fields (title, meetingDate)", { status: 400 });
    }

    // Build participants display string
    let participantStr = '';
    if (Array.isArray(participantNames) && participantNames.length > 0) {
      participantStr = participantNames.join(', ');
    } else if (Array.isArray(participantEmails) && participantEmails.length > 0) {
      participantStr = participantEmails.join(', ');
    }

    // Combine notes with meeting link if provided
    let combinedNotes = description || '';
    if (meetingLink && !combinedNotes.includes(meetingLink)) {
      combinedNotes = combinedNotes 
        ? `${combinedNotes}\n\nMeeting Link: ${meetingLink}`
        : `Meeting Link: ${meetingLink}`;
    }

    const meeting = await prisma.meeting.create({
      data: {
        title,
        notes: combinedNotes || null,
        date: new Date(meetingDate).toISOString(),
        time: time || null,
        participants: participantStr || null,
        status: "scheduled",
      }
    });

    // Handle in-app notifications and email dispatch if notifyAttendees is enabled
    if (notifyAttendees) {
      const formattedDate = new Date(meetingDate).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      // 1. In-App Notifications for tagged CRM User IDs
      if (Array.isArray(participantUserIds) && participantUserIds.length > 0) {
        const notifPromises = participantUserIds.map((userId: string) => {
          if (!userId) return Promise.resolve();
          return prisma.notification.create({
            data: {
              userId,
              title: `🗓️ New Meeting: ${title}`,
              message: `You have been tagged in a meeting "${title}" scheduled on ${formattedDate}${time ? ` at ${time}` : ''} (${duration} mins). Organized by ${organizerName || 'Team'}.`,
              type: 'info',
              link: '/crm/common/calendar'
            }
          }).catch(err => console.error('Failed to create in-app notification for user:', userId, err));
        });
        await Promise.allSettled(notifPromises);
      }

      // 2. Email Notifications to all recipient emails
      // Collect valid emails
      const emailList: string[] = [];
      if (Array.isArray(participantEmails)) {
        participantEmails.forEach((em: string) => {
          if (em && em.includes('@') && !emailList.includes(em.trim())) {
            emailList.push(em.trim());
          }
        });
      }

      if (emailList.length > 0) {
        const emailHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
              .card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
              .header { background: linear-gradient(135deg, #4f46e5, #6366f1); padding: 32px 28px; color: #ffffff; }
              .header h1 { margin: 0; font-size: 22px; font-weight: 800; }
              .header p { margin: 6px 0 0; font-size: 14px; opacity: 0.9; }
              .content { padding: 28px; }
              .meta-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin: 20px 0; }
              .meta-row { display: flex; padding: 6px 0; font-size: 14px; }
              .meta-label { font-weight: 700; width: 130px; color: #64748b; }
              .meta-value { font-weight: 600; color: #0f172a; flex: 1; }
              .btn { display: inline-block; background: #4f46e5; color: #ffffff !important; padding: 12px 24px; border-radius: 10px; font-weight: 700; font-size: 14px; text-decoration: none; margin: 16px 0 8px; }
              .footer { padding: 20px 28px; background: #f1f5f9; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; }
            </style>
          </head>
          <body>
            <div class="card">
              <div class="header">
                <h1>🗓️ Meeting Scheduled: ${title}</h1>
                <p>You have been tagged in a meeting on GoJobSync CRM Universal Calendar.</p>
              </div>
              <div class="content">
                <p style="font-size: 15px; line-height: 1.5; margin-top: 0;">
                  Hello,<br><br>
                  <strong>${organizerName || 'A team member'}</strong> has scheduled an upcoming meeting with you. Please review the schedule and details below:
                </p>
                <div class="meta-box">
                  <div class="meta-row"><span class="meta-label">Title / Agenda:</span><span class="meta-value">${title}</span></div>
                  <div class="meta-row"><span class="meta-label">Date:</span><span class="meta-value">${formattedDate}</span></div>
                  ${time ? `<div class="meta-row"><span class="meta-label">Time:</span><span class="meta-value">${time}</span></div>` : ''}
                  <div class="meta-row"><span class="meta-label">Duration:</span><span class="meta-value">${duration} Minutes</span></div>
                  ${organizerName ? `<div class="meta-row"><span class="meta-label">Organizer:</span><span class="meta-value">${organizerName} ${organizerEmail ? `(${organizerEmail})` : ''}</span></div>` : ''}
                  ${participantStr ? `<div class="meta-row"><span class="meta-label">Participants:</span><span class="meta-value">${participantStr}</span></div>` : ''}
                  ${meetingLink ? `<div class="meta-row"><span class="meta-label">Meeting Link:</span><span class="meta-value"><a href="${meetingLink}" target="_blank" style="color: #4f46e5; font-weight: bold;">${meetingLink}</a></span></div>` : ''}
                </div>
                ${description ? `
                  <div style="margin-top: 18px;">
                    <h4 style="margin: 0 0 6px; font-size: 14px; font-weight: 700; color: #334155;">Meeting Notes & Agenda:</h4>
                    <div style="background: #f8fafc; border-left: 3px solid #6366f1; padding: 12px 14px; font-size: 13px; line-height: 1.6; color: #475569; white-space: pre-wrap;">${description}</div>
                  </div>
                ` : ''}
                ${meetingLink ? `
                  <div style="text-align: center; margin-top: 24px;">
                    <a href="${meetingLink}" class="btn" target="_blank">Join Meeting Online &rarr;</a>
                  </div>
                ` : ''}
              </div>
              <div class="footer">
                This meeting invitation was generated automatically by GoJobSync CRM.
              </div>
            </div>
          </body>
          </html>
        `;

        const emailPromises = emailList.map((toEmail: string) => 
          sendEmail({
            to: toEmail,
            subject: `📅 Meeting Invitation: ${title} - ${formattedDate}${time ? ` at ${time}` : ''}`,
            html: emailHtml,
            replyTo: organizerEmail || undefined
          }).catch(err => console.error('Failed to send email to:', toEmail, err))
        );

        await Promise.allSettled(emailPromises);
      }
    }

    return NextResponse.json({ success: true, meeting });
  } catch (error) {
    console.error("Error creating meeting:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
