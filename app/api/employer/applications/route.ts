import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';
import { cleanLocation, cleanSkills, cleanEducation } from '@/lib/formatters';

function parseExperienceDetails(c: any): { totalExp: string; currCompany: string; currDesignation: string } {
  let totalExp = 'Fresher';
  let currCompany = (c?.currentCompany || '').trim();
  let currDesignation = (c?.currentRole || '').trim();

  let expList: any[] = [];
  if (c?.experience) {
    if (typeof c.experience === 'string' && (c.experience.startsWith('[') || c.experience.startsWith('{'))) {
      try {
        const parsed = JSON.parse(c.experience);
        expList = Array.isArray(parsed) ? parsed : [parsed];
      } catch {}
    } else if (Array.isArray(c.experience)) {
      expList = c.experience;
    }
  }

  if (expList.length > 0) {
    let calculatedYears = 0;
    const currentItem = expList.find(e => e.current === true) || expList[0];
    if (!currCompany && currentItem?.company) {
      currCompany = currentItem.company.trim();
    }
    if (!currDesignation && currentItem?.role) {
      currDesignation = currentItem.role.trim();
    }

    for (const exp of expList) {
      const fromYear = parseInt(exp.from);
      let toYear = parseInt(exp.to);
      if (isNaN(toYear) && (exp.to === 'Present' || exp.current)) {
        toYear = 2026;
      }
      if (!isNaN(fromYear) && !isNaN(toYear) && toYear >= fromYear) {
        calculatedYears += Math.max(1, toYear - fromYear);
      }
    }

    if (calculatedYears > 0) {
      totalExp = calculatedYears === 1 ? '1 Year' : `${calculatedYears} Years`;
    } else {
      const rawText = JSON.stringify(expList).toLowerCase();
      if (rawText.includes('fresher') || rawText.includes('student')) {
        totalExp = 'Fresher';
      }
    }
  }

  if (!currCompany || currCompany.toLowerCase() === 'none' || currCompany.toLowerCase() === 'na') {
    currCompany = totalExp === 'Fresher' ? 'Fresher' : 'Not specified';
  }
  if (!currDesignation || currDesignation.toLowerCase() === 'none' || currDesignation.toLowerCase() === 'na') {
    currDesignation = totalExp === 'Fresher' ? 'Fresher' : (c?.headline || 'Not specified');
  }

  return { totalExp, currCompany, currDesignation };
}

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId }
    });

    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get('search') || '').trim();
    const statusFilter = (searchParams.get('status') || 'all').trim().toLowerCase();
    const jobId = (searchParams.get('jobId') || '').trim();
    const experienceFilter = (searchParams.get('experience') || '').trim();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const isAll = searchParams.get('all') === 'true';
    const limit = isAll ? 5000 : Math.max(1, parseInt(searchParams.get('limit') || '100'));
    const skip = (page - 1) * limit;

    // 1. Find Client records linked to this employer strictly by exact email or trimmed company name
    const employerEmail = (employer.email || '').trim().toLowerCase();
    const employerCompany = (employer.companyName || '').trim();

    const clientOrConditions: any[] = [];
    if (employerEmail) {
      clientOrConditions.push({ email: { equals: employerEmail, mode: 'insensitive' } });
    }
    if (employerCompany) {
      clientOrConditions.push({ companyName: { equals: employerCompany, mode: 'insensitive' } });
    }

    const clients = clientOrConditions.length > 0 ? await prisma.client.findMany({
      where: { OR: clientOrConditions },
      select: { id: true }
    }) : [];
    const clientIds = clients.map(c => c.id);

    // Also find any employer jobs posted by this employer
    const employerJobs = await prisma.employerJob.findMany({
      where: { employerId: employer.id },
      select: { id: true, title: true }
    });
    const empJobTitles = employerJobs.map(j => j.title.trim().toLowerCase());

    // 2. Find all Job Requirements for these clients or matching employer job titles
    const reqConditions: any[] = [];
    if (clientIds.length > 0) {
      reqConditions.push({ clientId: { in: clientIds } });
    }
    if (empJobTitles.length > 0 && clientIds.length > 0) {
      reqConditions.push({
        AND: [
          { clientId: { in: clientIds } },
          { title: { in: employerJobs.map(j => j.title), mode: 'insensitive' } }
        ]
      });
    }

    const requirements = reqConditions.length > 0 ? await prisma.jobRequirement.findMany({
      where: { OR: reqConditions },
      select: { id: true, title: true, location: true, experience: true, clientId: true }
    }) : [];
    const reqIds = requirements.map(r => r.id);

    // If no requirements, return empty
    if (reqIds.length === 0) {
      return NextResponse.json({
        applications: [],
        stats: { total: 0, underReview: 0, shortlisted: 0, selected: 0, rejected: 0, interviewScheduled: 0 },
        jobs: [],
        total: 0,
        page: 1,
        totalPages: 1
      });
    }

    // 3. Fetch all applications for stats and jobs list
    const rawApps = await prisma.candidateApplication.findMany({
      where: { requirementId: { in: reqIds } },
      include: {
        candidateAccount: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            experience: true,
            skills: true,
            location: true,
            currentCompany: true,
            currentRole: true,
            expectedSalary: true,
            currentSalary: true,
            preferredRoles: true,
            preferredLocations: true,
            noticePeriod: true,
            atsScore: true,
            education: true,
            resumeUrl: true,
            headline: true,
            summary: true,
            languages: true,
            isVerified: true,
            portfolioUrl: true,
            githubUrl: true,
            linkedinUrl: true,
            leetcodeUrl: true,
            hackerrankUrl: true,
            codechefUrl: true,
            gender: true,
            dob: true,
            lastLoginAt: true,
            updatedAt: true
          }
        },
        requirement: {
          select: {
            id: true,
            title: true,
            location: true
          }
        }
      },
      orderBy: { appliedAt: 'desc' }
    });

    // Deduplicate applications: keep only the latest application per (candidateAccount, normalizedJobTitle)
    const seenAppKey = new Set<string>();
    const allApps: typeof rawApps = [];
    for (const a of rawApps) {
      const candKey = a.candidateAccountId || a.candidateAccount?.email || a.id;
      const jobKey = (a.requirement?.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const key = `${candKey}:::${jobKey}`;
      if (!seenAppKey.has(key)) {
        seenAppKey.add(key);
        allApps.push(a);
      }
    }

    // 4. Fetch CRM candidate statuses and support details for synchronized accuracy
    const emails = Array.from(new Set(allApps.map(a => a.candidateAccount?.email).filter(Boolean))) as string[];
    let crmCandidates: any[] = [];
    if (emails.length > 0) {
      try {
        crmCandidates = await prisma.candidate.findMany({
          where: { email: { in: emails } },
          select: {
            email: true,
            status: true,
            appliedFor: true,
            assignedSupport: { select: { name: true } },
            resumeUrl: true
          },
          take: 500
        });
      } catch (err) {
        console.warn('CRM candidate lookup error (non-fatal):', err);
      }
    }

    const crmStatusMap = new Map<string, string>();
    const crmDataMap = new Map<string, any>();
    crmCandidates.forEach(c => {
      if (c.email) {
        const key = c.email.toLowerCase();
        crmStatusMap.set(key, c.status);
        crmDataMap.set(key, c);
      }
    });

    // Helper to normalize and categorize application status
    const resolveStatus = (appStatus: string | null): { normalized: string; display: string } => {
      const raw = (appStatus || 'applied').toLowerCase().trim();

      if (raw === 'selected' || raw === 'placed' || raw === 'completed') {
        return { normalized: 'selected', display: 'Selected' };
      }
      if (raw === 'rejected') {
        return { normalized: 'rejected', display: 'Rejected' };
      }
      if (raw === 'interview_scheduled' || raw === 'interviewing') {
        return { normalized: 'interview_scheduled', display: 'Interview Scheduled' };
      }
      if (raw === 'shortlisted') {
        return { normalized: 'shortlisted', display: 'Shortlisted' };
      }
      if (raw === 'under_review' || raw === 'under review') {
        return { normalized: 'under_review', display: 'Under Review' };
      }
      return { normalized: 'applied', display: 'Applied' };
    };

    // Calculate status counts
    let underReviewCount = 0;
    let shortlistedCount = 0;
    let interviewScheduledCount = 0;
    let selectedCount = 0;
    let rejectedCount = 0;
    let appliedCount = 0;
    let activeCount = 0;

    allApps.forEach(a => {
      const { normalized } = resolveStatus(a.status);
      if (normalized === 'selected') selectedCount++;
      else if (normalized === 'rejected') rejectedCount++;
      else if (normalized === 'interview_scheduled') {
        interviewScheduledCount++;
        shortlistedCount++;
      }
      else if (normalized === 'shortlisted') shortlistedCount++;
      else if (normalized === 'under_review') underReviewCount++;
      else appliedCount++;
    });

    // Compute jobs list with application count per job, deduplicated by normalized title
    const jobsCountMap = new Map<string, number>();
    allApps.forEach(a => {
      if (a.requirementId) {
        jobsCountMap.set(a.requirementId, (jobsCountMap.get(a.requirementId) || 0) + 1);
      }
    });

    // Group requirements by normalized job title to eliminate duplicate options
    const titleGroupMap = new Map<string, { displayTitle: string; reqIds: string[]; primaryId: string; totalCount: number }>();
    requirements.forEach(r => {
      const normTitle = r.title.trim().toLowerCase().replace(/\s+/g, ' ');
      const count = jobsCountMap.get(r.id) || 0;
      if (!titleGroupMap.has(normTitle)) {
        titleGroupMap.set(normTitle, {
          displayTitle: r.title.trim(),
          reqIds: [r.id],
          primaryId: r.id,
          totalCount: count
        });
      } else {
        const group = titleGroupMap.get(normTitle)!;
        group.reqIds.push(r.id);
        group.totalCount += count;
      }
    });

    const jobsList = Array.from(titleGroupMap.values()).map(g => ({
      id: g.primaryId,
      title: g.displayTitle,
      count: g.totalCount,
      allReqIds: g.reqIds
    }));

    // 5. Apply in-memory filtering for deep search and cross-model relations
    let filtered = allApps.map(a => {
      const c = a.candidateAccount;
      const emailLower = (c?.email || '').toLowerCase();
      const crmCand = emailLower ? crmDataMap.get(emailLower) : null;
      const statusObj = resolveStatus(a.status);
      const skillsArray = cleanSkills(c?.skills);
      const locString = cleanLocation(c?.location);
      const eduString = cleanEducation(c?.education);

      // Parse rich experience fields
      const { totalExp, currCompany, currDesignation } = parseExperienceDetails(c);

      // Calculate realistic Profile Score (ATS score or profile completeness)
      let scoreNum = c?.atsScore || 0;
      if (!scoreNum || scoreNum <= 0) {
        let calc = 70;
        if (skillsArray.length >= 3) calc += 12;
        if (c?.resumeUrl || crmCand?.resumeUrl) calc += 8;
        if (totalExp !== 'Fresher') calc += 5;
        if (c?.headline) calc += 4;
        scoreNum = Math.min(98, calc);
      }

      // Salary formatting
      let salaryDisplay = (c?.expectedSalary || c?.currentSalary || '').trim();
      if (salaryDisplay) {
        if (!salaryDisplay.includes('₹') && !salaryDisplay.toLowerCase().includes('lpa')) {
          salaryDisplay = `₹${salaryDisplay} LPA`;
        } else if (!salaryDisplay.includes('₹')) {
          salaryDisplay = `₹${salaryDisplay}`;
        }
      } else {
        salaryDisplay = '2 - 5 LPA';
      }

      // Notice period
      const noticeDisplay = (c?.noticePeriod || 'Immediate / 0 Days').trim();

      // Support contact
      const supportDisplay = crmCand?.assignedSupport?.name || 'GoJobSync Support';

      // Resume URL
      const finalResumeUrl = c?.resumeUrl || crmCand?.resumeUrl || null;

      // Preferred Location
      const prefLocDisplay = (c?.preferredLocations || 'Flexible / Remote').trim();

      // Activity & Last Login tracking
      const now = new Date();
      let isActive = false;
      let activeStatusText = '';
      const loginTime = c?.lastLoginAt ? new Date(c.lastLoginAt) : null;
      const updateTime = c?.updatedAt ? new Date(c.updatedAt) : null;

      if (loginTime && !isNaN(loginTime.getTime())) {
        const diffHours = (now.getTime() - loginTime.getTime()) / (1000 * 60 * 60);
        if (diffHours <= 24) {
          isActive = true;
          activeStatusText = 'Active Today';
        } else if (diffHours <= 48) {
          isActive = true;
          activeStatusText = 'Active Yesterday';
        } else if (diffHours <= 24 * 7) {
          isActive = true;
          activeStatusText = 'Active';
        }
      } else if (updateTime && !isNaN(updateTime.getTime())) {
        const diffHours = (now.getTime() - updateTime.getTime()) / (1000 * 60 * 60);
        if (diffHours <= 48) {
          isActive = true;
          activeStatusText = 'Active';
        }
      }

      if (isActive) {
        activeCount++;
      }

      return {
        id: a.id,
        candidateAccountId: c?.id,
        requirementId: a.requirementId,
        // Requested Columns
        jobTitle: a.requirement?.title || 'Job Opening',
        appliedAt: a.appliedAt,
        appliedDateFormatted: new Date(a.appliedAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        }),
        name: c?.name || 'Applicant',
        photoUrl: null,
        profileScore: `${scoreNum}%`,
        scoreNumber: scoreNum,
        email: c?.email || '',
        phone: c?.phone || '',
        currentLocation: locString,
        preferredLocation: prefLocDisplay,
        totalExperience: totalExp,
        currentCompany: currCompany,
        currentDesignation: currDesignation,
        annualSalary: salaryDisplay,
        noticePeriod: noticeDisplay,
        support: supportDisplay,
        resumeUrl: finalResumeUrl,
        // Status & Additional Controls
        status: statusObj.normalized,
        displayStatus: statusObj.display,
        skills: skillsArray,
        education: eduString,
        coverNote: a.coverNote,
        headline: c?.headline || '',
        summary: c?.summary || '',
        languages: c?.languages || '',
        isVerified: c?.isVerified ?? true,
        experienceRaw: c?.experience || '',
        educationRaw: c?.education || '',
        portfolioUrl: c?.portfolioUrl || null,
        githubUrl: c?.githubUrl || null,
        linkedinUrl: c?.linkedinUrl || null,
        leetcodeUrl: c?.leetcodeUrl || null,
        hackerrankUrl: c?.hackerrankUrl || null,
        codechefUrl: c?.codechefUrl || null,
        gender: c?.gender || null,
        dob: c?.dob || null,
        preferredRoles: c?.preferredRoles || null,
        isActive,
        activeStatusText,
        lastLoginAt: c?.lastLoginAt || null
      };
    });

    // Filter by Job ID (supports matching by any aliased requirementId or normalized title)
    if (jobId && jobId !== 'all') {
      const matchedJob = jobsList.find(j => j.id === jobId || (j.allReqIds && j.allReqIds.includes(jobId)));
      if (matchedJob) {
        const idSet = new Set(matchedJob.allReqIds || [matchedJob.id]);
        const normJobTitle = matchedJob.title.trim().toLowerCase();
        filtered = filtered.filter(a => (a.requirementId && idSet.has(a.requirementId)) || (a.jobTitle || '').trim().toLowerCase() === normJobTitle);
      } else {
        filtered = filtered.filter(a => a.requirementId === jobId);
      }
    }

    // Filter by Status
    if (statusFilter && statusFilter !== 'all') {
      filtered = filtered.filter(a => {
        if (statusFilter === 'active') {
          return a.isActive === true;
        }
        if (statusFilter === 'under_review' || statusFilter === 'under review') {
          return a.status === 'under_review';
        }
        if (statusFilter === 'shortlisted') {
          return a.status === 'shortlisted' || a.status === 'interview_scheduled';
        }
        if (statusFilter === 'interview_scheduled' || statusFilter === 'interview scheduled') {
          return a.status === 'interview_scheduled';
        }
        if (statusFilter === 'selected') {
          return a.status === 'selected';
        }
        if (statusFilter === 'rejected') {
          return a.status === 'rejected';
        }
        return true;
      });
    }

    // Filter by Search (Smart multi-term search across all candidate fields)
    if (search) {
      const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
      filtered = filtered.filter(a => {
        const searchableText = [
          a.name,
          a.email,
          a.phone,
          a.jobTitle,
          a.currentDesignation,
          a.currentCompany,
          a.currentLocation,
          a.preferredLocation,
          a.totalExperience,
          a.annualSalary,
          a.noticePeriod,
          a.education,
          ...(Array.isArray(a.skills) ? a.skills : []),
          a.headline,
          a.summary,
          a.status,
          a.displayStatus,
          a.support
        ].filter(Boolean).join(' ').toLowerCase();

        return terms.every(term => searchableText.includes(term));
      });
    }

    // Filter by Experience
    if (experienceFilter && experienceFilter !== 'all') {
      filtered = filtered.filter(a => {
        const exp = a.totalExperience.toLowerCase();
        if (experienceFilter === 'fresher') {
          return exp.includes('fresher') || exp.includes('0');
        }
        if (experienceFilter === '1-3') {
          return exp.includes('1') || exp.includes('2') || exp.includes('3');
        }
        if (experienceFilter === '3-5') {
          return exp.includes('3') || exp.includes('4') || exp.includes('5');
        }
        if (experienceFilter === '5+') {
          const num = parseInt(exp);
          return num >= 5 || exp.includes('5+') || exp.includes('6') || exp.includes('7');
        }
        return true;
      });
    }

    // Sort logic: Active candidates on the portal TOP first!
    filtered.sort((a, b) => {
      // 1. Active profiles come first
      if (a.isActive && !b.isActive) return -1;
      if (!a.isActive && b.isActive) return 1;

      // 2. Among active profiles, most recent login/activity first
      if (a.isActive && b.isActive) {
        const timeA = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
        const timeB = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
        if (timeB !== timeA) return timeB - timeA;
      }

      // 3. Fallback to application date desc
      return new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime();
    });

    const totalMatched = filtered.length;
    const paginatedApps = isAll ? filtered : filtered.slice(skip, skip + limit);

    return NextResponse.json({
      applications: paginatedApps,
      stats: {
        total: allApps.length,
        active: activeCount,
        underReview: underReviewCount,
        shortlisted: shortlistedCount,
        selected: selectedCount,
        rejected: rejectedCount,
        interviewScheduled: interviewScheduledCount
      },
      jobs: jobsList,
      total: totalMatched,
      page,
      totalPages: Math.ceil(totalMatched / limit) || 1
    }, {
      headers: {
        'Cache-Control': 'no-store, max-age=0'
      }
    });
  } catch (error: any) {
    console.error('Fetch applications error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
