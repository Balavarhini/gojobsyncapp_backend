// GET /api/mobile/me   PUT /api/mobile/me   (candidate token required)
export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { resolveCandidateEntitlements } from '@/lib/candidatePackages';
import { forward, requireCandidateSession, resolveCandidatePhotoSignedUrl } from '@/lib/mobileBridge';
import { firstZodError, mobileProfileUpdateSchema } from '@/lib/mobileValidation';
import { PUT as webProfilePut } from '@/app/api/candidate-auth/profile/route';

const EDITABLE = [
  'name', 'phone', 'headline', 'summary', 'skills', 'experience', 'education', 'languages',
  'location', 'country', 'state', 'city', 'locality', 'fullAddress', 'postalCode',
  'gender', 'dob',
  'currentCompany', 'currentRole', 'expectedSalary', 'currentSalary',
  'currentSalaryCurrency', 'currentSalaryPeriod', 'expectedSalaryCurrency', 'expectedSalaryPeriod',
  'noticePeriod', 'preferredRoles', 'preferredLocations', 'preferredDepartments',
  'preferredWorkMode', 'preferredIndustries', 'linkedinUrl', 'githubUrl',
  'portfolioUrl', 'employmentType', 'willingToRelocate', 'profileVisible',
];

async function fetchFullProfile(candidateId: string) {
  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: candidateId },
    include: {
      resumes: {
        orderBy: { uploadedAt: 'desc' },
        take: 1,
        select: {
          id: true,
          fileName: true,
          fileType: true,
          fileSize: true,
          parsingStatus: true,
          uploadedAt: true,
        },
      },
      skillItems: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          skillName: true,
          source: true,
          verifiedByUser: true,
          createdAt: true,
        },
      },
      educations: {
        orderBy: { yearOfPassing: 'desc' },
      },
      experiences: {
        orderBy: [{ currentlyWorking: 'desc' }, { startDate: 'desc' }],
      },
      subscriptions: {
        orderBy: { createdAt: 'desc' },
        take: 15,
      },
      megaJobFairRegistrations: {
        take: 1,
      },
    },
  });
  if (!account) return null;

  const viewRows = await prisma.$queryRaw<Array<{ profileViews: number }>>`
    SELECT COALESCE("profileViews", 0)::int AS "profileViews"
    FROM "CandidateAccount"
    WHERE "id" = ${candidateId}
  `.catch(() => []);
  const profileViews = Number(viewRows?.[0]?.profileViews ?? account.profileViews ?? 0);

  const { entitlements, purchaseStatuses, activeSubscriptions } =
    resolveCandidateEntitlements(account);
  const {
    password: _pw,
    emailVerificationToken: _vt,
    emailVerificationExpires: _ve,
    passwordResetToken: _prt,
    passwordResetExpires: _pre,
    resumeUrl,
    resumePath: _rp,
    tokenInvalidBefore: _tib,
    subscriptions: _subs,
    megaJobFairRegistrations: _jfr,
    ...safe
  } = account;
  return {
    ...safe,
    profileViews,
    photoUrl: await resolveCandidatePhotoSignedUrl({
      id: account.id,
      photoPath: account.photoPath,
      photoUrl: account.photoUrl,
      updatedAt: account.updatedAt,
    }),
    emailVerified: Boolean(account.emailVerified),
    hasResumePackage: entitlements.resumeBuilder,
    hasPortfolioPackage: entitlements.portfolio,
    hasHrContactPackage: entitlements.hrContacts,
    hasResume: Boolean(resumeUrl) || (account.resumes?.length ?? 0) > 0,
    resume: account.resumes?.[0] ?? null,
    entitlements,
    purchaseStatuses,
    activeSubscriptions,
  };
}

export async function GET(req: NextRequest) {
  try {
    const who = await requireCandidateSession(req);
    if ('error' in who) return who.error;
    const profile = await fetchFullProfile(who.id);
    if (!profile) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(profile);
  } catch (error: any) {
    console.error('Mobile /me GET error:', error?.code || error?.message || 'Unknown error');
    return NextResponse.json({ error: 'Failed to load candidate profile' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const who = await requireCandidateSession(req);
  if ('error' in who) return who.error;
  const rawIncoming = await req.json().catch(() => ({}));
  const parsed = mobileProfileUpdateSchema.safeParse(rawIncoming);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
  }
  const incoming = parsed.data as Record<string, any>;

  // Validate DOB is not in the future if provided
  if (typeof incoming.dob === 'string' && incoming.dob.trim()) {
    const d = new Date(incoming.dob);
    if (Number.isNaN(d.getTime()) || d.getTime() > Date.now()) {
      return NextResponse.json({ error: 'Date of birth cannot be in the future' }, { status: 400 });
    }
  }

  // Sync structured sub-collections when provided
  if (Array.isArray(incoming.skillItems)) {
    const dedup = new Map<string, { skillName: string; source: string; verifiedByUser: boolean }>();
    for (const s of incoming.skillItems) {
      const name = String(typeof s === 'string' ? s : s?.skillName || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!dedup.has(key)) {
        dedup.set(key, {
          skillName: name,
          source: s?.source === 'resume' ? 'resume' : 'manual',
          verifiedByUser: s?.verifiedByUser !== false,
        });
      }
    }
    await (prisma as any).$transaction([
      (prisma as any).candidateSkill.deleteMany({ where: { candidateAccountId: who.id } }),
      ...(dedup.size > 0
        ? [
          (prisma as any).candidateSkill.createMany({
            data: Array.from(dedup.values()).map((item) => ({
              candidateAccountId: who.id,
              ...item,
            })),
          }),
        ]
        : []),
    ]);
    incoming.skills = JSON.stringify(Array.from(dedup.values()).map((x) => x.skillName));
  }

  if (Array.isArray(incoming.educations)) {
    const cleanEdu = incoming.educations
      .filter((e: any) => e?.educationLevel && e?.degree && e?.institutionName && e?.yearOfPassing)
      .map((e: any) => ({
        candidateAccountId: who.id,
        educationLevel: String(e.educationLevel),
        degree: String(e.degree),
        specialization: e.specialization ? String(e.specialization) : null,
        institutionName: String(e.institutionName),
        gradingType: e.gradingType === 'Percentage' ? 'Percentage' : 'CGPA',
        gradeValue: e.gradeValue ? String(e.gradeValue) : null,
        yearOfPassing: Number(e.yearOfPassing) || new Date().getFullYear(),
      }));
    await (prisma as any).$transaction([
      (prisma as any).candidateEducation.deleteMany({ where: { candidateAccountId: who.id } }),
      ...(cleanEdu.length > 0
        ? [(prisma as any).candidateEducation.createMany({ data: cleanEdu })]
        : []),
    ]);
    if (cleanEdu.length > 0 && !incoming.education) {
      const top = [...cleanEdu].sort((a, b) => b.yearOfPassing - a.yearOfPassing)[0];
      incoming.education = `${top.degree}${top.specialization ? ` (${top.specialization})` : ''} - ${top.institutionName}`;
    }
  }

  if (Array.isArray(incoming.experiences)) {
    const cleanExp = incoming.experiences
      .filter((x: any) => x?.companyName && x?.jobTitle && x?.startDate)
      .map((x: any) => ({
        candidateAccountId: who.id,
        companyName: String(x.companyName),
        jobTitle: String(x.jobTitle),
        employmentType: x.employmentType ? String(x.employmentType) : null,
        department: x.department ? String(x.department) : null,
        startDate: String(x.startDate),
        endDate: x.currentlyWorking ? null : x.endDate ? String(x.endDate) : null,
        currentlyWorking: Boolean(x.currentlyWorking),
        salary: x.salary ? String(x.salary) : null,
        jobDescription: x.jobDescription ? String(x.jobDescription) : null,
      }));
    await (prisma as any).$transaction([
      (prisma as any).candidateExperience.deleteMany({ where: { candidateAccountId: who.id } }),
      ...(cleanExp.length > 0
        ? [(prisma as any).candidateExperience.createMany({ data: cleanExp })]
        : []),
    ]);
    if (cleanExp.length > 0) {
      const latest = cleanExp.find((x: any) => x.currentlyWorking) || cleanExp[0];
      if (!incoming.currentCompany) incoming.currentCompany = latest.companyName;
      if (!incoming.currentRole) incoming.currentRole = latest.jobTitle;
      if (!incoming.experience) incoming.experience = `${cleanExp.length} role${cleanExp.length > 1 ? 's' : ''}`;
    }
  }

  const body: Record<string, unknown> = { id: who.id };
  for (const k of EDITABLE) if (k in incoming) body[k] = incoming[k];

  const webRes = await webProfilePut(
    forward(req, '/api/candidate-auth/profile', { method: 'PUT', body })
  );
  if (!webRes.ok) return webRes;

  const full = await fetchFullProfile(who.id);
  return NextResponse.json(full);
}
