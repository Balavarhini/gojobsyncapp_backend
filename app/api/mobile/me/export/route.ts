import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';

export async function GET(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    include: {
      skillItems: true,
      educations: true,
      experiences: true,
      resumes: {
        select: { id: true, fileName: true, fileType: true, fileSize: true, uploadedAt: true },
      },
      applications: {
        select: { id: true, status: true, appliedAt: true, requirementId: true },
      },
      savedJobs: {
        select: { id: true, requirementId: true, createdAt: true },
      },
    },
  });
  if (!account) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const {
    password: _pw,
    resumeUrl: _ru,
    resumePath: _rp,
    emailVerificationToken: _vt,
    emailVerificationExpires: _ve,
    passwordResetToken: _prt,
    passwordResetExpires: _pre,
    tokenInvalidBefore: _tib,
    ...safe
  } = account;
  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    account: safe,
  });
}

