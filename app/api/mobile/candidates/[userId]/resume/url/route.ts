export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/db';
import {
  createSignedResumeUrl,
  isSupabaseStorageConfigured,
  RESUME_SIGNED_URL_TTL_SECONDS,
} from '@/lib/supabaseStorage';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const auth = await requireRole(req, 'company');
  if ('error' in auth) return auth.error;

  if (!isSupabaseStorageConfigured()) {
    return NextResponse.json(
      { error: 'Supabase Storage is not configured on the server.' },
      { status: 503 }
    );
  }

  const { userId } = await context.params;
  const employer = await prisma.employer.findUnique({
    where: { id: auth.id },
    select: { email: true, companyName: true },
  });
  if (!employer) {
    return NextResponse.json({ error: 'You do not have access to this candidate resume.' }, { status: 403 });
  }

  const companyConditions: Prisma.ClientWhereInput[] = [];
  if (employer.email.trim()) {
    companyConditions.push({ email: { equals: employer.email.trim(), mode: 'insensitive' } });
  }
  if (employer.companyName.trim()) {
    companyConditions.push({ companyName: { equals: employer.companyName.trim(), mode: 'insensitive' } });
  }
  const clients = companyConditions.length
    ? await prisma.client.findMany({ where: { OR: companyConditions }, select: { id: true } })
    : [];
  const clientIds = clients.map((c) => c.id);

  const application = clientIds.length
    ? await prisma.candidateApplication.findFirst({
        where: {
          candidateAccountId: userId,
          requirement: { is: { clientId: { in: clientIds } } },
        },
        select: { id: true },
      })
    : null;

  if (!application) {
    return NextResponse.json({ error: 'You do not have access to this candidate resume.' }, { status: 403 });
  }

  const account = await prisma.candidateAccount.findUnique({
    where: { id: userId },
    select: { resumePath: true, resumeFileName: true },
  });
  const storagePath = account?.resumePath;
  if (!storagePath || !storagePath.startsWith(`resumes/${userId}/`) || storagePath.includes('..')) {
    return NextResponse.json({ error: 'No resume is available.' }, { status: 404 });
  }

  try {
    const download = req.nextUrl.searchParams.get('download') === '1';
    const url = await createSignedResumeUrl(
      storagePath,
      RESUME_SIGNED_URL_TTL_SECONDS,
      download ? account.resumeFileName || true : undefined
    );
    return NextResponse.json(
      { url, expiresIn: RESUME_SIGNED_URL_TTL_SECONDS },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    console.error('Company candidate resume signed URL error:', error);
    return NextResponse.json({ error: 'Could not create a secure resume link.' }, { status: 503 });
  }
}

