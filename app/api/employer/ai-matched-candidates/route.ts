import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';
import { parseSkillsSafely } from '@/lib/employerJobSync';
import { cleanLocation, cleanEducation, cleanExperience } from '@/lib/formatters';

function parseExpYears(expStr: any): number {
  if (!expStr) return 0;
  const s = String(expStr).toLowerCase();
  if (s.includes('fresher') || s.includes('0 year')) return 0;
  const match = s.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

// Helper to normalize title for deduplication (e.g. "Software Developer/Testing Engineer")
function normalizeJobTitle(t: string): string {
  if (!t) return '';
  return t.trim().toLowerCase().replace(/\s+/g, ' ');
}

// Clean raw skill strings of brackets, quotes, and escapes
function cleanSkill(s: string): string {
  if (!s) return '';
  return s
    .replace(/^\[?\\?["']?/, '')
    .replace(/\\?["']?\]?$/, '')
    .replace(/["'\[\]\\]/g, '')
    .trim();
}

// Safely parse and sanitize skills into clean string array
function parseSkillsClean(skillsRaw: any): string[] {
  if (!skillsRaw) return [];
  const rawList: string[] = [];
  if (Array.isArray(skillsRaw)) {
    rawList.push(...skillsRaw.map(String));
  } else if (typeof skillsRaw === 'string') {
    const trimmed = skillsRaw.trim();
    if (!trimmed || trimmed === '[]' || trimmed === '{}') return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        rawList.push(...parsed.map(String));
      } else {
        rawList.push(...trimmed.split(/[,;|]+/));
      }
    } catch {
      rawList.push(...trimmed.split(/[,;|]+/));
    }
  }
  return rawList
    .map(cleanSkill)
    .filter(s => s.length >= 3);
}

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
      include: {
        jobs: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    // 1. Fetch Employer's active subscription to determine CV Views quota
    const subscriptions = await (prisma as any).employerSubscription.findMany({
      where: { employerId },
      orderBy: { createdAt: 'desc' }
    });

    const now = new Date();
    const activeSub = subscriptions.find(
      (sub: any) => sub.status === 'active' && new Date(sub.expiresAt) > now
    );

    // Default CV views quota based on plan or fallback to 40
    let cvQuota = 40;
    let planName = 'Classified';
    let cvUsed = 0;

    if (activeSub) {
      planName = activeSub.planName || 'Active Plan';
      cvQuota = Number(activeSub.resumeViewsAllowed) > 0 ? Number(activeSub.resumeViewsAllowed) : 40;
      cvUsed = Number(activeSub.resumeViewsUsed) || 0;
    } else {
      // Check if employer has any company package in Package table
      const firstPkg = await (prisma as any).package.findFirst({
        where: { packageType: 'company', isActive: true },
        orderBy: { price: 'asc' }
      });
      if (firstPkg && firstPkg.resumeViews > 0) {
        cvQuota = firstPkg.resumeViews;
      }
    }

    // 2. Fetch all active jobs for this employer (excluding drafts)
    const employerJobs = employer.jobs || [];

    // Find linked Client records to get JobRequirements
    const clients = await prisma.client.findMany({
      where: {
        OR: [
          { email: employer.email },
          { companyName: employer.companyName },
          { companyName: { contains: employer.companyName.substring(0, Math.max(3, employer.companyName.length / 2)), mode: 'insensitive' } }
        ]
      }
    });
    const clientIds = clients.map(c => c.id);

    const requirements = await prisma.jobRequirement.findMany({
      where: { clientId: { in: clientIds } },
      orderBy: { createdAt: 'desc' }
    });

    // Filter to strictly ACTIVE published jobs (never match drafts)
    const activeEmployerJobs = employerJobs.filter(j => j.status === 'active');
    const activeRequirements = requirements.filter(r => r.status === 'active' || r.status === 'open');

    // Deduplicate jobs by normalized title so duplicate syncs or re-posts don't show multiple times
    const allCandidateJobs = [
      ...activeEmployerJobs.map(j => ({
        id: j.id,
        title: j.title?.trim() || 'Untitled Job',
        description: j.description || '',
        skills: parseSkillsSafely(j.skills),
        experience: j.experience || 'Fresher',
        location: cleanLocation(j.location || employer.address || 'India'),
        field: j.field || employer.industry || 'General',
        status: j.status,
        createdAt: j.createdAt,
      })),
      ...activeRequirements.map(r => ({
        id: r.id,
        title: r.title?.trim() || 'Untitled Job',
        description: r.description || '',
        skills: parseSkillsSafely(r.skills),
        experience: r.experience || 'Fresher',
        location: cleanLocation(r.location || employer.address || 'India'),
        field: employer.industry || 'General',
        status: r.status,
        createdAt: r.createdAt,
      }))
    ];

    const seenTitles = new Set<string>();
    const jobsList: any[] = [];

    for (const job of allCandidateJobs) {
      const norm = normalizeJobTitle(job.title);
      if (!norm) continue;
      if (!seenTitles.has(norm)) {
        seenTitles.add(norm);
        jobsList.push(job);
      }
    }

    if (jobsList.length === 0) {
      return NextResponse.json({
        success: true,
        planName,
        cvQuota,
        cvUsed,
        cvRemaining: cvQuota,
        jobs: [],
        selectedJob: null,
        candidates: [],
        total: 0,
        message: 'No active jobs posted yet. Post a job to receive AI-matched candidate CVs.'
      });
    }

    // 3. Determine target job to match against
    const { searchParams } = new URL(req.url);
    const selectedJobId = searchParams.get('jobId') || '';
    const searchQuery = (searchParams.get('search') || '').trim().toLowerCase();
    const filterExp = (searchParams.get('experience') || '').trim().toLowerCase();

    let targetJob = jobsList[0];
    if (selectedJobId && selectedJobId !== 'all') {
      const found = jobsList.find(j => j.id === selectedJobId) ||
        allCandidateJobs.find(j => j.id === selectedJobId);
      if (found) {
        const normFound = normalizeJobTitle(found.title);
        targetJob = jobsList.find(j => normalizeJobTitle(j.title) === normFound) || found;
      }
    }

    // Common non-domain stop words that shouldn't falsely trigger relevance
    const GENERIC_STOP_WORDS = new Set([
      'and', 'for', 'the', 'with', 'from', 'in', 'at', 'on', 'of', 'by', 'to',
      'senior', 'junior', 'lead', 'fresher', 'experienced',
      'engineer', 'developer', 'executive', 'manager', 'officer', 'specialist',
      'associate', 'trainee', 'intern', 'role', 'staff', 'job', 'services', 'service',
      'solutions', 'expert', 'consultant', 'analyst', 'professional', 'team', 'person',
      'year', 'years', 'yr', 'yrs', 'month', 'months', 'exp', 'experience',
      'advisor', 'agent', 'student', 'india', 'chennai', 'bangalore', 'hyderabad', 'mumbai', 'delhi', 'pune',
      'remote', 'hybrid', 'onsite'
    ]);

    // 1. Core title keywords (domain distinguishing terms, e.g. "aws", "cyber", "security" or "insurance", "sales")
    const coreTitleKeywords = targetJob.title
      .toLowerCase()
      .replace(/[^a-z0-9+# ]/g, ' ')
      .split(/\s+/)
      .filter((w: string) => w.length > 2 && !GENERIC_STOP_WORDS.has(w));

    // 2. Job required skills (from explicit skills list)
    const explicitSkills = parseSkillsClean(targetJob.skills);

    // 3. Extract domain keywords from job field & description
    const jobField = (targetJob.field || '').toLowerCase().trim();
    const jobDescText = (targetJob.description || '').toLowerCase();

    // Domain detection flags
    const isInsuranceJob =
      jobField.includes('insurance') ||
      targetJob.title.toLowerCase().includes('insurance') ||
      jobDescText.includes('insurance') ||
      jobDescText.includes('underwriting') ||
      jobDescText.includes('bancassurance') ||
      jobDescText.includes('policy administration');

    const isTechJob =
      jobField.includes('it') ||
      jobField.includes('technology') ||
      jobField.includes('software') ||
      jobField.includes('cyber') ||
      jobField.includes('cloud') ||
      targetJob.title.toLowerCase().includes('developer') ||
      targetJob.title.toLowerCase().includes('engineer') ||
      targetJob.title.toLowerCase().includes('programmer') ||
      targetJob.title.toLowerCase().includes('security') ||
      targetJob.title.toLowerCase().includes('aws');

    const isHealthcareJob =
      jobField.includes('health') ||
      jobField.includes('medical') ||
      jobField.includes('pharma') ||
      targetJob.title.toLowerCase().includes('nurse') ||
      targetJob.title.toLowerCase().includes('doctor');

    const isCivilMechanicalJob =
      jobField.includes('civil') ||
      jobField.includes('mechanical') ||
      targetJob.title.toLowerCase().includes('civil') ||
      targetJob.title.toLowerCase().includes('mechanical') ||
      targetJob.title.toLowerCase().includes('autocad');

    const domainKeywords: string[] = [];
    if (jobField && !GENERIC_STOP_WORDS.has(jobField)) {
      domainKeywords.push(jobField);
    }
    if (isInsuranceJob) {
      domainKeywords.push('insurance', 'policy', 'underwriting', 'claims', 'bancassurance');
    }

    const jobExpNum = parseExpYears(targetJob.experience);
    const jobLocationLower = cleanLocation(targetJob.location || '').toLowerCase();

    // 4. Find all candidates who have ALREADY directly applied to this employer's requirements
    const reqIds = requirements.map(r => r.id);
    const appliedApps = await prisma.candidateApplication.findMany({
      where: { requirementId: { in: reqIds } },
      select: { candidateAccountId: true }
    });
    const appliedCandidateIds = new Set(appliedApps.map(a => a.candidateAccountId));

    // 5. Query candidate pool from CandidateAccount
    // Pre-query domain-specific candidates across entire database to ensure 100% relevant candidate retrieval
    let domainCandidateAccounts: any[] = [];
    if (isInsuranceJob) {
      domainCandidateAccounts = await prisma.candidateAccount.findMany({
        where: {
          id: { notIn: Array.from(appliedCandidateIds) },
          OR: [
            { headline: { contains: 'insurance', mode: 'insensitive' } },
            { summary: { contains: 'insurance', mode: 'insensitive' } },
            { skills: { contains: 'insurance', mode: 'insensitive' } },
            { currentRole: { contains: 'insurance', mode: 'insensitive' } },
            { currentCompany: { contains: 'insurance', mode: 'insensitive' } },
            { headline: { contains: 'underwriting', mode: 'insensitive' } },
            { skills: { contains: 'claims', mode: 'insensitive' } },
            { headline: { contains: 'bancassurance', mode: 'insensitive' } },
            { headline: { contains: 'wealth', mode: 'insensitive' } },
            { headline: { contains: 'mutual fund', mode: 'insensitive' } },
          ]
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          headline: true,
          summary: true,
          skills: true,
          experience: true,
          education: true,
          location: true,
          currentCompany: true,
          currentRole: true,
          expectedSalary: true,
          noticePeriod: true,
          atsScore: true,
          resumeUrl: true,
          portfolioUrl: true,
          portfolioSlug: true,
          githubUrl: true,
          linkedinUrl: true,
          updatedAt: true,
          createdAt: true,
        },
        take: 200,
        orderBy: { updatedAt: 'desc' }
      });
    } else if (coreTitleKeywords.some((kw: string) => ['aws', 'cyber', 'security', 'cloud', 'devops'].includes(kw))) {
      domainCandidateAccounts = await prisma.candidateAccount.findMany({
        where: {
          id: { notIn: Array.from(appliedCandidateIds) },
          OR: [
            { skills: { contains: 'aws', mode: 'insensitive' } },
            { skills: { contains: 'cyber', mode: 'insensitive' } },
            { skills: { contains: 'security', mode: 'insensitive' } },
            { headline: { contains: 'aws', mode: 'insensitive' } },
            { headline: { contains: 'cyber', mode: 'insensitive' } },
            { headline: { contains: 'security', mode: 'insensitive' } },
          ]
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          headline: true,
          summary: true,
          skills: true,
          experience: true,
          education: true,
          location: true,
          currentCompany: true,
          currentRole: true,
          expectedSalary: true,
          noticePeriod: true,
          atsScore: true,
          resumeUrl: true,
          portfolioUrl: true,
          portfolioSlug: true,
          githubUrl: true,
          linkedinUrl: true,
          updatedAt: true,
          createdAt: true,
        },
        take: 200,
        orderBy: { updatedAt: 'desc' }
      });
    }

    const candidateAccounts = await prisma.candidateAccount.findMany({
      where: {
        id: { notIn: Array.from(appliedCandidateIds) },
        profileVisible: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        headline: true,
        summary: true,
        skills: true,
        experience: true,
        education: true,
        location: true,
        currentCompany: true,
        currentRole: true,
        expectedSalary: true,
        noticePeriod: true,
        atsScore: true,
        resumeUrl: true,
        portfolioUrl: true,
        portfolioSlug: true,
        githubUrl: true,
        linkedinUrl: true,
        updatedAt: true,
        createdAt: true,
      },
      take: 800,
      orderBy: { updatedAt: 'desc' }
    });

    // Merge domain accounts with general pool
    const seenCandidateIds = new Set<string>();
    const poolCandidateAccounts: typeof candidateAccounts = [];
    [...domainCandidateAccounts, ...candidateAccounts].forEach(c => {
      if (!seenCandidateIds.has(c.id)) {
        seenCandidateIds.add(c.id);
        poolCandidateAccounts.push(c);
      }
    });

    // Also fetch CRM candidates to broaden the candidate pool
    const crmCandidates = await prisma.candidate.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        skills: true,
        experience: true,
        education: true,
        location: true,
        currentCompany: true,
        currentRole: true,
        resumeUrl: true,
        portfolioUrl: true,
        githubUrl: true,
        linkedinUrl: true,
        updatedAt: true,
      },
      take: 400,
      orderBy: { updatedAt: 'desc' }
    });

    // Evaluation Helper Function
    const evaluateCandidate = (c: any) => {
      const candidateSkills = parseSkillsClean(c.skills);
      const headlineRole = `${c.headline || ''} ${c.currentRole || ''} ${c.preferredRoles || ''}`.toLowerCase();
      const candEducation = (c.education || '').toLowerCase();
      const candSummary = (c.summary || '').toLowerCase();
      const candExperience = (c.experience || '').toLowerCase();
      const candFullText = `${headlineRole} ${candSummary} ${candExperience} ${candidateSkills.join(' ')}`.toLowerCase();

      // Technical Education Detection (B.Tech, B.E., M.Tech, MCA, BCA, CS, IT, etc.)
      const isTechnicalEducation =
        candEducation.includes('b.tech') ||
        candEducation.includes('btech') ||
        candEducation.includes('b.e.') ||
        candEducation.includes('m.tech') ||
        candEducation.includes('mtech') ||
        candEducation.includes('mca') ||
        candEducation.includes('bca') ||
        candEducation.includes('computer science') ||
        candEducation.includes('information technology') ||
        candEducation.includes('electronics') ||
        candEducation.includes('mechanical') ||
        candEducation.includes('civil') ||
        candEducation.includes('ai & ml') ||
        candEducation.includes('aiml') ||
        candEducation.includes('cybersecurity');

      // Technical Role or Generic Student Detection
      const isTechnicalRoleOrStudent =
        headlineRole.includes('software') ||
        headlineRole.includes('developer') ||
        headlineRole.includes('programmer') ||
        headlineRole.includes('coder') ||
        headlineRole.includes('full stack') ||
        headlineRole.includes('frontend') ||
        headlineRole.includes('backend') ||
        headlineRole.includes('qa') ||
        headlineRole.includes('tester') ||
        headlineRole.includes('test engineer') ||
        headlineRole.includes('cyber') ||
        headlineRole.includes('security') ||
        headlineRole.includes('soc') ||
        headlineRole.includes('data science') ||
        headlineRole.includes('data analyst') ||
        headlineRole.includes('hr executive') ||
        headlineRole.includes('talent acquisition') ||
        headlineRole.includes('student') ||
        headlineRole.includes('intern');

      // 1. DOMAIN PROTECTION
      if (isInsuranceJob) {
        // Must have verified insurance background or financial sales/advisory background
        const hasVerifiedInsuranceBackground =
          candFullText.includes('insurance') ||
          candFullText.includes('underwriting') ||
          candFullText.includes('bancassurance') ||
          candFullText.includes('claims processing') ||
          candFullText.includes('policy administration') ||
          candFullText.includes('irda') ||
          /\blic\b/i.test(candFullText) ||
          candFullText.includes('life insurance') ||
          candFullText.includes('health insurance') ||
          candFullText.includes('general insurance');

        // B.Tech / B.E. / Engineering students strictly REJECTED unless they have verified real insurance experience
        if (isTechnicalEducation && !hasVerifiedInsuranceBackground) {
          return null;
        }

        // Technical roles (Developers, QA testers, Cyber, Data Scientists, HR, or generic students) strictly REJECTED
        if (isTechnicalRoleOrStudent && !hasVerifiedInsuranceBackground) {
          return null;
        }

        // QA Tester or Developer with casual mention of "insurance" in testing summary is NOT an insurance advisor
        const isPureTechRole =
          headlineRole.includes('tester') ||
          headlineRole.includes('qa') ||
          headlineRole.includes('software') ||
          headlineRole.includes('developer') ||
          headlineRole.includes('coder') ||
          headlineRole.includes('architect') ||
          headlineRole.includes('devops');
        if (isPureTechRole && !headlineRole.includes('insurance') && !headlineRole.includes('advisor')) {
          return null;
        }

        // Exclude unrelated trades (Warehouse, Logistics, Supply Chain, Procurement, Mechanical, Civil, Site Engineer)
        const isUnrelatedTrade =
          headlineRole.includes('warehouse') ||
          headlineRole.includes('logistics') ||
          headlineRole.includes('supply chain') ||
          headlineRole.includes('procurement') ||
          headlineRole.includes('purchase') ||
          headlineRole.includes('mechanical') ||
          headlineRole.includes('civil') ||
          headlineRole.includes('construction') ||
          headlineRole.includes('site engineer') ||
          headlineRole.includes('manufacturing');
        if (isUnrelatedTrade && !headlineRole.includes('insurance')) {
          return null;
        }

        // Must have insurance or banking/financial advisory background
        const isInsuranceRelevant =
          hasVerifiedInsuranceBackground ||
          candFullText.includes('financial advisor') ||
          candFullText.includes('wealth management') ||
          candFullText.includes('mutual fund') ||
          candFullText.includes('agency manager') ||
          (candFullText.includes('sales') && (candEducation.includes('b.com') || candEducation.includes('bba') || candEducation.includes('mba')));

        if (!isInsuranceRelevant) {
          return null;
        }
      }

      if (isTechJob) {
        // If candidate is non-tech and has zero tech skills, reject from tech jobs
        if (!isTechnicalEducation && candidateSkills.length === 0) {
          return null;
        }
      }

      if (isHealthcareJob) {
        const hasHealthcare =
          candFullText.includes('hospital') ||
          candFullText.includes('medical') ||
          candFullText.includes('nurse') ||
          candFullText.includes('clinic') ||
          candFullText.includes('doctor') ||
          candFullText.includes('pharma') ||
          candFullText.includes('clinical');
        if (!hasHealthcare) return null;
      }

      if (isCivilMechanicalJob) {
        const hasCore =
          candFullText.includes('civil') ||
          candFullText.includes('mechanical') ||
          candFullText.includes('autocad') ||
          candFullText.includes('site engineer') ||
          candFullText.includes('structural') ||
          candFullText.includes('construction') ||
          candFullText.includes('cad');
        if (!hasCore) return null;
      }

      // 2. Skill matches (Exact or clean substring of length >= 3)
      const matchedSkills: string[] = [];
      explicitSkills.forEach((js: string) => {
        if (!js || js.length < 3) return;
        const jsLower = js.toLowerCase();
        const matched = candidateSkills.some(cs => {
          if (!cs || cs.length < 3) return false;
          const csLower = cs.toLowerCase();
          return csLower === jsLower || csLower.includes(jsLower) || jsLower.includes(csLower);
        });
        if (matched || (candFullText.includes(jsLower) && !candEducation.includes(jsLower))) {
          matchedSkills.push(js);
        }
      });

      // 3. Core title keyword matches
      const matchedTitleKws: string[] = [];
      coreTitleKeywords.forEach((kw: string) => {
        if (!kw || kw.length < 3) return;
        const kwLower = kw.toLowerCase();
        if (headlineRole.includes(kwLower) || candidateSkills.some(cs => cs.toLowerCase().includes(kwLower))) {
          matchedTitleKws.push(kw);
        }
      });

      // 4. Domain keyword matches
      const matchedDomainKws: string[] = [];
      domainKeywords.forEach(dk => {
        if (candFullText.includes(dk)) {
          matchedDomainKws.push(dk);
        }
      });

      // STRICT RELEVANCE GATE:
      if (isInsuranceJob) {
        if (matchedSkills.length === 0 && matchedTitleKws.length === 0 && matchedDomainKws.length === 0) {
          return null; // Reject!
        }
      } else if (isTechJob) {
        // Must match at least 1 explicit skill OR at least 1 core title keyword!
        if (matchedSkills.length === 0 && matchedTitleKws.length === 0) {
          return null; // Reject generic students or non-specialists!
        }
      } else {
        if (matchedSkills.length === 0 && matchedTitleKws.length === 0 && matchedDomainKws.length === 0) {
          return null; // Reject!
        }
      }

      // Calculate high-fidelity match score (50% - 99%)
      let skillScore = 0;
      if (explicitSkills.length > 0) {
        const ratio = matchedSkills.length / Math.min(4, explicitSkills.length);
        skillScore = Math.min(55, Math.round(ratio * 55));
      } else if (matchedDomainKws.length > 0) {
        skillScore = 35;
      }

      let titleScore = 0;
      if (coreTitleKeywords.length > 0) {
        const ratio = matchedTitleKws.length / Math.min(3, coreTitleKeywords.length);
        titleScore = Math.min(25, Math.round(ratio * 25));
      } else if (matchedSkills.length > 0) {
        titleScore = 15;
      }

      // Experience alignment (0 - 10 points)
      const candExpNum = parseExpYears(c.experience);
      let expScore = 5;
      if (jobExpNum === 0 && candExpNum === 0) {
        expScore = 10;
      } else if (jobExpNum > 0 && candExpNum > 0) {
        const diff = Math.abs(jobExpNum - candExpNum);
        expScore = diff <= 1 ? 10 : (diff <= 2 ? 7 : 4);
      }

      // Location alignment (0 - 5 points)
      const candCleanLocation = cleanLocation(c.location);
      const candLocationLower = candCleanLocation.toLowerCase();
      const locScore = (jobLocationLower && candLocationLower.includes(jobLocationLower.split(',')[0].trim())) ? 5 : 2;

      // ATS Boost (0 - 5 points)
      const atsScoreVal = c.atsScore ? Number(c.atsScore) : (c.resumeUrl ? 88 : 78);
      const atsBoost = atsScoreVal >= 90 ? 5 : 3;

      const totalMatch = Math.min(99, Math.max(50, skillScore + titleScore + expScore + locScore + atsBoost));

      // Determine genuine matched skills to display (never fake skills)
      let displayMatchingSkills: string[] = [];
      if (matchedSkills.length > 0) {
        displayMatchingSkills = matchedSkills;
      } else if (matchedTitleKws.length > 0) {
        displayMatchingSkills = matchedTitleKws;
      } else if (matchedDomainKws.length > 0) {
        displayMatchingSkills = matchedDomainKws;
      } else {
        displayMatchingSkills = ['Domain Match'];
      }

      let totalExpDisplay = 'Fresher';
      if (candExpNum > 0) {
        totalExpDisplay = candExpNum === 1 ? '1 Year' : `${candExpNum} Years`;
      } else if (c.experience) {
        totalExpDisplay = cleanExperience(c.experience) || 'Fresher';
      }

      return {
        candidateSkills,
        displayMatchingSkills,
        totalMatch,
        atsScoreVal,
        candCleanLocation,
        candCleanEducation: cleanEducation(c.education),
        totalExpDisplay,
      };
    };

    // 6. Build Matched Pool
    const matchedPool: any[] = [];
    const seenEmails = new Set<string>();

    poolCandidateAccounts.forEach((c) => {
      const emailLower = (c.email || '').toLowerCase().trim();
      if (seenEmails.has(emailLower)) return;

      const evaluation = evaluateCandidate(c);
      if (!evaluation) return; // Excluded by strict relevance gate!

      seenEmails.add(emailLower);

      matchedPool.push({
        id: c.id,
        source: 'portal',
        name: c.name,
        email: c.email,
        phone: c.phone,
        location: evaluation.candCleanLocation,
        currentRole: c.currentRole || c.headline || 'Professional',
        currentCompany: c.currentCompany || (evaluation.totalExpDisplay === 'Fresher' ? 'Fresher' : 'Not specified'),
        totalExperience: evaluation.totalExpDisplay,
        skills: evaluation.candidateSkills,
        matchingSkills: evaluation.displayMatchingSkills,
        matchScore: evaluation.totalMatch,
        profileScore: `${evaluation.atsScoreVal}/100`,
        scoreNumber: evaluation.atsScoreVal,
        resumeUrl: c.resumeUrl || null,
        portfolioUrl: c.portfolioUrl || (c.portfolioSlug ? `/portfolio/${c.portfolioSlug}` : null),
        portfolioSlug: c.portfolioSlug || null,
        githubUrl: c.githubUrl || null,
        linkedinUrl: c.linkedinUrl || null,
        education: evaluation.candCleanEducation,
        noticePeriod: c.noticePeriod || 'Immediate',
        updatedAt: c.updatedAt,
      });
    });

    crmCandidates.forEach((c) => {
      const emailLower = (c.email || '').toLowerCase().trim();
      if (seenEmails.has(emailLower)) return;

      const evaluation = evaluateCandidate(c);
      if (!evaluation) return; // Excluded by strict relevance gate!

      seenEmails.add(emailLower);

      matchedPool.push({
        id: `crm-${c.id}`,
        source: 'crm',
        name: c.name,
        email: c.email,
        phone: c.phone,
        location: evaluation.candCleanLocation,
        currentRole: c.currentRole || 'Professional',
        currentCompany: c.currentCompany || (evaluation.totalExpDisplay === 'Fresher' ? 'Fresher' : 'Not specified'),
        totalExperience: evaluation.totalExpDisplay,
        skills: evaluation.candidateSkills,
        matchingSkills: evaluation.displayMatchingSkills,
        matchScore: evaluation.totalMatch,
        profileScore: `${evaluation.atsScoreVal}/100`,
        scoreNumber: evaluation.atsScoreVal,
        resumeUrl: c.resumeUrl || null,
        portfolioUrl: c.portfolioUrl || null,
        portfolioSlug: null,
        githubUrl: c.githubUrl || null,
        linkedinUrl: c.linkedinUrl || null,
        education: evaluation.candCleanEducation,
        noticePeriod: 'Immediate',
        updatedAt: c.updatedAt,
      });
    });

    // 7. Sort by highest Match Score
    matchedPool.sort((a, b) => b.matchScore - a.matchScore || b.scoreNumber - a.scoreNumber);

    // Apply search query filter if user typed in search bar
    let filtered = matchedPool;
    if (searchQuery) {
      filtered = filtered.filter(c =>
        c.name.toLowerCase().includes(searchQuery) ||
        c.email.toLowerCase().includes(searchQuery) ||
        c.skills.some((s: string) => s.toLowerCase().includes(searchQuery)) ||
        c.currentRole.toLowerCase().includes(searchQuery) ||
        c.location.toLowerCase().includes(searchQuery)
      );
    }

    if (filterExp) {
      if (filterExp === 'fresher') {
        filtered = filtered.filter(c => c.totalExperience.toLowerCase().includes('fresher') || c.totalExperience === '0');
      } else if (filterExp === 'experienced') {
        filtered = filtered.filter(c => !c.totalExperience.toLowerCase().includes('fresher') && c.totalExperience !== '0');
      }
    }

    // 8. Enforce exact Package CV Views Quota limit (e.g. 40 CVs, 100 CVs, etc.)
    const finalCandidates = filtered.slice(0, cvQuota);

    return NextResponse.json({
      success: true,
      planName,
      cvQuota,
      cvUsed,
      cvRemaining: Math.max(0, cvQuota - cvUsed),
      selectedJob: targetJob,
      jobs: jobsList,
      totalMatchedInPool: matchedPool.length,
      candidatesCount: finalCandidates.length,
      candidates: finalCandidates
    });
  } catch (error: any) {
    console.error('[AI Matched Candidates Error]:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch AI-matched candidates' }, { status: 500 });
  }
}
