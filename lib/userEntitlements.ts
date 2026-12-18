import crypto from 'crypto';
import { prisma } from '@/lib/db';
import {
  MOBILE_STORE_PLANS,
  MobilePlanDef,
  resolveCandidateEntitlements,
  resolveMobilePlanById,
} from '@/lib/candidatePackages';

export type EntitlementSource = 'web' | 'google_play' | 'app_store';

export type UserEntitlementRow = {
  id: string;
  userId: string;
  planId: string;
  source: EntitlementSource;
  startsAt: Date;
  expiresAt: Date;
  status: string;
  transactionId: string | null;
  mockInterviewsUsed: number;
  hrContactsUsed: number;
};

export type ResolvedUserEntitlements = {
  activePlanId: string | null;
  activePlanName: string | null;
  source: EntitlementSource | null;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  unlockedFeatures: {
    resumeBuilder: boolean;
    atsScore: boolean;
    portfolio: boolean;
    mockInterview: boolean;
    hrContacts: boolean;
    premiumProfile: boolean;
  };
  limits: {
    mockInterviewsLimit: number;
    mockInterviewsUsed: number;
    mockInterviewsLeft: number;
    hrContactsLimit: number;
    hrContactsUsed: number;
    hrContactsLeft: number;
  };
  plans: MobilePlanDef[];
};

export async function grantOrExtendEntitlement(params: {
  userId: string;
  planId: string;
  source: EntitlementSource;
  transactionId?: string | null;
  durationDays?: number;
}): Promise<UserEntitlementRow | null> {
  const plan = resolveMobilePlanById(params.planId);
  if (!plan) return null;

  const days = params.durationDays ?? plan.durationDays;
  const now = new Date();

  if (params.transactionId) {
    const existing = await prisma.$queryRaw<UserEntitlementRow[]>`
      SELECT * FROM "user_entitlements" WHERE "transactionId" = ${params.transactionId} LIMIT 1
    `;
    if (existing[0]) return existing[0];
  }

  const activeRows = await prisma.$queryRaw<UserEntitlementRow[]>`
    SELECT * FROM "user_entitlements"
    WHERE "userId" = ${params.userId} AND "status" = 'active' AND "expiresAt" > ${now}
    ORDER BY "expiresAt" DESC
    LIMIT 1
  `;
  const current = activeRows[0];
  const baseStart = current && new Date(current.expiresAt).getTime() > now.getTime()
    ? new Date(current.expiresAt)
    : now;
  const expiresAt = new Date(baseStart.getTime() + days * 24 * 60 * 60 * 1000);
  const id = crypto.randomUUID();

  await prisma.$executeRaw`
    INSERT INTO "user_entitlements" (
      "id", "userId", "planId", "source", "startsAt", "expiresAt", "status", "transactionId", "mockInterviewsUsed", "hrContactsUsed"
    )
    VALUES (
      ${id}, ${params.userId}, ${plan.planId}, ${params.source}, ${now}, ${expiresAt}, 'active', ${params.transactionId || null}, 0, 0
    )
  `;

  await (prisma as any).candidateAccount.update({
    where: { id: params.userId },
    data: {
      hasResumePackage: plan.unlocks.resumeBuilder,
      hasPortfolioPackage: plan.unlocks.portfolio,
      hasHrContactPackage: plan.unlocks.hrContacts,
      ...(plan.limits.hrContacts > 0 ? { hrContactUnlocksLeft: { increment: plan.limits.hrContacts } } : {}),
    },
  }).catch(() => { });

  const created = await prisma.$queryRaw<UserEntitlementRow[]>`
    SELECT * FROM "user_entitlements" WHERE "id" = ${id} LIMIT 1
  `;
  return created[0] || null;
}

export async function revokeEntitlementByTransaction(transactionId: string, reasonStatus: 'revoked' | 'refunded' | 'expired' = 'refunded'): Promise<boolean> {
  if (!transactionId) return false;
  const updated = await prisma.$executeRaw`
    UPDATE "user_entitlements"
    SET "status" = ${reasonStatus}, "expiresAt" = ${new Date()}, "updatedAt" = ${new Date()}
    WHERE "transactionId" = ${transactionId}
  `;
  return Number(updated) > 0;
}

export async function getUserEntitlements(userId: string): Promise<ResolvedUserEntitlements> {
  const now = new Date();
  const rows = await prisma.$queryRaw<UserEntitlementRow[]>`
    SELECT * FROM "user_entitlements"
    WHERE "userId" = ${userId} AND "status" = 'active' AND "expiresAt" > ${now}
    ORDER BY "expiresAt" DESC
    LIMIT 5
  `.catch(() => []);

  let activeRow: UserEntitlementRow | null = rows[0] || null;

  // Fallback sync from active web CandidateSubscription if user_entitlements is empty
  if (!activeRow) {
    const account = await (prisma as any).candidateAccount.findUnique({
      where: { id: userId },
      include: {
        subscriptions: {
          where: { status: 'active', expiresAt: { gt: now } },
          orderBy: { expiresAt: 'desc' },
          take: 10,
        },
      },
    }).catch(() => null);

    if (account) {
      const legacy = resolveCandidateEntitlements(account);
      const sub = legacy.activeSubscriptions[0];
      if (sub) {
        const mappedPlanId =
          /ultimate/i.test(sub.planName)
            ? 'ultimate_package'
            : /student/i.test(sub.planName)
              ? 'student_package'
              : 'career_pro_bundle';
        activeRow = await grantOrExtendEntitlement({
          userId,
          planId: mappedPlanId,
          source: 'web',
          transactionId: `web_sub_${sub.id}`,
        });
      }
    }
  }

  const plan = activeRow ? resolveMobilePlanById(activeRow.planId) : null;
  const mockLimit = plan?.limits.mockInterviews ?? 0;
  const mockUsed = activeRow?.mockInterviewsUsed ?? 0;
  const hrLimit = plan?.limits.hrContacts ?? 0;
  const hrUsed = activeRow?.hrContactsUsed ?? 0;

  return {
    activePlanId: plan?.planId ?? null,
    activePlanName: plan?.planName ?? null,
    source: (activeRow?.source as EntitlementSource) ?? null,
    startsAt: activeRow?.startsAt ? new Date(activeRow.startsAt).toISOString() : null,
    expiresAt: activeRow?.expiresAt ? new Date(activeRow.expiresAt).toISOString() : null,
    isActive: Boolean(activeRow && plan),
    unlockedFeatures: {
      resumeBuilder: Boolean(plan?.unlocks.resumeBuilder),
      atsScore: Boolean(plan?.unlocks.atsScore),
      portfolio: Boolean(plan?.unlocks.portfolio),
      mockInterview: Boolean(plan?.unlocks.mockInterview),
      hrContacts: Boolean(plan?.unlocks.hrContacts),
      premiumProfile: Boolean(plan?.unlocks.premiumProfile),
    },
    limits: {
      mockInterviewsLimit: mockLimit,
      mockInterviewsUsed: mockUsed,
      mockInterviewsLeft: Math.max(0, mockLimit - mockUsed),
      hrContactsLimit: hrLimit,
      hrContactsUsed: hrUsed,
      hrContactsLeft: Math.max(0, hrLimit - hrUsed),
    },
    plans: MOBILE_STORE_PLANS,
  };
}

