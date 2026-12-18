import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileApi';

const PROFILE_SELECT = {
  id: true, name: true, email: true, phone: true, headline: true, summary: true,
  skills: true, experience: true, education: true, location: true,
  photoUrl: true, currentCompany: true, currentRole: true, expectedSalary: true,
  currentSalary: true, noticePeriod: true, preferredRoles: true, preferredLocations: true,
  linkedinUrl: true, githubUrl: true, portfolioUrl: true, willingToRelocate: true,
};

// Only these fields can be changed from the app. (Never packages, flags, email or password.)
const EDITABLE = [
  'name', 'phone', 'headline', 'summary', 'experience', 'education', 'location',
  'currentCompany', 'currentRole', 'expectedSalary', 'currentSalary', 'noticePeriod',
  'preferredRoles', 'preferredLocations', 'linkedinUrl', 'githubUrl', 'portfolioUrl',
  'willingToRelocate',
] as const;

async function hasResume(id: string) {
  const row = await (prisma as any).candidateAccount.findFirst({ where: { id, resumePath: { not: null } }, select: { id: true } });
  return !!row;
}

export async function GET(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  const me = await (prisma as any).candidateAccount.findUnique({
    where: { id: auth.candidateId },
    select: PROFILE_SELECT,
  });
  if (!me) return NextResponse.json({ error: 'Account not found' }, { status: 404 });
  return NextResponse.json({ ...me, hasResume: await hasResume(auth.candidateId) });
}

export async function PUT(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;

  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const key of EDITABLE) if (key in body) data[key] = body[key];
  if (Array.isArray(body.skills)) data.skills = JSON.stringify(body.skills.map(String).slice(0, 50));
  if (typeof data.summary === 'string') data.summary = (data.summary as string).slice(0, 1000);

  const updated = await (prisma as any).candidateAccount.update({
    where: { id: auth.candidateId },
    data,
    select: PROFILE_SELECT,
  });

  // Keep the CRM candidate record in sync, like the web profile route does.
  const crm: Record<string, unknown> = {};
  for (const k of ['name', 'phone', 'skills', 'experience', 'education', 'location',
    'currentCompany', 'currentRole', 'expectedSalary', 'preferredLocations',
    'noticePeriod', 'currentSalary'] as const) {
    if (k in data && data[k] !== null && data[k] !== '') crm[k] = data[k];
  }
  if (Object.keys(crm).length) {
    await prisma.candidate.updateMany({ where: { email: updated.email }, data: crm as any });
  }
  return NextResponse.json({ ...updated, hasResume: await hasResume(auth.candidateId) });
}
