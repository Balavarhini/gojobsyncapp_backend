import { prisma } from './db';

// Extract significant keywords from job title, skills, field, and description
export function extractKeywords(jobTitle: string = '', jobSkills: string = '', jobField: string = '', jobDesc: string = ''): string[] {
  const keywords = new Set<string>();
  
  // Clean and split title
  const titleParts = (jobTitle || '').toLowerCase().split(/[\s,/\-_|()]+/);
  const stopWords = new Set([
    'and', 'for', 'the', 'with', 'from', 'in', 'at', 'on', 'of', 'by', 'to',
    'executive', 'manager', 'lead', 'senior', 'junior', 'fresher', 'experienced',
    'engineer', 'developer', 'associate', 'specialist', 'officer', 'staff', 'trainee',
    'intern', 'role', 'job', 'position', 'services', 'service', 'solutions', 'expert',
    'consultant', 'analyst', 'professional', 'person', 'team', 'member', 'work',
    'year', 'years', 'yr', 'yrs', 'month', 'months', 'exp', 'experience',
    'advisor', 'agent', 'student', 'india', 'remote', 'hybrid', 'onsite'
  ]);

  titleParts.forEach(p => {
    const clean = p.trim();
    if (clean.length > 2 && !stopWords.has(clean)) {
      keywords.add(clean);
    }
  });

  // Include jobField if meaningful
  if (jobField) {
    const cleanField = jobField.toLowerCase().trim();
    if (cleanField.length > 2 && !stopWords.has(cleanField)) {
      keywords.add(cleanField);
    }
  }

  // Parse explicit job skills
  try {
    const parsedSkills = typeof jobSkills === 'string' && (jobSkills.startsWith('[') || jobSkills.startsWith('{'))
      ? JSON.parse(jobSkills)
      : null;

    if (Array.isArray(parsedSkills)) {
      parsedSkills.forEach(skill => {
        if (typeof skill === 'string' && skill.trim().length > 1) {
          const clean = skill.toLowerCase().trim();
          if (!stopWords.has(clean)) keywords.add(clean);
        }
      });
    } else if (typeof jobSkills === 'string' && jobSkills.length > 0) {
      jobSkills.split(/[,;|]+/).forEach(s => {
        const clean = s.toLowerCase().trim();
        if (clean.length > 1 && !stopWords.has(clean)) keywords.add(clean);
      });
    }
  } catch {
    if (typeof jobSkills === 'string' && jobSkills.length > 0) {
      jobSkills.split(/[,;|]+/).forEach(s => {
        const clean = s.toLowerCase().trim();
        if (clean.length > 1 && !stopWords.has(clean)) keywords.add(clean);
      });
    }
  }

  return Array.from(keywords);
}

// Score a candidate against target keywords
export function calculateCandidateScore(candidate: any, targetKeywords: string[]): { score: number, matched: string[] } {
  const matched: string[] = [];

  if (!targetKeywords.length) return { score: 0, matched };

  // Core candidate text (skills, headline, current role, summary)
  let candidateText = '';
  candidateText += (candidate.headline || '').toLowerCase() + ' ';
  candidateText += (candidate.currentRole || '').toLowerCase() + ' ';
  candidateText += (candidate.preferredRoles || '').toLowerCase() + ' ';
  candidateText += (candidate.summary || '').toLowerCase() + ' ';
  candidateText += (candidate.experience || '').toLowerCase() + ' ';

  try {
    const parsedSkills = candidate.skills ? JSON.parse(candidate.skills) : [];
    if (Array.isArray(parsedSkills)) {
      candidateText += parsedSkills.join(' ').toLowerCase() + ' ';
    } else if (typeof candidate.skills === 'string') {
      candidateText += candidate.skills.toLowerCase() + ' ';
    }
  } catch {
    candidateText += (candidate.skills || '').toLowerCase() + ' ';
  }

  targetKeywords.forEach(kw => {
    const cleanKw = kw.trim().toLowerCase();
    if (cleanKw.length > 1 && candidateText.includes(cleanKw)) {
      matched.push(kw);
    }
  });

  if (matched.length === 0) {
    return { score: 0, matched: [] };
  }

  // Calculate ATS match score:
  // Proportion of matched keywords scaled to 55 - 98%
  const ratio = matched.length / targetKeywords.length;
  const score = Math.min(98, Math.max(55, Math.round(50 + (ratio * 48))));

  return { score, matched };
}

// Find top matching candidates for a specific job
export async function getTopMatchesForJob(jobId: string, limit: number = 20) {
  // 1. Fetch Job from EmployerJob, fallback to JobRequirement
  let jobTitle = '';
  let jobSkills = '';
  let employerId = '';
  let jobField = '';
  let jobDesc = '';

  const empJob = await prisma.employerJob.findUnique({ where: { id: jobId } });
  if (empJob) {
    jobTitle = empJob.title;
    jobSkills = empJob.skills;
    employerId = empJob.employerId;
    jobField = empJob.field;
    jobDesc = empJob.description;
  } else {
    const reqJob = await prisma.jobRequirement.findUnique({ where: { id: jobId } });
    if (reqJob) {
      jobTitle = reqJob.title;
      jobSkills = reqJob.skills;
      jobDesc = reqJob.description || '';
    } else {
      throw new Error('Job not found');
    }
  }

  const keywords = extractKeywords(jobTitle, jobSkills, jobField, jobDesc);
  if (keywords.length === 0) {
    return [];
  }

  // 2. Fetch candidates that this employer has already hired to exclude them
  let hiredCandidateIds: string[] = [];
  if (employerId) {
    try {
      const hiredRecords = await (prisma as any).employerHiredCandidate.findMany({
        where: { employerId },
        select: { candidateAccountId: true }
      });
      hiredCandidateIds = hiredRecords.map((r: any) => r.candidateAccountId).filter(Boolean);
    } catch {
      hiredCandidateIds = [];
    }
  }

  // 3. Query candidate accounts - NEVER query photoUrl here (large base64 images cause memory/socket timeouts)
  const allCandidates = await prisma.candidateAccount.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      skills: true,
      experience: true,
      education: true,
      headline: true,
      summary: true,
      location: true,
      currentRole: true,
      preferredRoles: true,
      currentCompany: true,
      expectedSalary: true,
    },
    where: {
      isVerified: true,
      ...(hiredCandidateIds.length > 0 ? { id: { notIn: hiredCandidateIds } } : {})
    }
  });

  // 4. Calculate ATS scores
  const scoredCandidates = allCandidates.map(c => {
    const { score, matched } = calculateCandidateScore(c, keywords);
    return {
      candidate: c,
      score,
      matchedKeywords: matched
    };
  });

  // 5. Sort by score descending and take top N
  return scoredCandidates
    .filter(sc => sc.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
