import { loadEnvConfig } from '@next/env';
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { prisma } from '@/lib/db';
import {
  createSignedAvatarUrl,
  createSignedResumeUrl,
  deletePdfFromSupabaseStorage,
  deleteStorageObject,
  downloadPdfFromSupabaseStorage,
  isSupabaseStorageConfigured,
  uploadAvatarToSupabaseStorage,
  uploadPdfToSupabaseStorage,
} from '@/lib/supabaseStorage';

loadEnvConfig(process.cwd());

const apply = process.argv.includes('--apply');
const backupOnly = process.argv.includes('--backup-only');
const backupFlag = process.argv.indexOf('--backup');
const backupPath = backupFlag >= 0 ? process.argv[backupFlag + 1] : '';
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

function decodeDataUri(value: string | null | undefined): Buffer | null {
  if (!value) return null;
  const match = /^data:([^;,]+);base64,([\s\S]*)$/i.exec(value);
  if (!match) return null;
  const encoded = match[2].replace(/\s/g, '');
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
    return null;
  }
  return Buffer.from(encoded, 'base64');
}

function isStoragePath(value: string | null | undefined, bucket: string, userId: string): value is string {
  return Boolean(value && value.startsWith(`${bucket}/${userId}/`) && !value.includes('..'));
}

async function createBackup() {
  if (!backupPath) {
    throw new Error('Apply mode requires --backup followed by a new backup file path.');
  }
  const fullPath = path.resolve(backupPath);
  mkdirSync(path.dirname(fullPath), { recursive: true });
  const [accounts, resumes, candidates] = await Promise.all([
    prisma.$queryRaw<Array<{ rows: unknown[] }>>`SELECT COALESCE(json_agg(to_jsonb(a)), '[]'::json) AS rows FROM "CandidateAccount" a`,
    prisma.$queryRaw<Array<{ rows: unknown[] }>>`SELECT COALESCE(json_agg(to_jsonb(r)), '[]'::json) AS rows FROM "CandidateResume" r`,
    prisma.$queryRaw<Array<{ rows: unknown[] }>>`SELECT COALESCE(json_agg(to_jsonb(c)), '[]'::json) AS rows FROM "Candidate" c`,
  ]);
  writeFileSync(
    fullPath,
    JSON.stringify({
      createdAt: new Date().toISOString(),
      candidateAccounts: accounts[0]?.rows || [],
      candidateResumes: resumes[0]?.rows || [],
      candidates: candidates[0]?.rows || [],
    }, null, 2),
    { encoding: 'utf8', flag: 'wx', mode: 0o600 }
  );
  console.log(`Database backup created: ${fullPath}`);
}

async function migratePhotos(accounts: any[]) {
  let migrated = 0;
  const failed: string[] = [];

  for (const account of accounts) {
    if (typeof account.photoUrl !== 'string' || !account.photoUrl.startsWith('data:image/')) continue;
    let uploadedPath: string | null = null;
    try {
      const source = decodeDataUri(account.photoUrl);
      if (!source) throw new Error('Photo data URI is malformed.');
      const jpeg = await sharp(source, { limitInputPixels: 40_000_000 })
        .rotate()
        .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 82 })
        .toBuffer();
      const uploaded = await uploadAvatarToSupabaseStorage(account.id, jpeg);
      uploadedPath = uploaded.storagePath;
      await (prisma as any).candidateAccount.update({
        where: { id: account.id },
        data: { photoPath: uploaded.storagePath, photoUrl: uploaded.signedUrl },
      });
      uploadedPath = null;
      if (account.photoPath && account.photoPath !== uploaded.storagePath) {
        try {
          await deleteStorageObject('avatars', account.photoPath);
        } catch (error) {
          console.error(`Could not remove previous avatar for candidate ${account.id}:`, error);
        }
      }
      migrated += 1;
    } catch (error) {
      console.error(`Photo migration failed for candidate ${account.id}:`, error);
      if (uploadedPath) {
        await deleteStorageObject('avatars', uploadedPath).catch((cleanupError) => {
          console.error(`Could not remove unreferenced avatar for candidate ${account.id}:`, cleanupError);
        });
      }
      await (prisma as any).candidateAccount.update({
        where: { id: account.id },
        data: {
          photoUrl: isStoragePath(account.photoPath, 'avatars', account.id)
            ? await createSignedAvatarUrl(account.photoPath)
            : null,
        },
      });
      failed.push(account.id);
    }
  }

  return { migrated, failed };
}

async function migrateResumes(accounts: any[], resumeRows: any[]) {
  const byCandidate = new Map<string, any[]>();
  for (const row of resumeRows) {
    const rows = byCandidate.get(row.candidateAccountId) || [];
    rows.push(row);
    byCandidate.set(row.candidateAccountId, rows);
  }

  let migrated = 0;
  const reupload: string[] = [];
  for (const account of accounts) {
    const rows = (byCandidate.get(account.id) || []).sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
    const accountUrl = account.resumeUrl as string | null;
    const legacyRows = rows.filter(
      (row) => typeof row.storageKey === 'string' && row.storageKey.startsWith('data:')
    );
    const hasLegacyUrl =
      accountUrl === '/api/mobile/me/resume/file' ||
      Boolean(accountUrl?.startsWith('data:'));
    const alreadyMigrated = isStoragePath(account.resumePath, 'resumes', account.id);
    if (!hasLegacyUrl && legacyRows.length === 0) continue;

    if (alreadyMigrated) {
      await (prisma as any).candidateAccount.update({
        where: { id: account.id },
        data: { resumeUrl: `/api/mobile/resumes/${encodeURIComponent(account.id)}/url?redirect=1` },
      });
      if (rows.length) {
        await (prisma as any).$transaction(async (tx: any) => {
          const current = rows[0];
          await tx.candidateResume.update({
            where: { id: current.id },
            data: { storageKey: account.resumePath },
          });
          await tx.candidateResume.deleteMany({
            where: { candidateAccountId: account.id, id: { not: current.id } },
          });
        });
      }
      for (const row of rows) {
        if (row.storageKey && row.storageKey !== account.resumePath) {
          try {
            await deletePdfFromSupabaseStorage(row.storageKey);
          } catch (error) {
            console.error(`Could not remove duplicate legacy resume for candidate ${account.id}:`, error);
          }
        }
      }
      continue;
    }

    let sourceRow: any | undefined;
    let pdf: Buffer | null = null;
    for (const row of rows) {
      if (!row.storageKey) continue;
      try {
        pdf = decodeDataUri(row.storageKey) || (await downloadPdfFromSupabaseStorage(row.storageKey));
      } catch (error) {
        console.error(`Could not read legacy resume for candidate ${account.id}:`, error);
      }
      if (pdf?.subarray(0, 5).toString('ascii') === '%PDF-') {
        sourceRow = row;
        break;
      }
      pdf = null;
    }
    if (!pdf && accountUrl?.startsWith('data:')) {
      const fromAccount = decodeDataUri(accountUrl);
      if (fromAccount?.subarray(0, 5).toString('ascii') === '%PDF-') pdf = fromAccount;
    }

    if (pdf && pdf.byteLength > MAX_RESUME_BYTES) {
      console.error(`Legacy resume exceeds 5 MB for candidate ${account.id}; clearing it for re-upload.`);
      pdf = null;
    }

    if (!pdf) {
      await (prisma as any).candidateAccount.update({
        where: { id: account.id },
        data: {
          resumeUrl: null,
          resumePath: null,
          resumeFileName: null,
          resumeSize: null,
          resumeUploadedAt: null,
        },
      });
      await (prisma as any).candidateResume.deleteMany({ where: { candidateAccountId: account.id } });
      if (account.email) {
        await prisma.candidate.updateMany({ where: { email: account.email }, data: { resumeUrl: null } });
      }
      for (const row of rows) {
        if (row.storageKey) {
          try {
            await deletePdfFromSupabaseStorage(row.storageKey);
          } catch (error) {
            console.error(`Could not remove unreadable legacy resume for candidate ${account.id}:`, error);
          }
        }
      }
      reupload.push(account.id);
      continue;
    }

    const fileName = sourceRow?.fileName || account.resumeFileName || 'resume.pdf';
    const uploaded = await uploadPdfToSupabaseStorage(account.id, fileName, pdf);
    const uploadedAt = sourceRow?.uploadedAt || account.resumeUploadedAt || new Date();
    const oldKeys = rows.map((row) => row.storageKey).filter(Boolean);

    await (prisma as any).$transaction(async (tx: any) => {
      if (sourceRow) {
        await tx.candidateResume.update({
          where: { id: sourceRow.id },
          data: {
            fileName,
            fileType: 'PDF',
            fileSize: pdf!.byteLength,
            storageKey: uploaded.storageKey,
            uploadedAt,
          },
        });
        await tx.candidateResume.deleteMany({
          where: { candidateAccountId: account.id, id: { not: sourceRow.id } },
        });
      } else {
        const record = await tx.candidateResume.create({
          data: {
            candidateAccountId: account.id,
            fileName,
            fileType: 'PDF',
            fileSize: pdf!.byteLength,
            storageKey: uploaded.storageKey,
            uploadedAt,
            parsingStatus: 'pending',
          },
        });
        await tx.candidateResume.deleteMany({
          where: { candidateAccountId: account.id, id: { not: record.id } },
        });
      }
      const signedResumeUrl = await createSignedResumeUrl(uploaded.storageKey);
      await tx.candidateAccount.update({
        where: { id: account.id },
        data: {
          resumePath: uploaded.storageKey,
          resumeFileName: fileName,
          resumeSize: pdf!.byteLength,
          resumeUploadedAt: uploadedAt,
          resumeUrl: signedResumeUrl,
        },
      });
      if (account.email) {
        await tx.candidate.updateMany({
          where: { email: account.email },
          data: { resumeUrl: signedResumeUrl },
        });
      }
    });

    for (const key of oldKeys) {
      if (key !== uploaded.storageKey) {
        try {
          await deletePdfFromSupabaseStorage(key);
        } catch (error) {
          console.error(`Could not remove legacy resume object for candidate ${account.id}:`, error);
        }
      }
    }
    migrated += 1;
  }

  return { migrated, reupload };
}

async function clearLegacyCrmResumeUrls() {
  const legacyRows = await prisma.candidate.findMany({
    where: {
      OR: [
        { resumeUrl: { startsWith: 'data:' } },
        { resumeUrl: '/api/mobile/me/resume/file' },
      ],
    },
    select: { id: true, email: true },
  });
  let cleared = 0;
  for (const candidate of legacyRows) {
    const account = await (prisma as any).candidateAccount.findUnique({
      where: { email: candidate.email },
      select: { id: true, resumePath: true },
    });
    const resumeUrl = isStoragePath(account?.resumePath, 'resumes', account?.id || '')
      ? `/api/mobile/resumes/${encodeURIComponent(account.id)}/url?redirect=1`
      : null;
    await prisma.candidate.update({
      where: { id: candidate.id },
      data: { resumeUrl },
    });
    if (!resumeUrl) cleared += 1;
  }
  return { inspected: legacyRows.length, cleared };
}

async function main() {
  if (backupOnly) {
    await createBackup();
    return;
  }
  if (apply && !isSupabaseStorageConfigured()) {
    throw new Error('Apply mode requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the backend .env.');
  }
  if (apply) await createBackup();
  if (!apply) {
    const [legacyAccounts, legacyResumes] = await Promise.all([
      prisma.$queryRaw<Array<{ id: string; photoUrl: string | null; resumeUrl: string | null }>>`
        SELECT id, "photoUrl", "resumeUrl" FROM "CandidateAccount"
      `,
      prisma.$queryRaw<Array<{ candidateAccountId: string; storageKey: string }>>`
        SELECT "candidateAccountId", "storageKey" FROM "CandidateResume"
      `,
    ]);
    const photoCount = legacyAccounts.filter(
      (account) => typeof account.photoUrl === 'string' && account.photoUrl.startsWith('data:image/')
    ).length;
    const resumeCount = legacyAccounts.filter((account) => {
      const rows = legacyResumes.filter((row) => row.candidateAccountId === account.id);
      return (
        account.resumeUrl === '/api/mobile/me/resume/file' ||
        account.resumeUrl?.startsWith('data:') ||
        rows.some((row) => row.storageKey?.startsWith('data:'))
      );
    }).length;
    console.log(`Dry run: ${photoCount} base64 photo(s), ${resumeCount} candidate resume(s) need inspection.`);
    console.log('No rows or Storage objects were changed. Re-run with --apply --backup "<new backup path>" to migrate.');
    return;
  }

  const [accounts, resumes] = await Promise.all([
    (prisma as any).candidateAccount.findMany(),
    (prisma as any).candidateResume.findMany(),
  ]);
  const photos = await migratePhotos(accounts);
  const resumesResult = await migrateResumes(accounts, resumes);
  const crmCleanup = await clearLegacyCrmResumeUrls();
  console.log(`Photos migrated: ${photos.migrated}; photos cleared for re-upload: ${photos.failed.length}.`);
  console.log(`Resumes migrated: ${resumesResult.migrated}; re-upload required for: ${resumesResult.reupload.length}.`);
  console.log(`Legacy CRM resume URL rows cleaned: ${crmCleanup.inspected}; without an account resume: ${crmCleanup.cleared}.`);
  if (photos.failed.length) console.log(`Photo re-upload candidate IDs: ${photos.failed.join(', ')}`);
  if (resumesResult.reupload.length) console.log(`Resume re-upload candidate IDs: ${resumesResult.reupload.join(', ')}`);
  if (photos.failed.length || resumesResult.reupload.length) process.exitCode = 2;
}

main()
  .catch((error) => {
    console.error('Candidate Storage migration failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
