import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { SignJWT, jwtVerify } from 'jose';
import { prisma } from '@/lib/db';
import { getCandidateJwtSecret, getEmployerId, verifyCandidateAuth } from '@/lib/auth';
import { createSignedResumeUrl, downloadPdfFromSupabaseStorage } from '@/lib/supabaseStorage';

const SIGNED_URL_TTL_SECONDS = 10 * 60;

async function resolveCandidateResumeSource(userId: string) {
  const account = await prisma.candidateAccount.findUnique({
    where: { id: userId },
    select: { resumePath: true, resumeFileName: true },
  });

  if (account?.resumePath) {
    return {
      storageKey: account.resumePath,
      fileName: account.resumeFileName || 'resume.pdf',
    };
  }

  const latest = await (prisma as any).candidateResume.findFirst({
    where: { candidateAccountId: userId },
    orderBy: { uploadedAt: 'desc' },
    select: { storageKey: true, fileName: true },
  });

  if (latest?.storageKey) {
    return {
      storageKey: latest.storageKey as string,
      fileName: (latest.fileName as string) || account?.resumeFileName || 'resume.pdf',
    };
  }

  return null;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const { userId } = await context.params;
  const serve = req.nextUrl.searchParams.get('serve') === '1';
  const serveToken = req.nextUrl.searchParams.get('token');
  const download = req.nextUrl.searchParams.get('download') === '1';

  if (serve && serveToken) {
    try {
      const { payload } = await jwtVerify(serveToken, getCandidateJwtSecret());
      if (payload.purpose !== 'resume_serve' || payload.userId !== userId) {
        return NextResponse.json({ error: 'Invalid resume link.' }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: 'Resume link expired. Please try again.' }, { status: 403 });
    }

    const source = await resolveCandidateResumeSource(userId);
    if (!source) {
      return NextResponse.json({ error: 'No resume is available.' }, { status: 404 });
    }

    const buffer = await downloadPdfFromSupabaseStorage(source.storageKey);
    if (!buffer) {
      return NextResponse.json({ error: 'Resume file could not be loaded.' }, { status: 404 });
    }

    const safeName = source.fileName.replace(/["\r\n]/g, '_');
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${safeName}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  }

  const candidateAuth = await verifyCandidateAuth(req);
  const isCandidateOwner = candidateAuth.success && candidateAuth.data?.candidateId === userId;

  if (!isCandidateOwner) {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'You do not have access to this candidate resume.' }, { status: 403 });
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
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
      ? await prisma.client.findMany({
          where: { OR: companyConditions },
          select: { id: true },
        })
      : [];
    const clientIds = clients.map((client) => client.id);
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
  }

  const source = await resolveCandidateResumeSource(userId);
  const storagePath = source?.storageKey;
  if (!storagePath || storagePath.includes('..')) {
    return NextResponse.json({ error: 'No resume is available.' }, { status: 404 });
  }

  try {
    let url: string;
    if (storagePath.startsWith(`resumes/${userId}/`)) {
      url = await createSignedResumeUrl(
        storagePath,
        SIGNED_URL_TTL_SECONDS,
        download ? source?.fileName || true : undefined
      );
    } else if (storagePath.startsWith('data:application/pdf;base64,') || storagePath.startsWith('supabase://')) {
      const token = await new SignJWT({ purpose: 'resume_serve', userId })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(`${SIGNED_URL_TTL_SECONDS}s`)
        .sign(getCandidateJwtSecret());
      url = `/api/mobile/resumes/${encodeURIComponent(userId)}/url?serve=1&token=${encodeURIComponent(token)}${download ? '&download=1' : ''}`;
    } else {
      return NextResponse.json({ error: 'No resume is available.' }, { status: 404 });
    }

    if (req.nextUrl.searchParams.get('redirect') === '1') {
      const targetUrl = url.startsWith('/') ? new URL(url, req.nextUrl.origin).toString() : url;
      const response = NextResponse.redirect(targetUrl, 302);
      response.headers.set('Cache-Control', 'private, no-store');
      return response;
    }
    return NextResponse.json(
      { url, expiresIn: SIGNED_URL_TTL_SECONDS },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    console.error('Candidate resume signed URL error:', error);
    return NextResponse.json({ error: 'Could not create a secure resume link.' }, { status: 503 });
  }
}
