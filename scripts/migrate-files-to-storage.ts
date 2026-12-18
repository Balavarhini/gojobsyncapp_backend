import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { prisma } from '../lib/db';
import {
  ensurePrivateStorageBuckets,
  isSupabaseStorageConfigured,
  uploadAvatarToSupabaseStorage,
  uploadPdfToSupabaseStorage,
} from '../lib/supabaseStorage';

async function main() {
  if (!isSupabaseStorageConfigured()) {
    console.error(
      'ERROR: Supabase Storage is not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, STORAGE_BUCKET_RESUMES, and STORAGE_BUCKET_AVATARS in .env first.'
    );
    process.exit(1);
  }

  await ensurePrivateStorageBuckets();

  const accounts = await (prisma as any).candidateAccount.findMany({
    select: {
      id: true,
      email: true,
      photoUrl: true,
      photoPath: true,
      resumeUrl: true,
      resumePath: true,
      resumeFileName: true,
      resumeSize: true,
      resumes: {
        orderBy: { uploadedAt: 'desc' },
        select: { id: true, fileName: true, fileSize: true, storageKey: true },
      },
    },
  });

  // 1. Export backup before any changes
  const backupPath = path.join(
    process.cwd(),
    'scripts',
    `backup-files-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
  );
  fs.writeFileSync(backupPath, JSON.stringify(accounts, null, 2), 'utf8');
  console.log(`Backup written to ${backupPath} (${accounts.length} accounts)`);

  let photosMigrated = 0;
  let photosSkipped = 0;
  let photosFailed = 0;
  let resumesMigrated = 0;
  let resumesSkipped = 0;
  let resumesFailed = 0;
  const missingResumeUsers: Array<{ id: string; email: string }> = [];

  for (const acc of accounts) {
    // --- Migrate Photo ---
    const hasStoragePhoto = Boolean(acc.photoPath && acc.photoPath.startsWith(`avatars/${acc.id}/`));
    const base64PhotoMatch =
      typeof acc.photoUrl === 'string'
        ? acc.photoUrl.match(/^data:(image\/(?:jpeg|jpg|png));base64,(.+)$/i)
        : null;

    if (hasStoragePhoto && !base64PhotoMatch) {
      photosSkipped++;
    } else if (base64PhotoMatch) {
      try {
        const mime = base64PhotoMatch[1].toLowerCase() === 'image/png' ? 'image/png' : 'image/jpeg';
        const buf = Buffer.from(base64PhotoMatch[2], 'base64');
        const uploaded = await uploadAvatarToSupabaseStorage(acc.id, buf, mime);
        await (prisma as any).candidateAccount.update({
          where: { id: acc.id },
          data: { photoPath: uploaded.storagePath, photoUrl: null },
        });
        await prisma.$executeRaw`
          UPDATE "CandidateAccount" SET "photoUpdatedAt" = ${new Date()} WHERE "id" = ${acc.id}
        `;
        photosMigrated++;
      } catch (err) {
        console.error(`Photo migration failed for ${acc.id} (${acc.email}):`, err);
        photosFailed++;
      }
    } else {
      photosSkipped++;
    }

    // --- Migrate Resume ---
    const hasStorageResume = Boolean(
      acc.resumePath && acc.resumePath.startsWith(`resumes/${acc.id}/`)
    );
    const latestResume = acc.resumes?.[0];
    const rawResumeData =
      (typeof acc.resumePath === 'string' && acc.resumePath.startsWith('data:application/pdf;base64,')
        ? acc.resumePath
        : null) ||
      (typeof latestResume?.storageKey === 'string' &&
      latestResume.storageKey.startsWith('data:application/pdf;base64,')
        ? latestResume.storageKey
        : null);

    if (hasStorageResume && !rawResumeData) {
      resumesSkipped++;
    } else if (rawResumeData) {
      try {
        const b64 = rawResumeData.slice('data:application/pdf;base64,'.length);
        const buf = Buffer.from(b64, 'base64');
        const fileName = acc.resumeFileName || latestResume?.fileName || 'resume.pdf';
        const uploaded = await uploadPdfToSupabaseStorage(acc.id, fileName, buf);
        await (prisma as any).candidateAccount.update({
          where: { id: acc.id },
          data: {
            resumePath: uploaded.storageKey,
            resumeFileName: fileName,
            resumeSize: acc.resumeSize || latestResume?.fileSize || buf.byteLength,
            resumeUrl: null,
          },
        });
        await prisma.$executeRaw`
          UPDATE "CandidateAccount" SET "resumeMimeType" = ${'application/pdf'} WHERE "id" = ${acc.id}
        `;
        if (latestResume?.id) {
          await (prisma as any).candidateResume.update({
            where: { id: latestResume.id },
            data: { storageKey: uploaded.storageKey },
          });
        }
        resumesMigrated++;
      } catch (err) {
        console.error(`Resume migration failed for ${acc.id} (${acc.email}):`, err);
        resumesFailed++;
      }
    } else if (acc.resumeUrl === '/api/mobile/me/resume/file' && !hasStorageResume) {
      await (prisma as any).candidateAccount.update({
        where: { id: acc.id },
        data: { resumePath: null, resumeUrl: null },
      });
      missingResumeUsers.push({ id: acc.id, email: acc.email });
    } else {
      resumesSkipped++;
    }
  }

  console.log('\n=== Migration Summary ===');
  console.log(`Photos  -> migrated: ${photosMigrated}, skipped: ${photosSkipped}, failed: ${photosFailed}`);
  console.log(`Resumes -> migrated: ${resumesMigrated}, skipped: ${resumesSkipped}, failed: ${resumesFailed}`);
  if (missingResumeUsers.length > 0) {
    console.log('\nUsers with resumeUrl="/api/mobile/me/resume/file" but no file data (set resumePath=NULL, ask to re-upload):');
    for (const u of missingResumeUsers) {
      console.log(`- ${u.id} (${u.email})`);
    }
  }
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

