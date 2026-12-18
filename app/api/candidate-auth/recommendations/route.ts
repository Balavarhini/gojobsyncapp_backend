import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

function parseSkillsSafely(raw: any): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map(s => String(s).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '[]' || trimmed === '{}') return [];

    // Attempt JSON parse first if it looks like an array
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map(s => String(s).trim()).filter(Boolean);
        }
      } catch {
        // Fallback to string split below
      }
    }

    // Strip brackets, double quotes, braces and split by comma or newline
    const stripped = trimmed.replace(/[\[\]"{}]/g, '');
    return stripped
      .split(/[,|\n]/)
      .map(s => s.trim())
      .filter(Boolean);
  }
  return [];
}

function cleanSkill(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9+#]/g, '').trim();
}

function isSkillMatch(skillA: string, skillB: string): boolean {
  const a = skillA.toLowerCase().trim();
  const b = skillB.toLowerCase().trim();
  if (!a || !b) return false;
  if (a === b) return true;

  const ca = cleanSkill(a);
  const cb = cleanSkill(b);
  if (ca && cb && ca === cb) return true;

  // Substring match for keywords >= 3 characters (e.g. "react", "python", "sql")
  if (ca.length >= 3 && cb.length >= 3) {
    if (ca.includes(cb) || cb.includes(ca)) return true;
  }
  return false;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const candidateId = url.searchParams.get('id');

    if (!candidateId) {
      return NextResponse.json({ error: 'Candidate ID required' }, { status: 400 });
    }

    const candidate = await prisma.candidateAccount.findUnique({
      where: { id: candidateId }
    });

    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    // Safely parse candidate skills (handles JSON array, comma-separated string, etc.)
    const candidateSkills = parseSkillsSafely(candidate.skills);
    if (candidateSkills.length === 0) {
      return NextResponse.json({ recommendations: [] });
    }

    const openJobs = await prisma.jobRequirement.findMany({
      where: { status: 'open' },
      include: { client: true },
      orderBy: { createdAt: 'desc' }
    });

    // Score jobs based on matching skills
    const scoredJobs = openJobs.map((job: any) => {
      let matchCount = 0;
      const jobSkills = parseSkillsSafely(job.skills);

      if (candidateSkills.length > 0 && jobSkills.length > 0) {
        jobSkills.forEach(js => {
          if (candidateSkills.some(cs => isSkillMatch(cs, js))) {
            matchCount++;
          }
        });
      }

      const matchPercentage = jobSkills.length > 0
        ? Math.min(100, Math.round((matchCount / jobSkills.length) * 100))
        : 0;

      return {
        ...job,
        skills: jobSkills,
        matchCount,
        matchPercentage
      };
    });

    // Filter jobs with at least 1 match, and sort by highest match count and percentage
    const recommendations = scoredJobs
      .filter(job => job.matchCount > 0)
      .sort((a, b) => b.matchCount - a.matchCount || b.matchPercentage - a.matchPercentage)
      .slice(0, 10); // Return top 10 recommendations

    return NextResponse.json({ recommendations });
  } catch (error: any) {
    console.error('Error fetching recommendations:', error);
    return NextResponse.json({ error: 'Failed to fetch recommendations' }, { status: 500 });
  }
}

