import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyCandidateAuth, verifyUserAuth } from '@/lib/auth';
import { deleteStorageObject, uploadAvatarToSupabaseStorage } from '@/lib/supabaseStorage';

export async function POST(request: NextRequest) {
  try {
    // Require either an authenticated candidate session or authenticated CRM staff session
    const candAuth = await verifyCandidateAuth(request);
    let targetCandidateId: string | null = null;
    let isStaff = false;

    if (candAuth.success && candAuth.data?.candidateId) {
      targetCandidateId = candAuth.data.candidateId;
    } else {
      const staffAuth = await verifyUserAuth(request);
      if (!staffAuth.success) {
        return NextResponse.json({ error: 'Unauthorized: Login required to upload photo' }, { status: 401 });
      }
      isStaff = true;
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const fileName = file.name.toLowerCase();
    if (file.type !== 'image/jpeg' || (!fileName.endsWith('.jpg') && !fileName.endsWith('.jpeg'))) {
      return NextResponse.json({ error: 'Profile photos must be uploaded as JPEG.' }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be less than 5MB' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.subarray(0, 3).toString('hex') !== 'ffd8ff') {
      return NextResponse.json({ error: 'The uploaded file is not a valid JPEG image.' }, { status: 400 });
    }
    const formCandidateId = formData.get('candidateId') as string | null;

    // Prevent a candidate from overwriting another candidate's photo
    if (!isStaff && formCandidateId && formCandidateId !== targetCandidateId) {
      return NextResponse.json({ error: 'Forbidden: Cannot update another candidate photo' }, { status: 403 });
    }
    const candidateId = isStaff ? formCandidateId : targetCandidateId;
    if (!candidateId) {
      return NextResponse.json({ error: 'Candidate ID is required for staff photo uploads.' }, { status: 400 });
    }

    const account = await (prisma as any).candidateAccount.findUnique({
      where: { id: candidateId },
      select: { photoPath: true },
    });
    if (!account) return NextResponse.json({ error: 'Candidate account not found.' }, { status: 404 });

    const uploaded = await uploadAvatarToSupabaseStorage(candidateId, buffer);
    try {
      await (prisma as any).candidateAccount.update({
        where: { id: candidateId },
        data: { photoPath: uploaded.storagePath, photoUrl: uploaded.publicUrl },
      });
    } catch (error) {
      await deleteStorageObject('avatars', uploaded.storagePath).catch((cleanupError) => {
        console.error('Could not remove unreferenced avatar after database update failed:', cleanupError);
      });
      throw error;
    }
    if (account.photoPath && account.photoPath !== uploaded.storagePath) {
      await deleteStorageObject('avatars', account.photoPath);
    }

    return NextResponse.json({ url: uploaded.publicUrl, photoPath: uploaded.storagePath });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
