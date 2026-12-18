import { transporter } from '@/lib/mail';
import { formatShiftRange, parseAutoTargetHours } from './shiftConfig';

export interface EmployeeWelcomeEmailProps {
  name: string;
  email: string;
  password?: string;
  role: string;
  designation?: string | null;
  department?: string | null;
  team?: string | null;
  shiftStartTime?: string | null;
  shiftEndTime?: string | null;
  gracePeriodMinutes?: number | null;
  autoLogoutEnabled?: boolean | null;
  autoLogoutMinutes?: number | null;
}

const ROLE_NAME_MAP: Record<string, string> = {
  super_admin: 'Super Admin',
  admin: 'Administrator',
  super_admin_erp: 'Super Admin ERP',
  admin_erp: 'Admin ERP',
  hr: 'Human Resources',
  hr_operation: 'HR & Operations',
  operation: 'Operations',
  recruitment: 'Recruitment',
  recruiter: 'Recruiter',
  interviewer: 'Interviewer',
  sales: 'Business & Sales',
  tech: 'Technology',
  marketing: 'Marketing',
  campus: 'Campus Drive',
  support: 'Support Operations',
  application_support: 'Application Support',
  founder: 'Founder / CEO',
  developer: 'Developer',
  tester: 'Testing / QA',
  placement_coordinator: 'Placement Coordinator',
  dms: 'DMS Coordinator',
  coordinator: 'Coordinator',
};

function formatTime12h(timeStr?: string | null): string {
  if (!timeStr) return '09:30 AM';
  const parts = timeStr.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return timeStr;
  const [hRaw, mRaw] = parts;
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const displayH = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${String(displayH).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${period}`;
}

function calculateCutoffTime12h(startStr?: string | null, graceMins?: number | null): string {
  const [hRaw, mRaw] = (startStr || '09:30').split(':').map(Number);
  if (isNaN(hRaw) || isNaN(mRaw)) return '09:45 AM';
  const totalMinutes = hRaw * 60 + mRaw + (graceMins ?? 15);
  const endH = Math.floor(totalMinutes / 60) % 24;
  const endM = totalMinutes % 60;
  const period = endH >= 12 ? 'PM' : 'AM';
  const displayH = endH % 12 === 0 ? 12 : endH % 12;
  return `${String(displayH).padStart(2, '0')}:${String(endM).padStart(2, '0')} ${period}`;
}

export async function sendEmployeeWelcomeEmail(props: EmployeeWelcomeEmailProps) {
  const {
    name,
    email,
    password,
    role,
    designation,
    department,
    team,
    shiftStartTime,
    shiftEndTime,
    gracePeriodMinutes,
    autoLogoutEnabled,
    autoLogoutMinutes,
  } = props;

  const roleLabel = ROLE_NAME_MAP[role] || role;
  const finalDesignation = designation?.trim() || roleLabel;
  const finalDepartment = department?.trim() || roleLabel;
  const finalTeam = team?.trim() || 'General Operations';

  const isAutoShift = !shiftStartTime || shiftStartTime.trim() === 'auto';
  const shiftSummaryLabel = formatShiftRange(shiftStartTime || '09:30', shiftEndTime || '18:30');
  const startTime12 = isAutoShift
    ? `Auto-Detect (${parseAutoTargetHours(shiftEndTime)}h Target)`
    : formatTime12h(shiftStartTime || '09:30');
  const endTime12 = isAutoShift ? 'Official Shift End' : formatTime12h(shiftEndTime || '18:30');
  const graceMins = gracePeriodMinutes ?? 15;
  const cutoffTime12 = isAutoShift
    ? `+${graceMins}m from detected shift start`
    : calculateCutoffTime12h(shiftStartTime || '09:30', graceMins);
  const idleMins = autoLogoutMinutes ?? 2;
  const idleStatus = autoLogoutEnabled !== false ? `${idleMins} mins of inactivity` : 'Disabled';

  const portalUrl = process.env.NEXTAUTH_URL ? `${process.env.NEXTAUTH_URL}/login` : 'https://gojobsync.com/login';

  const emailHtml = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <title>Welcome to GoJobSync</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9; padding: 32px 12px;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 620px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.04); border: 1px solid #e2e8f0;">
              
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #03045E 0%, #0077B6 60%, #0096C7 100%); padding: 36px 32px; text-align: center;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                    <tr>
                      <td align="center">
                        <div style="display: inline-block; padding: 6px 16px; border-radius: 9999px; background-color: rgba(255, 255, 255, 0.15); border: 1px solid rgba(255, 255, 255, 0.25); color: #e0f2fe; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 12px;">
                          GoJobSync Employee Onboarding
                        </div>
                        <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">
                          Welcome to the Team! 🎉
                        </h1>
                        <p style="color: #e0f2fe; margin: 8px 0 0 0; font-size: 14px; font-weight: 500;">
                          Your official employee portal access is ready
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Greeting & Intro -->
              <tr>
                <td style="padding: 32px 32px 20px 32px;">
                  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0;">
                    Hello ${name},
                  </h2>
                  <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0;">
                    Congratulations! Your employee account has been created on the <strong>GoJobSync Internal Portal</strong>. Below are your official login credentials, role details, and assigned shift timings.
                  </p>
                </td>
              </tr>

              <!-- Card 1: Login Credentials -->
              <tr>
                <td style="padding: 0 32px 20px 32px;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%); border: 1px solid #cbd5e1; border-radius: 14px; padding: 20px;">
                    <tr>
                      <td>
                        <div style="font-size: 12px; font-weight: 800; color: #03045E; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 14px; display: flex; align-items: center;">
                          🔐 OFFICIAL LOGIN CREDENTIALS
                        </div>
                        
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size: 13px;">
                          <tr>
                            <td style="padding: 6px 0; color: #64748b; width: 130px; font-weight: 600;">Portal URL:</td>
                            <td style="padding: 6px 0; color: #0077B6; font-weight: 700;">
                              <a href="${portalUrl}" target="_blank" style="color: #0077B6; text-decoration: underline;">${portalUrl}</a>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Login ID (Email):</td>
                            <td style="padding: 6px 0; color: #0f172a; font-weight: 700; font-family: monospace; font-size: 14px;">
                              ${email}
                            </td>
                          </tr>
                          ${password ? `
                          <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Password:</td>
                            <td style="padding: 6px 0;">
                              <span style="display: inline-block; background-color: #ffffff; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 6px; font-family: monospace; font-size: 14px; font-weight: 800; color: #03045E; letter-spacing: 1px;">
                                ${password}
                              </span>
                            </td>
                          </tr>
                          ` : ''}
                        </table>

                        <div style="margin-top: 16px; text-align: center;">
                          <a href="${portalUrl}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #0077B6 0%, #03045E 100%); color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 800; padding: 12px 28px; border-radius: 10px; box-shadow: 0 4px 12px rgba(0, 119, 182, 0.35);">
                            👉 Log In to GoJobSync Portal
                          </a>
                        </div>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Card 2: Role & Designation Details -->
              <tr>
                <td style="padding: 0 32px 20px 32px;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px;">
                    <tr>
                      <td>
                        <div style="font-size: 12px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">
                          💼 ROLE &amp; DESIGNATION
                        </div>

                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size: 13px;">
                          <tr>
                            <td style="padding: 5px 0; color: #64748b; width: 140px; font-weight: 600;">Designation:</td>
                            <td style="padding: 5px 0; color: #0f172a; font-weight: 800; font-size: 14px;">
                              <span style="background-color: #eff6ff; color: #1d4ed8; padding: 3px 8px; border-radius: 6px; border: 1px solid #bfdbfe;">
                                ${finalDesignation}
                              </span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 5px 0; color: #64748b; font-weight: 600;">Department:</td>
                            <td style="padding: 5px 0; color: #334155; font-weight: 700;">
                              ${finalDepartment}
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 5px 0; color: #64748b; font-weight: 600;">Assigned Team:</td>
                            <td style="padding: 5px 0; color: #334155; font-weight: 600;">
                              ${finalTeam}
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Card 3: Shift & Work Timings -->
              <tr>
                <td style="padding: 0 32px 24px 32px;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 14px; padding: 18px;">
                    <tr>
                      <td>
                        <div style="font-size: 12px; font-weight: 800; color: #166534; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">
                          ⏰ WORK SHIFT &amp; ATTENDANCE TIMINGS (IST)
                        </div>

                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size: 13px;">
                          <tr>
                            <td style="padding: 6px 0; color: #166534; width: 150px; font-weight: 600;">Shift Hours:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-weight: 800;">
                              ${shiftSummaryLabel}
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 6px 0; color: #166534; font-weight: 600;">Allowed Login Cutoff:</td>
                            <td style="padding: 6px 0; color: #15803d; font-weight: 800;">
                              ${isAutoShift ? cutoffTime12 : `Up to ${cutoffTime12}`} <span style="font-size: 11px; font-weight: 600; color: #166534;">(+${graceMins}m grace period)</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 6px 0; color: #166534; font-weight: 600;">Shift Auto-Logout:</td>
                            <td style="padding: 6px 0; color: #dc2626; font-weight: 700;">
                              ${isAutoShift ? 'At Official Shift End' : `At ${endTime12}`} <span style="font-size: 11px; font-weight: 500; color: #64748b;">(Shift Conclusion)</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 6px 0; color: #166534; font-weight: 600;">Inactivity Auto-Logout:</td>
                            <td style="padding: 6px 0; color: #334155; font-weight: 600;">
                              ${idleStatus}
                            </td>
                          </tr>
                        </table>

                        <div style="margin-top: 12px; padding: 10px 12px; background-color: #ffffff; border-radius: 8px; border: 1px solid #dcfce7; font-size: 11.5px; color: #166534; line-height: 1.5;">
                          📌 <strong>Attendance Policy:</strong> Daily punch-in is required before <strong>${cutoffTime12}</strong>. Any login after this cutoff will be automatically recorded as <strong>Late</strong> and forwarded to HR / Super Admin for review.
                        </div>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Instructions & Security Notice -->
              <tr>
                <td style="padding: 0 32px 28px 32px;">
                  <div style="background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 12px; padding: 14px 16px; font-size: 12px; color: #92400e; line-height: 1.6;">
                    <strong>🔒 Security Reminder:</strong> Please change your password upon your first successful login. Do not share your login credentials with anyone.
                  </div>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px 32px; text-align: center;">
                  <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: #03045E;">
                    GoJobSync Technologies
                  </p>
                  <p style="margin: 0 0 10px 0; font-size: 11px; color: #64748b;">
                    Connecting Talent, Building Futures • <a href="https://gojobsync.com" style="color: #0077B6; text-decoration: none;">www.gojobsync.com</a>
                  </p>
                  <p style="margin: 0; font-size: 10.5px; color: #94a3b8;">
                    Need help? Reach out to your HR administrator or email <a href="mailto:hr@gojobsync.com" style="color: #0077B6;">hr@gojobsync.com</a>.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  try {
    const result = await transporter.sendMail({
      from: `GoJobSync Team <hr@gojobsync.com>`,
      to: email,
      subject: `🎉 Welcome to GoJobSync - Your Employee Account Credentials & Shift Details`,
      html: emailHtml,
    });
    console.log(`[EmployeeWelcomeEmail] Sent successfully to ${email}, messageId: ${result.messageId}`);
    return { success: true, messageId: result.messageId };
  } catch (err: any) {
    console.error(`[EmployeeWelcomeEmail] Failed to send email to ${email}:`, err);
    return { success: false, error: err?.message || String(err) };
  }
}

