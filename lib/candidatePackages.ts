export type CanonicalPackageKey =
  | 'ats_resume'
  | 'portfolio_generator'
  | 'career_pro_bundle'
  | 'enrollment_package';

export interface CanonicalPackageDef {
  key: CanonicalPackageKey;
  defaultId: string;
  planName: string;
  price: number;
  gstRate: number;
  durationDays: number;
  aliases: string[];
  unlocks: {
    resumeBuilder: boolean;
    atsScore: boolean;
    portfolio: boolean;
    mockInterview: boolean;
    hrContacts: boolean;
    enrollmentPackage: boolean;
  };
}

export const CANONICAL_CANDIDATE_PACKAGES: Record<CanonicalPackageKey, CanonicalPackageDef> = {
  ats_resume: {
    key: 'ats_resume',
    defaultId: 'cmtciernl0001w2f8w3yga11i',
    planName: 'ATS Resume Score',
    price: 49,
    gstRate: 18,
    durationDays: 30,
    aliases: ['ats_resume', 'ats_resume_score', 'ats resume score', 'ats resume check', 'js basic resume', 'js pro resume', 'resume builder'],
    unlocks: {
      resumeBuilder: true,
      atsScore: true,
      portfolio: false,
      mockInterview: false,
      hrContacts: false,
      enrollmentPackage: false,
    },
  },
  portfolio_generator: {
    key: 'portfolio_generator',
    defaultId: 'cmtcib3dz0000w2f89n9fzb3i',
    planName: 'Portfolio Generator',
    price: 49,
    gstRate: 18,
    durationDays: 30,
    aliases: ['portfolio_generator', 'portfolio generator', 'dynamic portfolio', 'portfolio'],
    unlocks: {
      resumeBuilder: false,
      atsScore: false,
      portfolio: true,
      mockInterview: false,
      hrContacts: false,
      enrollmentPackage: false,
    },
  },
  career_pro_bundle: {
    key: 'career_pro_bundle',
    defaultId: 'cmtbiu677000lw2w0ighvgrpz',
    planName: 'Career Pro Bundle',
    price: 99,
    gstRate: 18,
    durationDays: 30,
    aliases: ['career_pro_bundle', 'career pro bundle', 'career boost', 'career bundle'],
    unlocks: {
      resumeBuilder: true,
      atsScore: true,
      portfolio: true,
      mockInterview: true,
      hrContacts: false,
      enrollmentPackage: false,
    },
  },
  enrollment_package: {
    key: 'enrollment_package',
    defaultId: 'cmtgxlcyr0000w2lw1wv0yxv4',
    planName: 'Enrollment Package',
    price: 99,
    gstRate: 18,
    durationDays: 30,
    aliases: ['enrollment_package', 'enrollment package', 'hr contact', 'recruiter contacts'],
    unlocks: {
      resumeBuilder: false,
      atsScore: false,
      portfolio: false,
      mockInterview: false,
      hrContacts: true,
      enrollmentPackage: true,
    },
  },
};

export function resolveCanonicalPackage(input?: {
  packageId?: string | null;
  planName?: string | null;
  features?: string | null;
}): CanonicalPackageDef | null {
  const pkgId = (input?.packageId || '').trim();
  const plan = (input?.planName || '').trim().toLowerCase();
  const featuresStr = String(input?.features || '');

  // 1. Exact package key tag inside features
  for (const def of Object.values(CANONICAL_CANDIDATE_PACKAGES)) {
    if (featuresStr.includes(`__PKG__:${def.key}`)) return def;
  }

  // 2. Exact default ID match
  if (pkgId) {
    for (const def of Object.values(CANONICAL_CANDIDATE_PACKAGES)) {
      if (def.defaultId === pkgId || def.key === pkgId) return def;
    }
  }

  // 3. Plan name / alias match (order matters: check enrollment & career pro before generic portfolio/ats)
  if (plan) {
    const ordered: CanonicalPackageDef[] = [
      CANONICAL_CANDIDATE_PACKAGES.enrollment_package,
      CANONICAL_CANDIDATE_PACKAGES.career_pro_bundle,
      CANONICAL_CANDIDATE_PACKAGES.portfolio_generator,
      CANONICAL_CANDIDATE_PACKAGES.ats_resume,
    ];
    for (const def of ordered) {
      if (def.aliases.some((a) => plan === a || plan.includes(a))) {
        return def;
      }
    }
  }

  return null;
}

export function buildCanonicalFeatures(def: CanonicalPackageDef, nowMs = Date.now()): string[] {
  const expiry30 = nowMs + def.durationDays * 24 * 60 * 60 * 1000;
  const feats: string[] = [`__PKG__:${def.key}`, `__FOCUS__:${def.key}`];

  if (def.unlocks.resumeBuilder || def.unlocks.atsScore) {
    feats.push(`__FEAT__:resume:expiry=${expiry30}:attempts=5:used=0`);
    feats.push(`__FEAT__:dynamic_resume:expiry=${expiry30}`);
  }
  if (def.unlocks.portfolio) {
    feats.push(`__FEAT__:portfolio:expiry=${expiry30}`);
  }
  if (def.unlocks.mockInterview) {
    feats.push(`__FEAT__:ai_mock_interview:expiry=${expiry30}:attempts=3:used=0`);
  }
  if (def.unlocks.hrContacts || def.unlocks.enrollmentPackage) {
    feats.push(`__FEAT__:hr_contacts:expiry=${expiry30}:attempts=5:used=0`);
  }

  return feats;
}

export interface ResolvedCandidateEntitlements {
  entitlements: {
    atsScore: boolean;
    resumeBuilder: boolean;
    mockInterview: boolean;
    megaJobFair: boolean;
    videoIntro: boolean;
    portfolio: boolean;
    hrContacts: boolean;
    premiumProfile: boolean;
  };
  purchaseStatuses: {
    resumeBuilder: string | null;
    portfolio: string | null;
  };
  activeSubscriptions: Array<{
    id: string;
    packageId: string | null;
    planName: string;
    status: string;
    expiresAt: Date | string;
    features: string;
  }>;
}

function subMatchesPackage(sub: any, key: CanonicalPackageKey): boolean {
  const f = String(sub?.features || '[]');
  const n = String(sub?.planName || '').toLowerCase();
  const canonical = resolveCanonicalPackage({
    packageId: sub?.packageId,
    planName: sub?.planName,
    features: f,
  });

  if (key === 'portfolio_generator') {
    return (
      canonical?.key === 'portfolio_generator' ||
      canonical?.key === 'career_pro_bundle' ||
      f.includes('__FEAT__:portfolio') ||
      f.includes('__FOCUS__:portfolio') ||
      f.includes('__FOCUS__:career_pro_bundle') ||
      f.includes('__FOCUS__:all') ||
      n.includes('portfolio')
    );
  }
  if (key === 'ats_resume') {
    return (
      canonical?.key === 'ats_resume' ||
      canonical?.key === 'career_pro_bundle' ||
      f.includes('__FEAT__:resume') ||
      f.includes('__FEAT__:dynamic_resume') ||
      f.includes('__FOCUS__:resume') ||
      f.includes('__FOCUS__:dynamic_resume') ||
      f.includes('__FOCUS__:career_pro_bundle') ||
      f.includes('__FOCUS__:all') ||
      n.includes('ats') ||
      n.includes('resume')
    );
  }
  if (key === 'career_pro_bundle') {
    return (
      canonical?.key === 'career_pro_bundle' ||
      f.includes('__FEAT__:ai_mock_interview') ||
      f.includes('__FOCUS__:career_pro_bundle') ||
      f.includes('__FOCUS__:all') ||
      n.includes('career pro')
    );
  }
  // enrollment_package: strictly isolated
  return (
    canonical?.key === 'enrollment_package' ||
    f.includes('__FEAT__:hr_contacts') ||
    f.includes('__FOCUS__:enrollment_package') ||
    n.includes('enrollment')
  );
}

/**
 * Single source of truth for candidate package entitlements across web, mobile, sidebar, modals, and tool pages.
 * Automatically locks any package whose subscription has expired or is pending/failed.
 */
export function resolveCandidateEntitlements(
  account: any,
  nowMs = Date.now()
): ResolvedCandidateEntitlements {
  const allSubs: any[] = Array.isArray(account?.subscriptions) ? account.subscriptions : [];
  const activeSubs = allSubs.filter(
    (s) => s.status === 'active' && s.expiresAt && new Date(s.expiresAt).getTime() > nowMs
  );

  const hasActiveFor = (key: CanonicalPackageKey) =>
    activeSubs.some((s) => subMatchesPackage(s, key));

  const hasExpiredSubFor = (key: CanonicalPackageKey) =>
    allSubs.some(
      (s) =>
        subMatchesPackage(s, key) &&
        (s.status !== 'active' || !s.expiresAt || new Date(s.expiresAt).getTime() <= nowMs)
    );

  const resumeActive = hasActiveFor('ats_resume');
  const portfolioActive = hasActiveFor('portfolio_generator');
  const mockActive = hasActiveFor('career_pro_bundle');
  const enrollmentActive = hasActiveFor('enrollment_package');

  const hasResumeBuilder =
    resumeActive || (Boolean(account?.hasResumePackage) && !hasExpiredSubFor('ats_resume'));
  const hasPortfolio =
    portfolioActive ||
    (Boolean(account?.hasPortfolioPackage) && !hasExpiredSubFor('portfolio_generator'));
  const hasEnrollment =
    enrollmentActive ||
    (Boolean(account?.hasHrContactPackage) && !hasExpiredSubFor('enrollment_package'));

  const latestStatusFor = (key: CanonicalPackageKey) => {
    const match = allSubs.find((s) => subMatchesPackage(s, key));
    if (!match) return null;
    if (match.status === 'active' && match.expiresAt && new Date(match.expiresAt).getTime() <= nowMs) {
      return 'expired';
    }
    return String(match.status || '').toLowerCase() || null;
  };

  const megaJobFairActive =
    Boolean((account?.megaJobFairRegistrations?.length ?? 0) > 0) ||
    activeSubs.some((s) => String(s.features || '').includes('mega_job_fair'));

  const videoIntroActive =
    hasPortfolio || activeSubs.some((s) => String(s.features || '').includes('video_intro'));

  return {
    entitlements: {
      atsScore: hasResumeBuilder,
      resumeBuilder: hasResumeBuilder,
      mockInterview: mockActive,
      megaJobFair: megaJobFairActive,
      videoIntro: videoIntroActive,
      portfolio: hasPortfolio,
      hrContacts: hasEnrollment,
      premiumProfile: hasEnrollment,
    },
    purchaseStatuses: {
      resumeBuilder: latestStatusFor('ats_resume'),
      portfolio: latestStatusFor('portfolio_generator'),
    },
    activeSubscriptions: activeSubs.map((sub: any) => ({
      id: sub.id,
      packageId: sub.packageId || null,
      planName: sub.planName || sub.packageName || 'GoJobSync Plan',
      status: sub.status,
      expiresAt: sub.expiresAt,
      features: sub.features || '[]',
    })),
  };
}

export function computeServerPackageQuote(params: {
  pkg?: any;
  packageId?: string | null;
  planName?: string | null;
}) {
  const { pkg, packageId, planName } = params;
  const canonical = resolveCanonicalPackage({
    packageId: pkg?.id || packageId,
    planName: pkg?.name || planName,
    features: pkg?.features,
  });

  if (!pkg && !canonical) {
    return null;
  }

  const resolvedName = pkg?.name || canonical!.planName;
  const baseAmount = Number(pkg?.price ?? canonical!.price);
  const gstRate = Number(pkg?.gstRate ?? canonical!.gstRate ?? 18);
  const gstAmount = Math.round(baseAmount * (gstRate / 100));
  const totalAmount = baseAmount + gstAmount;
  const amountInPaise = Math.round(totalAmount * 100);
  const durationDays = Number(pkg?.duration ?? canonical!.durationDays ?? 30);

  return {
    canonical,
    packageKey: canonical?.key || null,
    packageId: pkg?.id || canonical?.defaultId || null,
    planName: resolvedName,
    baseAmount,
    gstRate,
    gstAmount,
    discountAmount: 0,
    totalAmount,
    amountInPaise,
    durationDays,
  };
}

export interface MobilePlanDef {
  planId: 'career_pro_bundle' | 'student_package' | 'ultimate_package';
  productId: string;
  planName: string;
  priceInr: number;
  gstRate: number;
  durationDays: number;
  mostPopular?: boolean;
  features: string[];
  unlocks: {
    resumeBuilder: boolean;
    atsScore: boolean;
    portfolio: boolean;
    mockInterview: boolean;
    hrContacts: boolean;
    premiumProfile: boolean;
  };
  limits: {
    mockInterviews: number;
    hrContacts: number;
  };
}

export const MOBILE_STORE_PLANS: MobilePlanDef[] = [
  {
    planId: 'career_pro_bundle',
    productId: 'gojobsync_career_pro_30d',
    planName: 'Career Pro Bundle',
    priceInr: 99,
    gstRate: 18,
    durationDays: 30,
    mostPopular: true,
    features: [
      'AI Mock Interview (3 sessions)',
      'Portfolio Generator',
      'ATS Resume Score',
      '30 days full validity',
    ],
    unlocks: {
      resumeBuilder: true,
      atsScore: true,
      portfolio: true,
      mockInterview: true,
      hrContacts: false,
      premiumProfile: false,
    },
    limits: { mockInterviews: 3, hrContacts: 0 },
  },
  {
    planId: 'student_package',
    productId: 'gojobsync_student_30d',
    planName: 'Student Package',
    priceInr: 199,
    gstRate: 18,
    durationDays: 30,
    features: [
      'All Career Pro features',
      'AI Mock Interview (5 sessions)',
      '2 Verified HR Contacts',
      'Premium Profile Badge',
    ],
    unlocks: {
      resumeBuilder: true,
      atsScore: true,
      portfolio: true,
      mockInterview: true,
      hrContacts: true,
      premiumProfile: true,
    },
    limits: { mockInterviews: 5, hrContacts: 2 },
  },
  {
    planId: 'ultimate_package',
    productId: 'gojobsync_ultimate_30d',
    planName: 'Ultimate Package',
    priceInr: 299,
    gstRate: 18,
    durationDays: 30,
    features: [
      'Everything in Student Package',
      'AI Mock Interview (10 sessions)',
      '5 Verified HR Contacts',
      'Priority Career Support',
    ],
    unlocks: {
      resumeBuilder: true,
      atsScore: true,
      portfolio: true,
      mockInterview: true,
      hrContacts: true,
      premiumProfile: true,
    },
    limits: { mockInterviews: 10, hrContacts: 5 },
  },
];

export function resolveMobilePlanById(idOrProductId?: string | null): MobilePlanDef | null {
  const key = (idOrProductId || '').trim().toLowerCase();
  if (!key) return null;
  return (
    MOBILE_STORE_PLANS.find(
      (p) => p.planId.toLowerCase() === key || p.productId.toLowerCase() === key
    ) || null
  );
}

