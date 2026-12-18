import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { cookies } from 'next/headers';
import * as jose from 'jose';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const candidateId = url.searchParams.get('id');

    if (!candidateId) {
      return NextResponse.json({ error: 'Candidate ID required' }, { status: 400 });
    }

    const candidate = await (prisma as any).candidateAccount.findUnique({
      where: { id: candidateId },
    });

    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    if (!candidate.hasHrContactPackage) {
      return NextResponse.json({ error: 'Premium HR Contact package required' }, { status: 403 });
    }

    let parsedSkills: string[] = [];
    try {
      parsedSkills = typeof candidate.skills === 'string' ? JSON.parse(candidate.skills) : candidate.skills;
    } catch {
      parsedSkills = [];
    }

    const candidateRole = candidate.currentRole || candidate.headline || '';

    const reqs = await (prisma as any).jobRequirement.findMany({
      where: {
        status: 'open',
        hrName: { not: null },
      },
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: { client: { select: { companyName: true } } }
    });

    const empJobs = await (prisma as any).employerJob.findMany({
      where: {
        status: 'active',
        hrName: { not: null },
      },
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: { employer: { select: { companyName: true } } }
    });

    // Score and sort matches
    const allContacts = [];

    for (const req of reqs) {
      let score = 0;
      const titleLower = req.title.toLowerCase();
      
      // Match role
      if (candidateRole && titleLower.includes(candidateRole.toLowerCase())) score += 10;
      
      // Match skills
      try {
        const reqSkills = JSON.parse(req.skills);
        if (Array.isArray(reqSkills)) {
          for (const s of parsedSkills) {
            if (reqSkills.some((rs: string) => rs.toLowerCase().includes(s.toLowerCase()))) score += 2;
          }
        }
      } catch {}

      if (score >= 0) { // Keep zero score matches as fallback
        allContacts.push({
          id: `req-${req.id}`,
          company: req.client?.companyName || 'Unknown Company',
          jobTitle: req.title,
          hrName: req.hrName,
          hrEmail: req.hrEmail,
          hrPhone: req.hrPhone,
          hrWhatsapp: req.hrWhatsapp,
          score
        });
      }
    }

    for (const job of empJobs) {
      let score = 0;
      const titleLower = job.title.toLowerCase();
      
      // Match role
      if (candidateRole && titleLower.includes(candidateRole.toLowerCase())) score += 10;
      
      // Match skills
      try {
        const jobSkills = JSON.parse(job.skills);
        if (Array.isArray(jobSkills)) {
          for (const s of parsedSkills) {
            if (jobSkills.some((js: string) => js.toLowerCase().includes(s.toLowerCase()))) score += 2;
          }
        }
      } catch {}

      if (score >= 0) { // Keep zero score matches as fallback
        allContacts.push({
          id: `emp-${job.id}`,
          company: job.employer?.companyName || 'Unknown Company',
          jobTitle: job.title,
          hrName: job.hrName,
          hrEmail: job.hrEmail,
          hrPhone: job.hrPhone,
          hrWhatsapp: job.hrWhatsapp,
          score
        });
      }
    }

    // Sort by score descending and take top 5
    allContacts.sort((a, b) => b.score - a.score);
    
    // Deduplicate by HR Email/Phone
    const uniqueContacts = [];
    const seen = new Set();
    
    for (const contact of allContacts) {
      const key = contact.hrEmail || contact.hrPhone || contact.hrName;
      if (key && !seen.has(key)) {
        seen.add(key);
        uniqueContacts.push(contact);
        if (uniqueContacts.length >= 5) break;
      }
    }

    return NextResponse.json({ contacts: uniqueContacts });

  } catch (error) {
    console.error('Error fetching HR contacts:', error);
    return NextResponse.json({ error: 'Internal server error', details: (error as Error).message }, { status: 500 });
  }
}
