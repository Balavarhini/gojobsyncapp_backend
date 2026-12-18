export type ProgressStep = 'Applied' | 'Viewed' | 'Shortlisted' | 'Interview';

export type EmailDetailRow = {
  label: string;
  value: string;
};

export type GoJobSyncEmailOptions = {
  subject: string;
  preheader?: string;
  pill: string;
  title: string;
  subtitle?: string;
  greetingName?: string | null;
  paragraphs: string[];
  otpCode?: string;
  otpValidityText?: string;
  jobDetails?: {
    company?: string;
    role?: string;
    location?: string;
    status?: string;
    extra?: EmailDetailRow[];
  };
  progressStep?: ProgressStep;
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryNote?: string;
  reasonText?: string;
  logoUrl?: string;
};

export function escapeEmailHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getAppUrl(): string {
  return (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://www.gojobsync.com').replace(/\/+$/, '');
}

export function getEmailLogoUrl(override?: string): string {
  if (override && /^https?:\/\//i.test(override)) return override;
  const envUrl = (process.env.EMAIL_LOGO_URL || '').trim();
  if (/^https?:\/\//i.test(envUrl) && !/192\.168\.|localhost|127\.0\.0\.1/i.test(envUrl)) {
    return envUrl;
  }
  return `${getAppUrl()}/gojobsync-logo-email.png`;
}

export function toFirstNameTitleCase(rawName?: string | null): string {
  const first = String(rawName || '').trim().split(/\s+/)[0] || '';
  if (!first) return 'there';
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

const PROGRESS_STEPS: ProgressStep[] = ['Applied', 'Viewed', 'Shortlisted', 'Interview'];

function renderProgressStepsHtml(activeStep?: ProgressStep): string {
  if (!activeStep) return '';
  const activeIdx = PROGRESS_STEPS.indexOf(activeStep);
  const cells = PROGRESS_STEPS.map((step, idx) => {
    const done = idx <= activeIdx;
    const circleBg = done ? '#98E8DE' : '#E2E8F0';
    const circleText = done ? '#1F3266' : '#64748B';
    const labelColor = done ? '#1F3266' : '#64748B';
    const labelWeight = done ? '700' : '500';
    return `<td align="center" width="25%" valign="top" style="padding:8px 4px;">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
        <tr>
          <td align="center" valign="middle" width="26" height="26" bgcolor="${circleBg}" style="width:26px;height:26px;border-radius:13px;background-color:${circleBg};color:${circleText};font-size:12px;font-weight:700;line-height:26px;text-align:center;">
            ${done ? '&#10003;' : String(idx + 1)}
          </td>
        </tr>
      </table>
      <div style="margin-top:6px;font-size:11px;font-weight:${labelWeight};color:${labelColor};font-family:Arial,Helvetica,sans-serif;">
        ${escapeEmailHtml(step)}
      </div>
    </td>`;
  }).join('');

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0 6px 0;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;">
    <tr>
      <td style="padding:10px 8px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>${cells}</tr>
        </table>
      </td>
    </tr>
  </table>`;
}

function renderJobDetailsHtml(details?: GoJobSyncEmailOptions['jobDetails']): string {
  if (!details) return '';
  const rows: EmailDetailRow[] = [];
  if (details.company) rows.push({ label: 'Company', value: details.company });
  if (details.role) rows.push({ label: 'Role', value: details.role });
  if (details.location) rows.push({ label: 'Location', value: details.location });
  if (details.status) rows.push({ label: 'Status', value: details.status });
  if (details.extra?.length) {
    for (const item of details.extra) {
      if (item.value) rows.push(item);
    }
  }
  if (!rows.length) return '';

  const rowsHtml = rows
    .map((r, i) => {
      const border = i < rows.length - 1 ? 'border-bottom:1px solid #D8EEEA;' : '';
      return `<tr>
        <td style="padding:10px 14px;${border}font-size:13px;font-weight:700;color:#1F3266;width:130px;font-family:Arial,Helvetica,sans-serif;">${escapeEmailHtml(r.label)}</td>
        <td style="padding:10px 14px;${border}font-size:14px;font-weight:600;color:#1F3266;font-family:Arial,Helvetica,sans-serif;">${escapeEmailHtml(r.value)}</td>
      </tr>`;
    })
    .join('');

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#F3FBFA" style="margin:20px 0;background-color:#F3FBFA;border:1px solid #D8EEEA;border-radius:12px;">
    <tr>
      <td style="padding:4px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          ${rowsHtml}
        </table>
      </td>
    </tr>
  </table>`;
}

function renderOtpBoxesHtml(otpCode?: string, validityText?: string): string {
  if (!otpCode) return '';
  const digits = String(otpCode).trim().split('');
  const boxes = digits
    .map(
      (d) => `<td align="center" valign="middle" width="42" height="50" bgcolor="#FFFFFF" style="width:42px;height:50px;background-color:#FFFFFF;border:2px solid #98E8DE;border-radius:10px;font-size:24px;font-weight:700;color:#1F3266;font-family:'Courier New',Courier,monospace;text-align:center;">
        ${escapeEmailHtml(d)}
      </td><td width="8" style="width:8px;">&nbsp;</td>`
    )
    .join('');

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0;">
    <tr>
      <td align="center" bgcolor="#F3FBFA" style="background-color:#F3FBFA;border:1px solid #D8EEEA;border-radius:14px;padding:22px 14px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
          <tr>${boxes}</tr>
        </table>
        ${
          validityText
            ? `<div style="margin-top:12px;font-size:13px;font-weight:700;color:#1D6C84;font-family:Arial,Helvetica,sans-serif;">${escapeEmailHtml(validityText)}</div>`
            : ''
        }
      </td>
    </tr>
  </table>`;
}

export function buildGoJobSyncEmail(opts: GoJobSyncEmailOptions): {
  subject: string;
  html: string;
  text: string;
} {
  const appUrl = getAppUrl();
  const logoUrl = getEmailLogoUrl(opts.logoUrl);
  const firstName = toFirstNameTitleCase(opts.greetingName);
  const preheader = opts.preheader || opts.subtitle || opts.paragraphs[0] || opts.title;

  const paragraphsHtml = opts.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#3B4459;font-family:Arial,Helvetica,sans-serif;">${escapeEmailHtml(p)}</p>`
    )
    .join('');

  const ctaHtml =
    opts.ctaLabel && opts.ctaUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:24px auto 14px auto;">
          <tr>
            <td align="center" bgcolor="#98E8DE" style="background-color:#98E8DE;border-radius:12px;">
              <!--[if mso]>
              <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${escapeEmailHtml(opts.ctaUrl)}" style="height:46px;v-text-anchor:middle;width:240px;" arcsize="26%" stroke="f" fillcolor="#98E8DE">
                <w:anchorlock/>
                <center style="color:#1F3266;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${escapeEmailHtml(opts.ctaLabel)}</center>
              </v:roundrect>
              <![endif]-->
              <!--[if !mso]><!-->
              <a href="${escapeEmailHtml(opts.ctaUrl)}" target="_blank" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:700;color:#1F3266;text-decoration:none;background-color:#98E8DE;border-radius:12px;font-family:Arial,Helvetica,sans-serif;">
                ${escapeEmailHtml(opts.ctaLabel)}
              </a>
              <!--<![endif]-->
            </td>
          </tr>
        </table>
        <p style="margin:0 0 18px 0;font-size:12px;line-height:1.5;text-align:center;word-break:break-all;color:#5B6475;font-family:Arial,Helvetica,sans-serif;">
          <a href="${escapeEmailHtml(opts.ctaUrl)}" target="_blank" style="color:#2BB3B8;text-decoration:underline;">${escapeEmailHtml(opts.ctaUrl)}</a>
        </p>`
      : '';

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${escapeEmailHtml(opts.subject)}</title>
  <style type="text/css">
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; }
      .email-pad { padding: 24px 18px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#F4F8F9;font-family:Arial,Helvetica,sans-serif;color:#3B4459;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeEmailHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#F4F8F9" style="background-color:#F4F8F9;padding:24px 12px;">
    <tr>
      <td align="center">
        <!--[if mso]>
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" align="center">
        <tr><td>
        <![endif]-->
        <table role="presentation" class="email-container" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">

          <!-- White Top Bar -->
          <tr>
            <td bgcolor="#FFFFFF" style="background-color:#FFFFFF;padding:18px 24px;border-bottom:1px solid #E2E8F0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td valign="middle">
                          <img src="${escapeEmailHtml(logoUrl)}" alt="GoJobSync" width="40" height="40" style="display:block;width:40px;height:40px;border:0;outline:none;text-decoration:none;border-radius:8px;" />
                        </td>
                        <td valign="middle" style="padding-left:10px;">
                          <div style="font-size:20px;font-weight:700;line-height:1.2;font-family:Arial,Helvetica,sans-serif;">
                            <span style="color:#1F3266;">GoJob</span><span style="color:#2BB3B8;">Sync</span>
                          </div>
                          <div style="font-size:11px;color:#5B6475;margin-top:2px;font-family:Arial,Helvetica,sans-serif;">
                            Your Career Journey Starts Here
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Navy Gradient Header -->
          <tr>
            <td align="center" bgcolor="#1F3266" class="email-pad" style="background-color:#1F3266;background:linear-gradient(135deg,#14254F 0%,#1F3266 50%,#1D6C84 100%);padding:30px 28px;text-align:center;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin-bottom:14px;">
                <tr>
                  <td bgcolor="#98E8DE" style="background-color:#98E8DE;border-radius:999px;padding:5px 14px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#1F3266;font-family:Arial,Helvetica,sans-serif;">
                    ${escapeEmailHtml(opts.pill)}
                  </td>
                </tr>
              </table>
              <h1 style="margin:0;font-size:24px;font-weight:700;line-height:1.25;color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;">
                ${escapeEmailHtml(opts.title)}
              </h1>
              ${
                opts.subtitle
                  ? `<p style="margin:8px 0 0 0;font-size:14px;font-weight:600;color:#98E8DE;font-family:Arial,Helvetica,sans-serif;">${escapeEmailHtml(opts.subtitle)}</p>`
                  : ''
              }
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td bgcolor="#FFFFFF" class="email-pad" style="background-color:#FFFFFF;padding:28px;">
              <p style="margin:0 0 14px 0;font-size:16px;font-weight:700;color:#1F3266;font-family:Arial,Helvetica,sans-serif;">
                Hi ${escapeEmailHtml(firstName)},
              </p>
              ${paragraphsHtml}
              ${renderOtpBoxesHtml(opts.otpCode, opts.otpValidityText)}
              ${renderJobDetailsHtml(opts.jobDetails)}
              ${renderProgressStepsHtml(opts.progressStep)}
              ${ctaHtml}
              ${
                opts.secondaryNote
                  ? `<p style="margin:14px 0 0 0;font-size:13px;line-height:1.6;color:#5B6475;font-family:Arial,Helvetica,sans-serif;">${escapeEmailHtml(opts.secondaryNote)}</p>`
                  : ''
              }
            </td>
          </tr>

          <!-- Navy Footer -->
          <tr>
            <td align="center" bgcolor="#1F3266" style="background-color:#1F3266;padding:24px 24px;text-align:center;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
                <tr>
                  <td valign="middle">
                    <img src="${escapeEmailHtml(logoUrl)}" alt="GoJobSync" width="24" height="24" style="display:block;width:24px;height:24px;border:0;border-radius:6px;" />
                  </td>
                  <td valign="middle" style="padding-left:8px;font-size:13px;font-weight:700;color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;">
                    GoJobSync &middot; Connecting talent with opportunity
                  </td>
                </tr>
              </table>
              <p style="margin:10px 0 8px 0;font-size:12px;color:#CBD5E1;font-family:Arial,Helvetica,sans-serif;">
                Deira, Riggat Al Buteen, Dubai, UAE
              </p>
              <p style="margin:0 0 10px 0;font-size:12px;color:#98E8DE;font-family:Arial,Helvetica,sans-serif;">
                <a href="${escapeEmailHtml(appUrl)}/careers/help" target="_blank" style="color:#98E8DE;text-decoration:none;">Help centre</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeEmailHtml(appUrl)}/careers/profile" target="_blank" style="color:#98E8DE;text-decoration:none;">Email settings</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeEmailHtml(appUrl)}/privacy-policy" target="_blank" style="color:#98E8DE;text-decoration:none;">Privacy</a>
              </p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#94A3B8;font-family:Arial,Helvetica,sans-serif;">
                ${escapeEmailHtml(opts.reasonText || 'You received this email because of your account activity on GoJobSync.')}
              </p>
            </td>
          </tr>

        </table>
        <!--[if mso]>
        </td></tr>
        </table>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textLines: string[] = [
    `GoJobSync - ${opts.title}`,
    opts.subtitle ? opts.subtitle : '',
    '',
    `Hi ${firstName},`,
    '',
    ...opts.paragraphs,
  ];
  if (opts.otpCode) {
    textLines.push('', `Verification code: ${opts.otpCode}`, opts.otpValidityText || 'Expires in 10 minutes.');
  }
  if (opts.jobDetails) {
    textLines.push('');
    if (opts.jobDetails.company) textLines.push(`Company: ${opts.jobDetails.company}`);
    if (opts.jobDetails.role) textLines.push(`Role: ${opts.jobDetails.role}`);
    if (opts.jobDetails.location) textLines.push(`Location: ${opts.jobDetails.location}`);
    if (opts.jobDetails.status) textLines.push(`Status: ${opts.jobDetails.status}`);
    for (const row of opts.jobDetails.extra || []) {
      if (row.value) textLines.push(`${row.label}: ${row.value}`);
    }
  }
  if (opts.ctaLabel && opts.ctaUrl) {
    textLines.push('', `${opts.ctaLabel}: ${opts.ctaUrl}`);
  }
  if (opts.secondaryNote) textLines.push('', opts.secondaryNote);
  textLines.push(
    '',
    'GoJobSync · Connecting talent with opportunity',
    'Deira, Riggat Al Buteen, Dubai, UAE',
    opts.reasonText || 'You received this email because of your account activity on GoJobSync.'
  );

  return {
    subject: opts.subject,
    html,
    text: textLines.filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n'),
  };
}

