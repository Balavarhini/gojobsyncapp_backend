import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const employerId = await getEmployerId(req);
  if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const field = searchParams.get('field') || '';
  const location = searchParams.get('location') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const showSavedOnly = searchParams.get('showSavedOnly') === 'true';
  const limit = 20;
  const skip = (page - 1) * limit;

  const experienceFilter = searchParams.get('experienceFilter') || '';
  const employmentType = searchParams.get('employmentType') || '';
  const education = searchParams.get('education') || '';
  const relocate = searchParams.get('relocate') || '';
  const noticePeriod = searchParams.get('noticePeriod') || '';
  const gender = searchParams.get('gender') || '';

  const andConditions: Record<string, unknown>[] = [];

  if (search) {
    const fields = ['name', 'email', 'headline', 'skills', 'currentRole', 'preferredRoles'];
    
    if (search.includes(' OR ') || search.includes(' AND ') || search.includes(' NOT ')) {
       const orParts = search.split(/\s+OR\s+/i);
       const orConditions = orParts.map(part => {
           const andParts = part.split(/\s+AND\s+/i);
           const andConditionsList = andParts.map(term => {
               const isNot = term.trim().toUpperCase().startsWith('NOT ');
               const actualTerm = isNot ? term.trim().substring(4).trim() : term.trim();
               const cleanTerm = actualTerm.replace(/^"|"$/g, '');
               
               const fieldConditions = fields.map(f => ({
                   [f]: { contains: cleanTerm, mode: 'insensitive' }
               }));
               
               if (isNot) {
                   return { NOT: { OR: fieldConditions } };
               } else {
                   return { OR: fieldConditions };
               }
           });
           
           return andConditionsList.length > 1 ? { AND: andConditionsList } : andConditionsList[0];
       });
       
       andConditions.push({ OR: orConditions });
    } else {
      andConditions.push({
        OR: fields.map(f => ({ [f]: { contains: search, mode: 'insensitive' } }))
      });
    }
  }

  if (field) {
    // field may be a comma-separated list of keywords
    const keywords = field.split(',').map(k => k.trim()).filter(Boolean);
    const keywordConditions = keywords.flatMap(kw => [
      { preferredRoles: { contains: kw } },
      { skills: { contains: kw } },
      { headline: { contains: kw } },
      { currentRole: { contains: kw } },
    ]);
    if (keywordConditions.length > 0) {
      andConditions.push({ OR: keywordConditions });
    }
  }

  if (location) {
    andConditions.push({ location: { contains: location } });
  }

  const appliedParam = searchParams.get('applied') === 'true';
  let appliedIdsSet = new Set<string>();
  const appliedJobsMap = new Map<string, string[]>();
  
  // Fetch employer to link to Client and find JobRequirements
  const employer = await prisma.employer.findUnique({ where: { id: employerId } });
  if (employer) {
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
      select: { id: true }
    });
    const reqIds = requirements.map(r => r.id);
    
    const applications = await prisma.candidateApplication.findMany({
      where: { requirementId: { in: reqIds } },
      select: { candidateAccountId: true, requirement: { select: { title: true } } }
    });
    
    applications.forEach(a => {
      if (a.requirement) {
        if (!appliedJobsMap.has(a.candidateAccountId)) {
          appliedJobsMap.set(a.candidateAccountId, []);
        }
        appliedJobsMap.get(a.candidateAccountId)!.push(a.requirement.title);
      }
    });
    
    appliedIdsSet = new Set(appliedJobsMap.keys());
  }

  // FORCE applied only
  if (appliedIdsSet.size > 0) {
    andConditions.push({ id: { in: Array.from(appliedIdsSet) } });
  } else {
    // If no one applied, return zero candidates
    andConditions.push({ id: { in: [] } });
  }

  const salary = searchParams.get('salary') || '';
  if (salary) {
    // Always match the exact dropdown range string (new candidates)
    const salaryOrConditions: Record<string, unknown>[] = [
      { expectedSalary: { contains: salary } },
    ];

    // Parse range like "2 - 5 LPA" or "25+ LPA" to also match old free-text values
    const rangeMatch = salary.match(/^(\d+)\s*-\s*(\d+)/);
    const plusMatch = salary.match(/^(\d+)\+/);

    if (rangeMatch) {
      const min = parseInt(rangeMatch[1]);
      const max = parseInt(rangeMatch[2]);
      // For each integer in [min, max], add free-text fallback conditions
      for (let i = min; i <= max; i++) {
        salaryOrConditions.push({ expectedSalary: { equals: i.toString() } });
        salaryOrConditions.push({ expectedSalary: { contains: `${i} LPA` } });
        salaryOrConditions.push({ expectedSalary: { contains: `₹${i}` } });
        salaryOrConditions.push({ expectedSalary: { contains: `${i}L` } });
      }
    } else if (plusMatch) {
      const min = parseInt(plusMatch[1]);
      salaryOrConditions.push({ expectedSalary: { contains: `${min}+` } });
      salaryOrConditions.push({ expectedSalary: { contains: `${min} LPA` } });
      salaryOrConditions.push({ expectedSalary: { equals: min.toString() } });
    }

    andConditions.push({ OR: salaryOrConditions });
  }

  const where: Record<string, unknown> = {};
  
  if (experienceFilter) {
    if (experienceFilter === 'fresher') {
      andConditions.push({
        OR: [
          { experience: null },
          { experience: '' },
          { experience: { equals: '0' } },
          { experience: { contains: 'fresher', mode: 'insensitive' } },
          { experience: { contains: 'none', mode: 'insensitive' } },
        ]
      });
    } else if (experienceFilter === 'experience') {
      andConditions.push({
        AND: [
          { experience: { not: null } },
          { experience: { not: '' } },
          { experience: { not: '0' } },
          { NOT: { experience: { contains: 'fresher', mode: 'insensitive' } } },
          { NOT: { experience: { contains: 'none', mode: 'insensitive' } } },
        ]
      });
    }
  }

  if (employmentType) {
    andConditions.push({ employmentType: { contains: employmentType, mode: 'insensitive' } });
  }

  if (education) {
    andConditions.push({ education: { contains: education, mode: 'insensitive' } });
  }

  if (relocate === 'yes' || relocate === 'true') {
    andConditions.push({ willingToRelocate: true });
  } else if (relocate === 'no' || relocate === 'false') {
    andConditions.push({ willingToRelocate: false });
  }

  if (noticePeriod) {
    andConditions.push({ noticePeriod: { contains: noticePeriod, mode: 'insensitive' } });
  }

  if (gender) {
    andConditions.push({ gender: { equals: gender, mode: 'insensitive' } });
  }

  // Fetch saved candidates first for filtering and tagging
  const savedCandidates = await prisma.employerSavedCandidate.findMany({
    where: { employerId },
    select: { candidateAccountId: true }
  });
  const savedIds = new Set(savedCandidates.map(sc => sc.candidateAccountId));

  if (showSavedOnly) {
    if (savedIds.size > 0) {
      andConditions.push({ id: { in: Array.from(savedIds) } });
    } else {
      andConditions.push({ id: { in: [] } }); // No saved candidates, force zero results
    }
  }

  if (andConditions.length > 0) {
    where.AND = andConditions;
  }

  const [candidates, total] = await Promise.all([
    prisma.candidateAccount.findMany({
      where,
      select: {
        id: true, name: true, email: true, phone: true,
        headline: true, skills: true, experience: true,
        education: true, location: true, currentCompany: true,
        currentRole: true, expectedSalary: true, preferredRoles: true,
        createdAt: true, languages: true, resumeUrl: true,
        lastLoginAt: true, employmentType: true, willingToRelocate: true, noticePeriod: true
      },
      orderBy: [
        { lastLoginAt: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' }
      ],
      skip,
      take: limit,
    }),
    prisma.candidateAccount.count({ where })
  ]);

  const formattedCandidates = candidates.map(c => ({
    ...c,
    isSaved: savedIds.has(c.id),
    hasApplied: appliedIdsSet.has(c.id),
    appliedJobs: appliedJobsMap.get(c.id) || []
  }));

  return NextResponse.json({
    candidates: formattedCandidates,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}

