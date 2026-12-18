import { prisma } from './db';

export function parseSkillsSafely(skills: any): string[] {
  if (!skills) return [];
  if (Array.isArray(skills)) {
    return skills.map(s => String(s).trim()).filter(Boolean);
  }
  if (typeof skills === 'string') {
    const trimmed = skills.trim();
    if (!trimmed || trimmed === '[]' || trimmed === '{}') return [];
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map(s => String(s).trim()).filter(Boolean);
        }
      } catch {}
    }
    return trimmed
      .replace(/[\[\]"{}]/g, '')
      .split(/[,|\n]/)
      .map(s => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Ensures an EmployerJob is mirrored into the CRM JobRequirement table
 * so it immediately appears across /careers, candidate recommendations, and CRM pipelines.
 */
export async function syncEmployerJobToRequirement(employerJobId: string) {
  try {
    const job = await prisma.employerJob.findUnique({
      where: { id: employerJobId },
      include: { employer: true }
    });

    if (!job || !job.employer) return null;

    // 1. Ensure Client exists
    let client = await prisma.client.findFirst({
      where: {
        OR: [
          { email: job.employer.email },
          { companyName: job.employer.companyName }
        ]
      }
    });

    if (!client) {
      client = await prisma.client.create({
        data: {
          companyName: job.employer.companyName || 'Employer',
          contactPerson: job.employer.contactPerson || job.employer.companyName || 'HR',
          email: job.employer.email,
          phone: job.employer.contactPhone || 'N/A',
          address: job.employer.address || 'N/A',
          industry: job.employer.industry || job.field || 'Other',
          website: job.employer.website || '',
          status: 'active',
          source: 'posted'
        }
      });
    }

    const skillsArr = parseSkillsSafely(job.skills);
    const skillsJson = JSON.stringify(skillsArr);
    const numPositions = parseInt(String(job.openings || 1), 10) || 1;

    let displayLocation = job.location || 'India';
    if (displayLocation.startsWith('{')) {
      try {
        const parsed = JSON.parse(displayLocation);
        displayLocation = [parsed.city, parsed.state, parsed.country].filter(Boolean).join(', ') || displayLocation;
      } catch {}
    }

    // 2. Check if a JobRequirement already exists for this client and title
    const existingReq = await prisma.jobRequirement.findFirst({
      where: {
        clientId: client.id,
        title: job.title,
      },
      orderBy: { createdAt: 'desc' }
    });

    const targetStatus = job.status === 'active' ? 'open' : (job.status === 'closed' ? 'closed' : 'on_hold');

    if (existingReq) {
      const updated = await prisma.jobRequirement.update({
        where: { id: existingReq.id },
        data: {
          title: job.title,
          description: job.description,
          skills: skillsJson,
          experience: job.experience || 'Any',
          positions: numPositions,
          location: displayLocation,
          salaryRange: job.salaryRange || 'Negotiable',
          hrName: job.hrName || job.employer.contactPerson || null,
          hrEmail: job.hrEmail || job.employer.email || null,
          hrPhone: job.hrPhone || job.employer.contactPhone || null,
          hrWhatsapp: job.hrWhatsapp || null,
          status: targetStatus,
        }
      });
      return updated;
    } else {
      const created = await prisma.jobRequirement.create({
        data: {
          clientId: client.id,
          title: job.title,
          description: job.description,
          skills: skillsJson,
          experience: job.experience || 'Any',
          positions: numPositions,
          location: displayLocation,
          salaryRange: job.salaryRange || 'Negotiable',
          hrName: job.hrName || job.employer.contactPerson || null,
          hrEmail: job.hrEmail || job.employer.email || null,
          hrPhone: job.hrPhone || job.employer.contactPhone || null,
          hrWhatsapp: job.hrWhatsapp || null,
          status: targetStatus,
          priority: 'medium',
          deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        }
      });
      return created;
    }
  } catch (err) {
    console.error('Failed to sync employer job to JobRequirement:', err);
    return null;
  }
}

/**
 * Sweeps all active EmployerJobs to ensure every single active job is mirrored in JobRequirement
 */
export async function syncAllActiveEmployerJobs() {
  try {
    const activeJobs = await prisma.employerJob.findMany({
      where: { status: 'active' },
      select: { id: true }
    });

    for (const job of activeJobs) {
      await syncEmployerJobToRequirement(job.id);
    }
  } catch (err) {
    console.error('Failed to sync all active employer jobs:', err);
  }
}
