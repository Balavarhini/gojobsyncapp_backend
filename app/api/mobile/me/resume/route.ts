import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate, requireCandidateSession } from '@/lib/mobileBridge';
import { classifyResumeText, extractTextFromFile } from '@/lib/resumeParser';
import {
  deletePdfFromSupabaseStorage,
  uploadPdfToSupabaseStorage,
} from '@/lib/supabaseStorage';

const MAX_BYTES = 5 * 1024 * 1024;

export async function GET(req: NextRequest) {
  const who = await requireCandidateSession(req);
  if ('error' in who) return who.error;

  const latest = await (prisma as any).candidateResume.findFirst({
    where: { candidateAccountId: who.id },
    orderBy: { uploadedAt: 'desc' },
    select: {
      id: true,
      fileName: true,
      fileType: true,
      fileSize: true,
      storageKey: true,
      parsingStatus: true,
      uploadedAt: true,
    },
  });

  if (!latest?.storageKey) {
    return NextResponse.json({ error: 'No resume uploaded.' }, { status: 404 });
  }

  return NextResponse.json({
    resume: {
      id: latest.id,
      fileName: latest.fileName,
      fileType: latest.fileType,
      fileSize: latest.fileSize,
      parsingStatus: latest.parsingStatus,
      uploadedAt: latest.uploadedAt,
      fileUrl: `/api/mobile/resumes/${encodeURIComponent(who.id)}/url`,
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
    return NextResponse.json({ error: 'Send the file as multipart form data.' }, { status: 400 });
  }

  const file = form.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'No file provided.' }, { status: 400 });

  const fileName = file.name || 'resume.pdf';
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const mimeLower = (file.type || '').toLowerCase();
  const isPdfExt = ext === 'pdf';
  const isPdfMime = !mimeLower || mimeLower === 'application/pdf' || mimeLower === 'application/x-pdf';

  if (!isPdfExt || !isPdfMime) {
    return NextResponse.json(
      { error: 'Only PDF (.pdf) files are allowed. DOC, DOCX, and image files are not accepted.' },
      { status: 400 }
    );
  }
  if (file.size <= 0) {
    return NextResponse.json({ error: 'Resume file is empty.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Resume file size must be 5 MB or less.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const magic = buffer.subarray(0, 5).toString('ascii');
  if (magic !== '%PDF-') {
    return NextResponse.json(
      { error: 'Invalid PDF file. Please upload a valid .pdf document.' },
      { status: 400 }
    );
  }

  let extractedData = {
    parsing_status: 'failed' as 'parsed' | 'scanned' | 'failed',
    fullName: '',
    email: '',
    phone: '',
    work_experience: [] as any[],
    education: [] as any[],
    skills: [] as string[],
    skillsArr: [] as string[],
    projects: [] as any[],
    certifications: [] as any[],
    warnings: [] as string[],
  };

  try {
    const { text, scanned } = await extractTextFromFile(buffer, 'pdf');
    const classified = classifyResumeText(text, scanned);
    extractedData = {
      ...classified,
      skillsArr: classified.skills,
    };
  } catch (err) {
    console.error('Mobile resume parse error:', err);
    extractedData.warnings = ['Could not parse this file automatically. You can still fill your profile manually.'];
  }

  const existingResumes = await (prisma as any).candidateResume.findMany({
    where: { candidateAccountId: who.id },
    select: { storageKey: true },
  });
  const accountBeforeUpload = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: { email: true, resumePath: true },
  });

  let uploaded: { storageKey: string };
  try {
    uploaded = await uploadPdfToSupabaseStorage(who.id, fileName, buffer);
  } catch (storageErr) {
    console.error('Mobile resume Storage upload failed:', storageErr);
    return NextResponse.json(
      { error: 'Could not save your resume to secure storage. Check the backend Supabase Storage configuration.' },
      { status: 503 }
    );
  }

  let resumeRecord: any;
  try {
    resumeRecord = await (prisma as any).$transaction(async (tx: any) => {
      const record = await tx.candidateResume.create({
        data: {
          candidateAccountId: who.id,
          fileName,
          fileType: 'PDF',
          fileSize: file.size,
          storageKey: uploaded.storageKey,
          parsingStatus: extractedData.parsing_status,
        },
        select: {
          id: true,
          fileName: true,
          fileType: true,
          fileSize: true,
          parsingStatus: true,
          uploadedAt: true,
        },
      });

      await tx.candidateResume.deleteMany({
        where: { candidateAccountId: who.id, id: { not: record.id } },
      });
      await tx.candidateAccount.update({
        where: { id: who.id },
        data: {
          resumePath: uploaded.storageKey,
          resumeFileName: fileName,
          resumeSize: file.size,
          resumeUploadedAt: record.uploadedAt,
          resumeUrl: null,
        },
      });
      await tx.$executeRaw`
        UPDATE "CandidateAccount"
        SET "resumeMimeType" = ${'application/pdf'}
        WHERE "id" = ${who.id}
      `;
      if (accountBeforeUpload?.email) {
        await tx.candidate.updateMany({
          where: { email: accountBeforeUpload.email },
          data: { resumeUrl: null },
        });
      }
      return record;
    });
  } catch (databaseErr) {
    await deletePdfFromSupabaseStorage(uploaded.storageKey).catch((cleanupErr) => {
      console.error('Could not remove unreferenced resume after database update failed:', cleanupErr);
    });
    throw databaseErr;
  }

  const oldPaths = new Set<string>();
  for (const resume of existingResumes as Array<{ storageKey?: string | null }>) {
    if (resume.storageKey) oldPaths.add(resume.storageKey);
  }
  if (accountBeforeUpload?.resumePath) oldPaths.add(accountBeforeUpload.resumePath);
  oldPaths.delete(uploaded.storageKey);
  for (const oldPath of oldPaths) {
    if (oldPath) await deletePdfFromSupabaseStorage(oldPath);
  }

  return NextResponse.json({
    resume: resumeRecord,
    extractedData,
  });
}

export async function DELETE(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const existingResumes = await (prisma as any).candidateResume.findMany({
    where: { candidateAccountId: who.id },
    select: { storageKey: true },
  });
  for (const prev of existingResumes) {
    if (prev?.storageKey) await deletePdfFromSupabaseStorage(prev.storageKey);
  }
  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: { email: true, resumePath: true },
  });
  if (account?.resumePath) await deletePdfFromSupabaseStorage(account.resumePath);
  await (prisma as any).candidateResume.deleteMany({
    where: { candidateAccountId: who.id },
  });
  const updatedAccount = await (prisma as any).candidateAccount.update({
    where: { id: who.id },
    data: {
      resumeUrl: null,
      resumePath: null,
      resumeFileName: null,
      resumeSize: null,
      resumeUploadedAt: null,
    },
    select: { email: true },
  });
  if (updatedAccount?.email) {
    await prisma.candidate.updateMany({
      where: { email: updatedAccount.email },
      data: { resumeUrl: null },
    });
  }

  return NextResponse.json({ ok: true });
}
