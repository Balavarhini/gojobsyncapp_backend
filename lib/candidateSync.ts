import { prisma } from '@/lib/db';

export interface CandidateSyncInput {
  name: string;
  email: string;
  phone: string;
  skills?: string | string[] | null;
  experience?: string | null;
  education?: string | null;
  location?: string | null;
  resumeUrl?: string | null;
  source?: string;
}

/**
 * Synchronizes a CandidateAccount into the CRM Candidate table.
 * Ensures HR, Operations, and SuperAdmin can instantly view all candidates.
 */
export async function syncCandidateAccountToCrm(data: CandidateSyncInput) {
  if (!data.email) return null;

  const cleanEmail = data.email.trim().toLowerCase();
  const cleanName = data.name.trim();
  const cleanPhone = (data.phone || '').trim();

  let formattedSkills = '[]';
  if (Array.isArray(data.skills)) {
    formattedSkills = JSON.stringify(data.skills);
  } else if (typeof data.skills === 'string') {
    formattedSkills = data.skills.startsWith('[') ? data.skills : JSON.stringify([data.skills]);
  }

  try {
    const existing = await prisma.candidate.findFirst({
      where: { email: { equals: cleanEmail, mode: 'insensitive' } },
    });

    if (existing) {
      return await prisma.candidate.update({
        where: { id: existing.id },
        data: {
          name: cleanName || existing.name,
          phone: cleanPhone || existing.phone,
          skills: formattedSkills !== '[]' ? formattedSkills : existing.skills,
          experience: data.experience || existing.experience,
          education: data.education || existing.education,
          location: data.location || existing.location,
          resumeUrl: data.resumeUrl || existing.resumeUrl,
        },
      });
    }

    return await prisma.candidate.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        skills: formattedSkills,
        experience: data.experience || 'Fresher',
        education: data.education || '',
        location: data.location || 'Not specified',
        source: data.source || 'portal_registration',
        status: 'new',
        resumeUrl: data.resumeUrl || null,
      },
    });
  } catch (error) {
    console.error('syncCandidateAccountToCrm error:', error);
    return null;
  }
}

/**
 * Self-healing routine: Finds any recent CandidateAccount that is missing
 * from the CRM Candidate table and auto-syncs them seamlessly in chunks.
 */
export async function autoHealMissingCandidates(limit = 100): Promise<number> {
  try {
    const recentAccounts = await (prisma as any).candidateAccount.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        skills: true,
        experience: true,
        education: true,
        location: true,
        resumeUrl: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    if (!recentAccounts || recentAccounts.length === 0) return 0;

    const emails = recentAccounts.map((a: any) => a.email.trim().toLowerCase());
    const existing = await prisma.candidate.findMany({
      where: { email: { in: emails, mode: 'insensitive' } },
      select: { email: true },
    });

    const existingEmailSet = new Set(existing.map(c => c.email.trim().toLowerCase()));
    const missingAccounts = recentAccounts.filter((a: any) => !existingEmailSet.has(a.email.trim().toLowerCase()));

    if (missingAccounts.length === 0) return 0;

    let synced = 0;
    for (const acc of missingAccounts) {
      await syncCandidateAccountToCrm({
        name: acc.name,
        email: acc.email,
        phone: acc.phone,
        skills: acc.skills,
        experience: acc.experience,
        education: acc.education,
        location: acc.location,
        resumeUrl: acc.resumeUrl,
        source: 'auto_sync',
      });
      synced++;
    }

    return synced;
  } catch (err) {
    console.error('autoHealMissingCandidates error:', err);
    return 0;
  }
}
