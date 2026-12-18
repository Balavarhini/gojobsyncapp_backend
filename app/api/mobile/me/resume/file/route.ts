import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import { downloadPdfFromSupabaseStorage } from '@/lib/supabaseStorage';

export async function GET(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const latest = await (prisma as any).candidateResume.findFirst({
    where: { candidateAccountId: who.id },
    orderBy: { uploadedAt: 'desc' },
    select: {
      fileName: true,
      storageKey: true,
    },
  });

  if (!latest?.storageKey) {
    return NextResponse.json({ error: 'No resume uploaded.' }, { status: 404 });
  }

  const buffer = await downloadPdfFromSupabaseStorage(latest.storageKey);
  if (!buffer) {
    return NextResponse.json({ error: 'Resume file could not be loaded.' }, { status: 404 });
  }

  const download = req.nextUrl.searchParams.get('download') === '1';
  const safeName = (latest.fileName || 'resume.pdf').replace(/["\r\n]/g, '_');

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${safeName}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}

