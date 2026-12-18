export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { getEmployerId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { buildGoJobSyncEmail, getAppUrl } from '@/lib/email/layout';
import { sendEmail } from '@/lib/mail';

export async function POST(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    let candidateAccountId =
      typeof body?.candidateAccountId === 'string' ? body.candidateAccountId.trim() : '';
    const applicationId =
      typeof body?.applicationId === 'string' ? body.applicationId.trim() : '';

    if (!candidateAccountId && applicationId) {
      const app = await prisma.candidateApplication.findUnique({
        where: { id: applicationId },
        select: { candidateAccountId: true },
      });
      candidateAccountId = app?.candidateAccountId || '';
    }

    if (!candidateAccountId) {
      return NextResponse.json({ error: 'candidateAccountId required' }, { status: 400 });
    }

    const [employer, candidate] = await Promise.all([
      prisma.employer.findUnique({
        where: { id: employerId },
        select: { id: true, companyName: true, email: true },
      }),
      prisma.candidateAccount.findUnique({
        where: { id: candidateAccountId },
        select: { id: true, name: true, email: true },
      }),
    ]);

    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    const companyName = employer?.companyName?.trim() || 'A company';

    // Atomically increment profileViews column in PostgreSQL
    const rows = await prisma.$queryRaw<Array<{ profileViews: number }>>`
      UPDATE "CandidateAccount"
      SET "profileViews" = COALESCE("profileViews", 0) + 1
      WHERE "id" = ${candidate.id}
      RETURNING "profileViews"
    `;
    const profileViews = Number(rows?.[0]?.profileViews ?? 1);

    // Move application from applied/new -> under_review when employer views profile
    if (applicationId) {
      await prisma.candidateApplication.updateMany({
        where: {
          id: applicationId,
          candidateAccountId: candidate.id,
          status: { in: ['applied', 'new'] },
        },
        data: { status: 'under_review' },
      });
    }

    // Deduplicate intimation per company within last 24 hours so repeated opens don't spam
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentIntimation = await prisma.candidateMessage.findFirst({
      where: {
        candidateAccountId: candidate.id,
        sender: 'system',
        sentAt: { gte: since },
        message: { contains: `${companyName} viewed your profile` },
      },
      select: { id: true },
    });

    if (!recentIntimation) {
      const portalMessage = `${companyName} viewed your profile on GoJobSync.`;
      await prisma.candidateMessage
        .create({
          data: {
            candidateAccountId: candidate.id,
            sender: 'system',
            type: 'profile_view',
            message: portalMessage,
          },
        })
        .catch((err) => console.error('[ProfileView] Failed to create CandidateMessage:', err));

      // Send email + push notification asynchronously
      setImmediate(async () => {
        try {
          if (candidate.email && candidate.email.includes('@')) {
            const appUrl = getAppUrl();
            const emailPayload = buildGoJobSyncEmail({
              subject: `${companyName} viewed your profile | GoJobSync`,
              pill: 'PROFILE VIEWED',
              title: `${companyName} viewed your profile`,
              subtitle: 'Recruiter Activity',
              greetingName: candidate.name,
              paragraphs: [
                `${companyName} just viewed your GoJobSync candidate profile.`,
                'Keep your skills, experience, and resume up to date to improve your chances of being shortlisted.',
              ],
              ctaLabel: 'View your profile',
              ctaUrl: `${appUrl}/careers/profile`,
              reasonText: 'You received this email because an employer viewed your GoJobSync profile.',
            });
            await sendEmail({
              to: candidate.email,
              subject: emailPayload.subject,
              html: emailPayload.html,
              text: emailPayload.text,
            });
          }

          const devices = await prisma.deviceToken.findMany({
            where: { candidateAccountId: candidate.id },
            select: { token: true },
          });
          if (devices.length > 0) {
            await fetch('https://exp.host/--/api/v2/push/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(
                devices.map((d) => ({
                  to: d.token,
                  title: 'Profile Viewed',
                  body: `${companyName} viewed your GoJobSync profile.`,
                  data: { type: 'message' },
                  sound: 'default',
                }))
              ),
            }).catch(() => {});
          }
        } catch (err) {
          console.error('[ProfileView] Background notification error:', err);
        }
      });
    }

    return NextResponse.json({ ok: true, profileViews });
  } catch (error: any) {
    console.error('[ProfileView] Error:', error);
    return NextResponse.json({ error: 'Failed to record profile view' }, { status: 500 });
  }
}

