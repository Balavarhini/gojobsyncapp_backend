import { buildGoJobSyncEmail, getAppUrl } from './email/layout';
import { sendEmail } from './mail';

export function buildApplicationSuccessEmailHtml({
  candidateName,
  jobTitle,
  companyName,
  location,
  dashboardUrl,
}: {
  candidateName: string;
  jobTitle: string;
  companyName?: string;
  location?: string;
  dashboardUrl?: string;
  logoSrc?: string;
}): { subject: string; html: string; text: string } {
  const appUrl = getAppUrl();
  const cleanCompany = (companyName || '').trim();
  const role = jobTitle || 'Job Opening';
  const subject = `Application Successful: ${role}${cleanCompany ? ` at ${cleanCompany}` : ''} | GoJobSync`;

  return buildGoJobSyncEmail({
    subject,
    pill: 'APPLICATION SENT',
    title: 'Application sent',
    subtitle: `${role}${cleanCompany ? ` · ${cleanCompany}` : ''}`,
    greetingName: candidateName,
    paragraphs: [
      `Thank you for applying! Your application for ${role}${cleanCompany ? ` at ${cleanCompany}` : ''} has been successfully submitted.`,
      cleanCompany
        ? `The HR team at ${cleanCompany} will review your application and get back to you shortly with the next steps.`
        : 'Our HR team will review your application and get back to you shortly with the next steps.',
    ],
    jobDetails: {
      company: cleanCompany || 'GoJobSync Partner',
      role,
      location: location || undefined,
      status: 'Applied',
    },
    progressStep: 'Applied',
    ctaLabel: 'View application',
    ctaUrl: dashboardUrl || `${appUrl}/careers/my-applications`,
    reasonText: 'You received this email because you submitted a job application on GoJobSync.',
  });
}

export function buildApplicationViewedEmailHtml({
  candidateName,
  jobTitle,
  companyName,
  location,
}: {
  candidateName: string;
  jobTitle: string;
  companyName: string;
  location?: string;
}): { subject: string; html: string; text: string } {
  const appUrl = getAppUrl();
  const company = companyName || 'The hiring team';
  return buildGoJobSyncEmail({
    subject: `${company} viewed your application for ${jobTitle} | GoJobSync`,
    pill: 'APPLICATION VIEWED',
    title: `${company} viewed your application`,
    subtitle: `${jobTitle} · ${company}`,
    greetingName: candidateName,
    paragraphs: [
      `The recruitment team at ${company} has viewed your application for ${jobTitle}.`,
      'We will notify you right away as soon as there is an update on your shortlist or interview stage.',
    ],
    jobDetails: {
      company,
      role: jobTitle,
      location,
      status: 'Viewed',
    },
    progressStep: 'Viewed',
    ctaLabel: 'View application',
    ctaUrl: `${appUrl}/careers/my-applications`,
    reasonText: 'You received this email because an employer viewed your application on GoJobSync.',
  });
}

export function buildNewApplicantEmailHtml({
  employerName,
  candidateName,
  candidateHeadline,
  jobTitle,
  reviewUrl,
}: {
  employerName?: string;
  candidateName: string;
  candidateHeadline?: string;
  jobTitle: string;
  reviewUrl?: string;
}): { subject: string; html: string; text: string } {
  const appUrl = getAppUrl();
  return buildGoJobSyncEmail({
    subject: `New applicant for ${jobTitle} – ${candidateName} | GoJobSync`,
    pill: 'NEW APPLICANT',
    title: `New applicant for ${jobTitle}`,
    subtitle: `${candidateName}${candidateHeadline ? ` · ${candidateHeadline}` : ''}`,
    greetingName: employerName || 'Hiring Team',
    paragraphs: [
      `${candidateName}${candidateHeadline ? ` (${candidateHeadline})` : ''} has just applied for your ${jobTitle} opening on GoJobSync.`,
    ],
    jobDetails: {
      role: jobTitle,
      status: 'New Application',
      extra: [
        { label: 'Candidate', value: candidateName },
        ...(candidateHeadline ? [{ label: 'Headline', value: candidateHeadline }] : []),
      ],
    },
    ctaLabel: 'Review applicant',
    ctaUrl: reviewUrl || `${appUrl}/employer/applications`,
    reasonText: 'You received this email because a candidate applied to your job posting on GoJobSync.',
  });
}

export function buildShortlistEmailHtml({
  candidateName,
  jobTitle,
  companyName,
}: {
  candidateName: string;
  jobTitle: string;
  companyName: string;
}): { subject: string; html: string; text: string } {
  const appUrl = getAppUrl();
  return buildGoJobSyncEmail({
    subject: `Great News! Your Application for ${jobTitle} at ${companyName} has been Shortlisted | GoJobSync`,
    pill: 'SHORTLISTED',
    title: "You've been shortlisted!",
    subtitle: `${jobTitle} · ${companyName}`,
    greetingName: candidateName,
    paragraphs: [
      `Wonderful news! The hiring team at ${companyName} has reviewed your application for ${jobTitle} and shortlisted your profile for the next stage.`,
      'The recruitment team will reach out shortly via phone or email to coordinate your interview schedule.',
    ],
    jobDetails: {
      company: companyName,
      role: jobTitle,
      status: 'Shortlisted',
    },
    progressStep: 'Shortlisted',
    ctaLabel: 'View application',
    ctaUrl: `${appUrl}/careers/my-applications`,
    reasonText: 'You received this email because your GoJobSync application was shortlisted.',
  });
}

export function buildSelectionEmailHtml({
  candidateName,
  jobTitle,
  companyName,
}: {
  candidateName: string;
  jobTitle: string;
  companyName: string;
}): { subject: string; html: string; text: string } {
  const appUrl = getAppUrl();
  return buildGoJobSyncEmail({
    subject: `Congratulations! You've Been Selected for ${jobTitle} at ${companyName} | GoJobSync`,
    pill: 'SELECTED',
    title: "Congratulations! You've been selected",
    subtitle: `${jobTitle} · ${companyName}`,
    greetingName: candidateName,
    paragraphs: [
      `We are thrilled to share that you have been selected for the ${jobTitle} position at ${companyName}.`,
      'The HR team will reach out shortly with your formal offer letter and onboarding steps.',
    ],
    jobDetails: {
      company: companyName,
      role: jobTitle,
      status: 'Selected',
    },
    progressStep: 'Interview',
    ctaLabel: 'View application',
    ctaUrl: `${appUrl}/careers/my-applications`,
    reasonText: 'You received this email because your GoJobSync application moved to Selected.',
  });
}

export function buildRejectionEmailHtml({
  candidateName,
  jobTitle,
  companyName,
}: {
  candidateName: string;
  jobTitle: string;
  companyName: string;
}): { subject: string; html: string; text: string } {
  const appUrl = getAppUrl();
  return buildGoJobSyncEmail({
    subject: `Application Update: ${jobTitle} at ${companyName} | GoJobSync`,
    pill: 'APPLICATION UPDATE',
    title: 'Application status update',
    subtitle: `${jobTitle} · ${companyName}`,
    greetingName: candidateName,
    paragraphs: [
      `Thank you for taking the time to apply for ${jobTitle} at ${companyName}.`,
      'After careful consideration, the hiring team has decided to proceed with other candidates whose experience more closely aligns with the current role requirements.',
      'We encourage you to keep exploring new openings on GoJobSync that match your skills.',
    ],
    jobDetails: {
      company: companyName,
      role: jobTitle,
      status: 'Not Selected',
    },
    progressStep: 'Viewed',
    ctaLabel: 'Browse more jobs',
    ctaUrl: `${appUrl}/careers/jobs`,
    reasonText: 'You received this email regarding your application status on GoJobSync.',
  });
}

export async function sendApplicationStatusEmail({
  status,
  candidateEmail,
  candidateName,
  jobTitle,
  companyName,
  replyTo,
}: {
  status: string;
  candidateEmail: string;
  candidateName: string;
  jobTitle: string;
  companyName: string;
  replyTo?: string;
}) {
  if (!candidateEmail || !candidateEmail.includes('@')) {
    console.warn(`[StatusEmail] Skipping invalid email: ${candidateEmail}`);
    return { success: false, reason: 'Invalid recipient email' };
  }

  let emailPayload: { subject: string; html: string; text: string } | null = null;

  if (status === 'shortlisted' || status === 'interviewing') {
    emailPayload = buildShortlistEmailHtml({ candidateName, jobTitle, companyName });
  } else if (status === 'selected') {
    emailPayload = buildSelectionEmailHtml({ candidateName, jobTitle, companyName });
  } else if (status === 'rejected') {
    emailPayload = buildRejectionEmailHtml({ candidateName, jobTitle, companyName });
  } else if (status === 'viewed' || status === 'under_review') {
    emailPayload = buildApplicationViewedEmailHtml({ candidateName, jobTitle, companyName });
  }

  if (!emailPayload) {
    return { success: false, reason: 'No email required for status: ' + status };
  }

  try {
    const result = await sendEmail({
      to: candidateEmail,
      subject: emailPayload.subject,
      html: emailPayload.html,
      text: emailPayload.text,
      replyTo,
    });
    console.log(`[StatusEmail] Sent ${status} notification to ${candidateEmail}:`, result);
    return result;
  } catch (err) {
    console.error(`[StatusEmail] Failed to send ${status} notification to ${candidateEmail}:`, err);
    return { success: false, error: err };
  }
}
