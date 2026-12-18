import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { resolveCandidateEntitlements } from '@/lib/candidatePackages';
import { requireCandidate } from '@/lib/mobileBridge';
import { getUserEntitlements } from '@/lib/userEntitlements';

const TOOL_PATHS: Record<string, string> = {
  atsScore: '/careers/ats-score',
  resumeBuilder: '/careers/ats-resume',
  mockInterview: '/careers/mock-interview',
  megaJobFair: '/careers/mega-job-fair',
  videoIntro: '/careers/video-introduction',
  portfolio: '/careers/portfolio',
  hrContacts: '/careers/profile',
  premiumProfile: '/careers/profile',
};

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ tool: string }> }
) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const { tool } = await context.params;
  if (!TOOL_PATHS[tool]) {
    return NextResponse.json({ error: 'Unknown career tool.' }, { status: 404 });
  }

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    include: {
      subscriptions: {
        orderBy: { createdAt: 'desc' },
        take: 15,
      },
      megaJobFairRegistrations: { take: 1 },
    },
  });
  if (!account) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const { entitlements } = resolveCandidateEntitlements(account);
  const unified = await getUserEntitlements(who.id);
  const allowed = Boolean(
    (entitlements as Record<string, boolean>)[tool] ||
      (unified.unlockedFeatures as Record<string, boolean>)[tool]
  );

  if (!allowed) {
    return NextResponse.json(
      {
        error:
          tool === 'atsScore'
            ? 'ATS Resume Score requires an active AI Resume Builder purchase.'
            : 'This career tool is available through a GoJobSync plan or eligible package.',
        code: tool === 'atsScore' ? 'REQUIRES_RESUME_BUILDER' : 'FEATURE_LOCKED',
        plansPath: '/pricing',
      },
      { status: 403 }
    );
  }

  return NextResponse.json({ ok: true, path: TOOL_PATHS[tool] });
}

