import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyCandidateAuth } from '@/lib/auth';
import { createSignedResumeUrl, deletePdfFromSupabaseStorage, uploadPdfToSupabaseStorage } from '@/lib/supabaseStorage';
// PDF parsing requires CJS require in Next.js Turbopack
// Polyfill DOMMatrix for pdf-parse inside Next.js node environment
if (typeof global !== 'undefined' && !(global as any).DOMMatrix) {
  (global as any).DOMMatrix = class DOMMatrix { };
}
const pdfParse = require('pdf-parse-new');

// Common tech skills for keyword matching
const SKILL_KEYWORDS = [
  'react', 'angular', 'vue', 'node.js', 'nodejs', 'python', 'java', 'c++', 'c#', 'javascript', 'typescript',
  'html', 'css', 'sql', 'mysql', 'postgresql', 'mongodb', 'aws', 'azure', 'docker', 'kubernetes', 'git',
  'linux', 'spring boot', 'django', 'flask', 'express', 'ruby', 'php', 'laravel', 'go', 'golang', 'rust',
  'swift', 'kotlin', 'machine learning', 'data science', 'ai', 'devops', 'ci/cd', 'agile', 'scrum',
  'figma', 'ui/ux', 'tailwind', 'sass', 'redux', 'next.js', 'nextjs', 'graphql', 'rest api', 'flutter', 'react native'
];

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyCandidateAuth(request);
    if (!auth.success || !auth.data?.candidateId) {
      return auth.response ?? NextResponse.json({ error: 'Candidate login required.' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const fileName = file.name || '';
    const fileExt = fileName.split('.').pop()?.toLowerCase() || '';
    const isPdfMime = !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';
    if (fileExt !== 'pdf' || !isPdfMime) {
      return NextResponse.json({ error: 'Only PDF files are allowed.' }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Resume file size must be 5 MB or less.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json({ error: 'Invalid PDF file.' }, { status: 400 });
    }
    const candidateId = auth.data.candidateId;
    const account = await (prisma as any).candidateAccount.findUnique({
      where: { id: candidateId },
      select: { email: true, resumePath: true },
    });
    if (!account) return NextResponse.json({ error: 'Candidate account not found.' }, { status: 404 });

    const previousResumes = await (prisma as any).candidateResume.findMany({
      where: { candidateAccountId: candidateId },
      select: { storageKey: true },
    });
    const uploaded = await uploadPdfToSupabaseStorage(candidateId, fileName, buffer);
    let resumeRecord: any;
    try {
      resumeRecord = await (prisma as any).$transaction(async (tx: any) => {
        const record = await tx.candidateResume.create({
          data: {
            candidateAccountId: candidateId,
            fileName,
            fileType: 'PDF',
            fileSize: file.size,
            storageKey: uploaded.storageKey,
            parsingStatus: 'pending',
          },
        });
        await tx.candidateResume.deleteMany({
          where: { candidateAccountId: candidateId, id: { not: record.id } },
        });
        const signedResumeUrl = await createSignedResumeUrl(uploaded.storageKey);
        await tx.candidateAccount.update({
          where: { id: candidateId },
          data: {
            resumePath: uploaded.storageKey,
            resumeFileName: fileName,
            resumeSize: file.size,
            resumeUploadedAt: record.uploadedAt,
            resumeUrl: signedResumeUrl,
          },
        });
        await tx.candidate.updateMany({
          where: { email: account.email },
          data: { resumeUrl: signedResumeUrl },
        });
        return { record, signedResumeUrl };
      });
    } catch (error) {
      await deletePdfFromSupabaseStorage(uploaded.storageKey).catch((cleanupError) => {
        console.error('Could not remove unreferenced resume after database update failed:', cleanupError);
      });
      throw error;
    }
    const oldPaths = new Set<string>(
      (previousResumes as Array<{ storageKey?: string | null }>)
        .map((resume) => resume.storageKey)
        .filter((path): path is string => Boolean(path))
    );
    if (account.resumePath) oldPaths.add(account.resumePath);
    oldPaths.delete(uploaded.storageKey);
    for (const oldPath of oldPaths) {
      try {
        await deletePdfFromSupabaseStorage(oldPath);
      } catch (cleanupError) {
        console.error('Could not remove the previous resume from Storage:', cleanupError);
      }
    }

    let extractedData: any = { skillsArr: [], email: '', phone: '' };

    try {
      // pdf.js is very noisy about malformed fonts. Silence console.info/warn temporarily.
      const originalInfo = console.info;
      const originalWarn = console.warn;
      console.info = () => { };
      console.warn = () => { };

      const data = await pdfParse(buffer);

      // Restore console
      console.info = originalInfo;
      console.warn = originalWarn;

      const text = data.text;

      // 1. Extract Email
      const emailMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/i);
      if (emailMatch) extractedData.email = emailMatch[1];

      // 2. Extract Phone (basic regex for Indian/International formats)
      const phoneMatch = text.match(/(?:(?:\+?91|0)[\s-]*)?(?:\d{5}[\s-]*\d{5}|\d{10}|\d{3}[\s-]*\d{3}[\s-]*\d{4})/);
      if (phoneMatch) extractedData.phone = phoneMatch[0].replace(/[\s-]/g, '');

      // 3. Extract Skills (Keyword matching)
      const lowerText = text.toLowerCase();
      const foundSkills = new Set<string>();
      SKILL_KEYWORDS.forEach(skill => {
        // Escape special regex characters in the skill name (like + in C++)
        const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Use word boundary to avoid partial matches (e.g., 'go' matching 'good')
        const regex = new RegExp(`\\b${escapedSkill}\\b`, 'i');
        if (regex.test(lowerText)) {
          // Capitalize for better display
          foundSkills.add(skill === 'ui/ux' ? 'UI/UX' : skill.charAt(0).toUpperCase() + skill.slice(1));
        }
      });
      extractedData.skillsArr = Array.from(foundSkills);

    } catch (parseError) {
      console.error('PDF parsing error:', parseError);
    }

    return NextResponse.json({
      url: resumeRecord.signedResumeUrl,
      name: fileName,
      resume: resumeRecord.record,
      extractedData
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
