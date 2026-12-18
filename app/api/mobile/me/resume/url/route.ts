export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidateSession } from '@/lib/mobileBridge';
import {
  createSignedResumeUrl,
  isSupabaseStorageConfigured,
  RESUME_SIGNED_URL_TTL_SECONDS,
} from '@/lib/supabaseStorage';

export async function GET(req: NextRequest) {
  const who = await requireCandidateSession(req);
  if ('error' in who) return who.error;

  if (!isSupabaseStorageConfigured()) {
    return NextResponse.json(
      { error: 'Supabase Storage is not configured on the server.' },
      { status: 503 }
    );
  }

  const account = await prisma.candidateAccount.findUnique({
    where: { id: who.id },
    select: { resumePath: true, resumeFileName: true },
  });

  const storagePath = account?.resumePath;
  if (!storagePath || !storagePath.startsWith(`resumes/${who.id}/`) || storagePath.includes('..')) {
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
    console.error('Candidate own resume signed URL error:', error);
    return NextResponse.json({ error: 'Could not create a secure resume link.' }, { status: 503 });
  }
}

