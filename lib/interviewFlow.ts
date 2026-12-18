import { prisma } from '@/lib/db';
import { buildGoJobSyncEmail, getAppUrl } from '@/lib/email/layout';
import { sendEmail } from '@/lib/mail';

export type InterviewMode = 'video' | 'phone' | 'in_person';

export type InterviewInput = {
  scheduledAt: string;
  mode: InterviewMode;
  meetingLink: string | null;
  address: string | null;
  interviewerName: string;
  notes: string | null;
};

export function parseInterviewInput(body: any): InterviewInput | string {
  const parsedDate = typeof body?.scheduledAt === 'string' ? new Date(body.scheduledAt) : null;
  const mode = body?.mode as InterviewMode;
  const interviewerName = typeof body?.interviewerName === 'string' ? body.interviewerName.trim() : '';
  const meetingLink = typeof body?.meetingLink === 'string' ? body.meetingLink.trim() : '';
  const address = typeof body?.address === 'string' ? body.address.trim() : '';
  const notes = typeof body?.notes === 'string' ? body.notes.trim() : '';

  if (!parsedDate || Number.isNaN(parsedDate.getTime())) return 'A valid interview date and time is required.';
  if (parsedDate.getTime() <= Date.now()) return 'Interview date and time must be in the future.';
  if (!['video', 'phone', 'in_person'].includes(mode)) return 'Choose a valid interview mode.';
  if (!interviewerName) return 'Interviewer name is required.';
  if (mode === 'video' && !meetingLink) return 'A meeting link is required for video interviews.';
  if (mode === 'in_person' && !address) return 'An address is required for in-person interviews.';

  return {
    scheduledAt: parsedDate.toISOString(),
    mode,
    meetingLink: mode === 'video' ? meetingLink : null,
    address: mode === 'in_person' ? address : null,
    interviewerName,
    notes: notes || null,
  };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char] || char);
}

export async function notifyInterviewChange(
  interviewId: string,
  action: 'scheduled' | 'rescheduled' | 'cancelled'
) {
  const interview = await prisma.interview.findUnique({
    where: { id: interviewId },
    include: {
      candidateApplication: {
        include: {
          candidateAccount: { select: { id: true, name: true, email: true } },
          requirement: { include: { client: { select: { companyName: true } } } },
        },
      },
    },
  });
  const application = interview?.candidateApplication;
  const candidate = application?.candidateAccount;
  const requirement = application?.requirement;
  if (!interview || !candidate || !requirement) {
    throw new Error('Cannot notify candidate: interview application details are missing.');
  }

  const company = requirement.client.companyName || 'the employer';
  const utcDateTime = `${new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(interview.scheduledAt))} UTC`;
  const actionText = action === 'scheduled'
    ? 'Interview scheduled'
    : action === 'rescheduled'
      ? 'Interview rescheduled'
      : 'Interview cancelled';
  const message = action === 'cancelled'
    ? `Your interview for "${requirement.title}" at ${company} has been cancelled.`
    : `${actionText} – ${requirement.title} at ${company} on ${utcDateTime}.`;

  await prisma.candidateMessage.create({
    data: {
      candidateAccountId: candidate.id,
      sender: 'system',
      type: 'interview',
      link: `/interviews/${interview.id}`,
      message,
    },
  });

  const dt = new Date(interview.scheduledAt);
  const dateStr = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'long' }).format(dt);
  const timeStr = `${new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', timeStyle: 'short' }).format(dt)} UTC`;
  const appUrl = getAppUrl();

  const emailPayload = buildGoJobSyncEmail({
    subject: `${actionText}: ${requirement.title} | GoJobSync`,
    pill: action === 'cancelled' ? 'INTERVIEW CANCELLED' : 'INTERVIEW UPDATE',
    title: actionText,
    subtitle: `${requirement.title} · ${company}`,
    greetingName: candidate.name,
    paragraphs: [
      message,
      'Times are shown in UTC in this email. Open the GoJobSync app to view your interview details in local time.',
    ],
    jobDetails:
      action === 'cancelled'
        ? { company, role: requirement.title, status: 'Cancelled' }
        : {
            company,
            role: requirement.title,
            status: action === 'rescheduled' ? 'Rescheduled' : 'Scheduled',
            extra: [
              { label: 'Date', value: dateStr },
              { label: 'Time', value: timeStr },
              { label: 'Mode', value: String(interview.mode || interview.type || 'Online') },
              ...(interview.meetingLink ? [{ label: 'Meeting link', value: String(interview.meetingLink) }] : []),
              ...(interview.address ? [{ label: 'Address', value: String(interview.address) }] : []),
              ...(interview.notes ? [{ label: 'Notes', value: String(interview.notes) }] : []),
            ],
          },
    progressStep: action === 'cancelled' ? undefined : 'Interview',
    ctaLabel: 'View interview details',
    ctaUrl: `${appUrl}/careers/my-applications`,
    reasonText: 'You received this email because an interview status changed on GoJobSync.',
  });

  const emailResult = await sendEmail({
    to: candidate.email,
    subject: emailPayload.subject,
    html: emailPayload.html,
    text: emailPayload.text,
  });
  if (!emailResult.success) {
    console.error(`[InterviewNotification] Email not delivered (${emailResult.code || emailResult.provider}).`);
  }

  const devices = await prisma.deviceToken.findMany({
    where: { candidateAccountId: candidate.id },
    select: { token: true },
  });
  if (devices.length === 0) return;

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        ...(process.env.EXPO_ACCESS_TOKEN ? { authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
      },
      body: JSON.stringify(devices.map(({ token }) => ({
        to: token,
        title: actionText,
        body: message,
        data: { type: 'interview', interviewId: interview.id, url: `/interviews/${interview.id}` },
        sound: 'default',
      }))),
    });
    if (!response.ok) {
      console.error(`[InterviewNotification] Expo push request failed with HTTP ${response.status}.`);
    }
  } catch (error) {
    console.error('[InterviewNotification] Expo push request failed.', error);
  }
}
