export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import {
  deleteAvatarFromSupabaseStorage,
  uploadAvatarToSupabaseStorage,
} from '@/lib/supabaseStorage';

const MAX_BYTES = 2 * 1024 * 1024;

export async function GET(req: NextRequest) {
  const uid = req.nextUrl.searchParams.get('uid');
  if (!uid) return NextResponse.json({ error: 'uid required' }, { status: 400 });

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: uid },
    select: { photoUrl: true },
  });
  const raw = account?.photoUrl;
  if (!raw || typeof raw !== 'string') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return NextResponse.redirect(raw, 302);
  }
  const match = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const buffer = Buffer.from(match[2], 'base64');
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': match[1],
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Send the photo as multipart form data.' }, { status: 400 });
  }

  const file = form.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'No photo provided.' }, { status: 400 });

  const mime = (file.type || '').toLowerCase();
  const fileName = file.name.toLowerCase();
  const isJpeg = mime === 'image/jpeg' && (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg'));
  const isPng = mime === 'image/png' && fileName.endsWith('.png');
  if (!isJpeg && !isPng) {
    return NextResponse.json(
      { error: 'Profile photos must be uploaded as JPEG or PNG.' },
      { status: 400 }
    );
  }
  if (file.size <= 0) {
    return NextResponse.json({ error: 'Photo file is empty.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Photo size must be 2 MB or less.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const isJpegMagic = buffer.subarray(0, 3).toString('hex') === 'ffd8ff';
  const isPngMagic = buffer.subarray(0, 4).toString('hex') === '89504e47';
  if ((isJpeg && !isJpegMagic) || (isPng && !isPngMagic)) {
    return NextResponse.json({ error: 'The uploaded file is not a valid JPEG or PNG image.' }, { status: 400 });
  }

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: { photoPath: true },
  });

  let uploaded: { storagePath: string; signedUrl: string };
  try {
    uploaded = await uploadAvatarToSupabaseStorage(who.id, buffer, isPng ? 'image/png' : 'image/jpeg');
  } catch (error) {
    console.error('Mobile avatar Storage upload failed:', error);
    return NextResponse.json(
      { error: 'Could not save your photo to secure storage. Check the backend Supabase Storage configuration.' },
      { status: 503 }
    );
  }

  try {
    await (prisma as any).candidateAccount.update({
      where: { id: who.id },
      data: { photoPath: uploaded.storagePath, photoUrl: null },
    });
    await prisma.$executeRaw`
      UPDATE "CandidateAccount" SET "photoUpdatedAt" = ${new Date()} WHERE "id" = ${who.id}
    `;
  } catch (error) {
    await deleteAvatarFromSupabaseStorage(uploaded.storagePath).catch((cleanupError) => {
      console.error('Could not remove unreferenced avatar after database update failed:', cleanupError);
    });
    throw error;
  }

  if (account?.photoPath && account.photoPath !== uploaded.storagePath) {
    await deleteAvatarFromSupabaseStorage(account.photoPath).catch(() => {});
  }

  return NextResponse.json({ photoUrl: uploaded.signedUrl, photoPath: uploaded.storagePath });
}

export async function DELETE(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: { photoPath: true },
  });
  if (account?.photoPath) {
    try {
      await deleteAvatarFromSupabaseStorage(account.photoPath);
    } catch (error) {
      console.error('Mobile avatar Storage delete failed:', error);
      return NextResponse.json({ error: 'Could not remove your stored photo.' }, { status: 502 });
    }
  }

  await (prisma as any).candidateAccount.update({
    where: { id: who.id },
    data: { photoUrl: null, photoPath: null },
  });

  return NextResponse.json({ ok: true });
}

