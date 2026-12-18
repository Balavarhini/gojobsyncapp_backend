import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { notifyCandidateStatusChange } from '@/lib/whatsapp';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'jwij4ht3pzhr.hkph.mail-manager-smtp.amazonaws.com',
  port: 587,
  secure: false, // TLS
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD || process.env.SMTP_PASS,
  },
});

const STATUS_EMAIL_TEMPLATES: Record<string, { subject: string; html: (name: string) => string }> = {
  shortlisted: {
    subject: '🎉 Congratulations! You have been Shortlisted - The GoJobSync',
    html: (name: string) => `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: #1a237e; padding: 32px 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">The GoJobSync</h1>
          <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 12px; letter-spacing: 3px;">CAREER PORTAL</p>
        </div>
        <div style="padding: 32px 24px;">
          <div style="text-align: center; margin-bottom: 24px;"><span style="font-size: 48px;">🎉</span></div>
          <h2 style="color: #1a237e; text-align: center; margin: 0 0 16px;">Hello ${name}!</h2>
          <p style="color: #4b5563; font-size: 15px; line-height: 1.6; text-align: center;">
            Congratulations! You have been <strong style="color: #10b981;">shortlisted</strong> for the job role. Our recruitment team will review your details and contact you for the next steps.
          </p>
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 24px 0; text-align: center;">
            <p style="color: #15803d; font-size: 14px; margin: 0;"><strong>Status Updated:</strong> Shortlisted 🎉</p>
          </div>
          <p style="color: #4b5563; font-size: 14px; line-height: 1.6;">Please keep your resume and documents ready. All the best!</p>
        </div>
        <div style="background: #f9fafb; padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 The gojobsync.com — All Rights Reserved</p>
        </div>
      </div>
    `,
  },
  selected: {
    subject: '✅ Job Application Update: Selected! - The GoJobSync',
    html: (name: string) => `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: #1a237e; padding: 32px 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">The GoJobSync</h1>
          <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 12px; letter-spacing: 3px;">CAREER PORTAL</p>
        </div>
        <div style="padding: 32px 24px;">
          <div style="text-align: center; margin-bottom: 24px;"><span style="font-size: 48px;">✅</span></div>
          <h2 style="color: #1a237e; text-align: center; margin: 0 0 16px;">Hello ${name}!</h2>
          <p style="color: #4b5563; font-size: 15px; line-height: 1.6; text-align: center;">
            We are excited to inform you that you have been <strong style="color: #10b981;">Selected</strong> for the job role. Our HR team will connect with you soon regarding the offer letter and onboarding process.
          </p>
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 24px 0; text-align: center;">
            <p style="color: #15803d; font-size: 14px; margin: 0;"><strong>Status Updated:</strong> Selected ✅</p>
          </div>
          <p style="color: #4b5563; font-size: 14px; line-height: 1.6;">Congratulations on your selection!</p>
        </div>
        <div style="background: #f9fafb; padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 The gojobsync.com — All Rights Reserved</p>
        </div>
      </div>
    `,
  },
  rejected: {
    subject: '📋 Job Application Status Update - The GoJobSync',
    html: (name: string) => `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: #1a237e; padding: 32px 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">The GoJobSync</h1>
          <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 12px; letter-spacing: 3px;">CAREER PORTAL</p>
        </div>
        <div style="padding: 32px 24px;">
          <div style="text-align: center; margin-bottom: 24px;"><span style="font-size: 48px;">📋</span></div>
          <h2 style="color: #1a237e; text-align: center; margin: 0 0 16px;">Hello ${name},</h2>
          <p style="color: #4b5563; font-size: 15px; line-height: 1.6;">
            Thank you for your interest in the position. We have reviewed your application and, unfortunately, we will not be moving forward with your profile at this time.
          </p>
          <p style="color: #4b5563; font-size: 14px; line-height: 1.6;">
            We will keep your details in our system and reach out if another matching opportunity arises. We wish you the best in your job search.
          </p>
        </div>
        <div style="background: #f9fafb; padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 The gojobsync.com — All Rights Reserved</p>
        </div>
      </div>
    `,
  },
  interview_scheduled: {
    subject: '📅 Interview Scheduled - The GoJobSync',
    html: (name: string) => `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: #1a237e; padding: 32px 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">The GoJobSync</h1>
          <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 12px; letter-spacing: 3px;">CAREER PORTAL</p>
        </div>
        <div style="padding: 32px 24px;">
          <div style="text-align: center; margin-bottom: 24px;"><span style="font-size: 48px;">📅</span></div>
          <h2 style="color: #1a237e; text-align: center; margin: 0 0 16px;">Hello ${name}!</h2>
          <p style="color: #4b5563; font-size: 15px; line-height: 1.6; text-align: center;">
            Great news! Your interview has been <strong style="color: #2563eb;">scheduled</strong>. Our team will share the date, time, and meeting link shortly.
          </p>
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 24px 0; text-align: center;">
            <p style="color: #1e40af; font-size: 14px; margin: 0;"><strong>Status Updated:</strong> Interview Scheduled 📅</p>
          </div>
          <p style="color: #4b5563; font-size: 14px; line-height: 1.6;">Please keep your resume and documents ready. Good luck!</p>
        </div>
        <div style="background: #f9fafb; padding: 20px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">© 2026 The gojobsync.com — All Rights Reserved</p>
        </div>
      </div>
    `,
  },
};

async function sendStatusEmail(email: string, name: string, status: string) {
  const template = STATUS_EMAIL_TEMPLATES[status];
  if (!template) return; // No email for statuses like "new"

  try {
    await transporter.sendMail({
      from: `"The GoJobSync" <hr@gojobsync.com>`,
      replyTo: process.env.SMTP_EMAIL || 'thejobsyncit@gmail.com',
      to: email,
      subject: template.subject,
      html: template.html(name),
    });
    console.log(`✅ Email sent to ${email} for status: ${status}`);
  } catch (error) {
    console.error(`❌ Failed to send email to ${email}:`, error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '25', 10);
    const search = searchParams.get('search') || '';
    const sourceTab = searchParams.get('sourceTab') || 'all';
    const statusFilter = searchParams.get('statusFilter') || 'all';

    const skip = (page - 1) * limit;

    const safeParse = (str: string | null | undefined) => {
      try {
        if (!str) return [];
        const parsed = JSON.parse(str);
        if (typeof parsed === 'string') {
          return JSON.parse(parsed); // Handle double-stringified
        }
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    let data: any[] = [];
    let total = 0;

    // We fetch the individual counts for the tabs
    // Note: search term applies to all tabs

    const searchConditionCand: any = search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { currentRole: { contains: search, mode: 'insensitive' } },
      ]
    } : {};

    const searchConditionApp: any = search ? {
      candidateAccount: {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
        ]
      }
    } : {};

    const searchConditionAcc: any = search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ]
    } : {};

    const [allCount, appliedCount, registeredCount, excelCount] = await Promise.all([
      prisma.candidate.count({ where: searchConditionCand }),
      prisma.candidateApplication.count({ where: searchConditionApp }),
      prisma.candidateAccount.count({ where: searchConditionAcc }),
      prisma.candidate.count({ 
        where: { AND: [searchConditionCand, { source: 'excel_upload' }] }
      }),
    ]);

    if (sourceTab === 'applied') {
      const where: any = { ...searchConditionApp };
      if (statusFilter !== 'all') {
        where.status = statusFilter;
      }
      
      const [applications, count] = await Promise.all([
        prisma.candidateApplication.findMany({
          where,
          skip,
          take: limit,
          orderBy: { appliedAt: 'desc' },
          include: { candidateAccount: true, requirement: { select: { title: true } } } as any
        }),
        prisma.candidateApplication.count({ where })
      ]);
      total = count;
      data = applications.map((app: any) => ({
        id: `capp_${app.id}`,
        name: app.candidateAccount.name,
        email: app.candidateAccount.email,
        phone: app.candidateAccount.phone,
        skills: safeParse(app.candidateAccount.skills),
        experience: app.candidateAccount.experience || '',
        education: app.candidateAccount.education || '',
        location: app.candidateAccount.location || '',
        currentCompany: app.candidateAccount.currentCompany || '',
        currentRole: app.candidateAccount.currentRole || '',
        expectedSalary: app.candidateAccount.expectedSalary || '',
        resumeUrl: app.candidateAccount.resumeUrl || '',
        portfolioUrl: app.candidateAccount.portfolioUrl || '',
        linkedinUrl: app.candidateAccount.linkedinUrl || '',
        status: app.status,
        source: 'applied',
        appliedFor: app.requirementId,
        requirementTitle: app.requirement?.title || null,
        createdAt: app.appliedAt,
        updatedAt: app.updatedAt,
      }));
    } 
    else if (sourceTab === 'registered') {
      const where: any = { ...searchConditionAcc };
      if (statusFilter !== 'all' && statusFilter !== 'new') {
        total = 0;
        data = [];
      } else {
        const [accounts, count] = await Promise.all([
          prisma.candidateAccount.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' }
          }),
          prisma.candidateAccount.count({ where })
        ]);
        total = count;
        data = accounts.map((acc: any) => ({
          id: `cacc_${acc.id}`,
          name: acc.name,
          email: acc.email,
          phone: acc.phone,
          skills: safeParse(acc.skills),
          experience: acc.experience || '',
          education: acc.education || '',
          location: acc.location || '',
          currentCompany: acc.currentCompany || '',
          currentRole: acc.currentRole || '',
          expectedSalary: acc.expectedSalary || '',
          resumeUrl: acc.resumeUrl || '',
          portfolioUrl: acc.portfolioUrl || '',
          linkedinUrl: acc.linkedinUrl || '',
          status: 'new',
          source: 'registered',
          createdAt: acc.createdAt,
          updatedAt: acc.updatedAt,
        }));
      }
    }
    else {
      // excel_upload or all
      const where: any = { ...searchConditionCand };
      if (sourceTab === 'excel_upload') {
        where.source = 'excel_upload';
      }
      if (statusFilter !== 'all') {
        where.status = statusFilter;
      }

      const [candidates, count] = await Promise.all([
        prisma.candidate.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            assignedSupport: { select: { id: true, name: true } },
            requirement: { select: { title: true } }
          } as any
        }),
        prisma.candidate.count({ where })
      ]);
      
      total = count;
      data = candidates.map((c: any) => ({
        ...c,
        skills: safeParse(c.skills),
        requirementTitle: c.requirement?.title || null,
      }));
    }

    return NextResponse.json({
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      summary: {
        all: allCount,
        applied: appliedCount,
        registered: registeredCount,
        excel_upload: excelCount
      }
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
