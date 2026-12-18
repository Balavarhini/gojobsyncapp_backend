const { PrismaClient } = require('@prisma/client');
const nodemailer = require('nodemailer');

const prisma = new PrismaClient();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'email-smtp.ap-south-1.amazonaws.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

async function run() {
  try {
    const jobs = await prisma.employerJob.findMany({
      where: { title: { contains: 'Procurement Officer' } },
      orderBy: { createdAt: 'desc' },
      take: 1,
      include: { employer: true }
    });

    if (jobs.length === 0) {
      console.log('No jobs found.');
      return;
    }

    const job = jobs[0];
    console.log(`Found latest job: ${job.title} at ${job.employer.companyName}`);

    const candidates = await prisma.candidateAccount.findMany({
      select: { email: true, name: true, phone: true },
    });

    if (candidates.length === 0) {
      console.log('No candidates found.');
      return;
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://gojobsync.com';
    const jobUrl = `${baseUrl}/careers`;
    const companyName = job.employer.companyName || 'A Company';
    let skillsList = job.skills;
    
    try {
      const parsedSkills = JSON.parse(job.skills);
      skillsList = Array.isArray(parsedSkills) ? parsedSkills.join(', ') : (job.skills || 'Not specified');
    } catch (e) {}

    let displayLocation = job.location;
    try {
      if (job.location && job.location.trim().startsWith('{')) {
        const parsed = JSON.parse(job.location);
        displayLocation = [parsed.city, parsed.state, parsed.country].filter(Boolean).join(', ');
      }
    } catch (e) {}

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f0f4f8; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 32px auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #03045E, #0077B6); padding: 32px 40px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: #90E0EF; margin: 6px 0 0; font-size: 13px; }
    .body { padding: 32px 40px; }
    .badge { display: inline-block; background: #e0f2fe; color: #0369a1; font-size: 12px; font-weight: 700; padding: 4px 12px; border-radius: 999px; margin-bottom: 16px; }
    .job-title { font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 4px; }
    .company { font-size: 15px; color: #0077B6; font-weight: 600; margin-bottom: 20px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; }
    .info-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; }
    .info-label { font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
    .info-value { font-size: 14px; font-weight: 600; color: #1e293b; }
    .cta { display: block; background: linear-gradient(135deg, #0ea5e9, #0077B6); color: white; text-decoration: none; text-align: center; padding: 16px 32px; border-radius: 12px; font-weight: 800; font-size: 16px; margin: 24px 0 0; }
    .footer { background: #f8fafc; padding: 20px 40px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚀 Correction: New Job Alert</h1>
      <p>A new opportunity on The GoJobSync careers portal</p>
    </div>
    <div class="body">
      <div class="badge">New Opening</div>
      <div class="job-title">${job.title}</div>
      <div class="company">📍 ${companyName}</div>
      <div class="info-grid">
        <div class="info-box"><div class="info-label">Field</div><div class="info-value">${job.field || 'General'}</div></div>
        <div class="info-box"><div class="info-label">Job Type</div><div class="info-value">${job.jobType || 'Full-time'}</div></div>
        <div class="info-box"><div class="info-label">Location</div><div class="info-value">${displayLocation}</div></div>
        <div class="info-box"><div class="info-label">Salary Range</div><div class="info-value">${job.salaryRange || 'Negotiable'}</div></div>
        <div class="info-box"><div class="info-label">Openings</div><div class="info-value">${job.openings || 1} Position(s)</div></div>
        <div class="info-box"><div class="info-label">Experience</div><div class="info-value">${job.experience || 'Any'}</div></div>
      </div>
      ${skillsList ? `<p style="font-size:13px;color:#475569;"><strong>Skills:</strong> ${skillsList}</p>` : ''}
      <p style="font-size:14px;color:#64748b;line-height:1.6;">${job.description?.slice(0, 300)}${job.description?.length > 300 ? '...' : ''}</p>
      <a href="${jobUrl}" class="cta">View & Apply Now →</a>
    </div>
    <div class="footer">
      You're receiving this because you're registered on The GoJobSync careers portal.<br/>
      <a href="${jobUrl}" style="color:#0077B6;">Unsubscribe</a> · The GoJobSync Careers
    </div>
  </div>
</body>
</html>`;

    if (!process.env.SMTP_USER) {
      console.log('No SMTP user configured. Skipping email send.');
      return;
    }

    const BATCH = 10;
    for (let i = 0; i < candidates.length; i += BATCH) {
      const batch = candidates.slice(i, i + BATCH);
      await Promise.allSettled(batch.map((c) =>
        transporter.sendMail({
          from: `"GoJobSync" <hr@gojobsync.com>`,
          to: c.email,
          replyTo: process.env.SMTP_EMAIL || 'thejobsyncit@gmail.com',
          subject: `🚀 Correction: New Job - ${job.title} at ${companyName} — GoJobSync`,
          html,
        }).catch((err) => console.error(`Failed to send to ${c.email}:`, err))
      ));
      
      console.log(`Sent batch ${Math.floor(i/BATCH) + 1} of ${Math.ceil(candidates.length/BATCH)}`);
      // Add 1 second delay
      await new Promise(r => setTimeout(r, 1000));
    }
    
    console.log(`Job alert re-sent to ${candidates.length} candidates successfully.`);

  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}

run();
