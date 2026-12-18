import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { verifyUserAuth } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ['super_admin', 'super_admin_erp', 'admin', 'admin_erp', 'marketing', 'founder']);
    if (!auth.success) return auth.response!;

    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/jpg'];
    if (!allowed.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp|svg)$/i)) {
      return NextResponse.json(
        { error: 'Only JPG, PNG, WEBP, or SVG images are allowed' },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Image size must be less than 10MB' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Generate filename
    const extMatch = file.name.match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const filename = `poster-${Date.now()}.${ext}`;

    const mime = file.type || (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'svg' ? 'image/svg+xml' : 'image/jpeg');
    const base64Str = buffer.toString('base64');

    // Attempt to write to local filesystem if writable (e.g. local development)
    try {
      const targetDir = path.join(process.cwd(), 'public', 'images', 'jobfair');
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      const filePath = path.join(targetDir, filename);
      await fs.promises.writeFile(filePath, buffer);

      // Also overwrite fallback file so legacy fallbacks never show old artwork
      try {
        await fs.promises.writeFile(path.join(targetDir, 'mega-job-fair-2026.jpg'), buffer);
      } catch (copyErr) {
        console.warn('Could not overwrite fallback mega-job-fair-2026.jpg:', copyErr);
      }
    } catch (fsErr) {
      // In serverless environments (e.g., AWS Lambda, Vercel), /var/task is read-only (EROFS).
      // We gracefully continue because the image data is stored in PostgreSQL and served via /api/ads/poster-image.
      console.warn('Filesystem is read-only (serverless environment). Storing poster in database instead:', fsErr);
    }

    const publicUrl = `/api/ads/poster-image?t=${Date.now()}`;

    // Auto-update SitePopupConfig in DB so uploaded image takes effect everywhere immediately
    try {
      const { prisma } = await import('@/lib/db');

      // Ensure columns exist safely in PostgreSQL
      try {
        await (prisma as any).$executeRawUnsafe(
          'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "posterImageData" TEXT'
        );
        await (prisma as any).$executeRawUnsafe(
          'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "posterImageMime" TEXT'
        );
      } catch (colErr) {
        console.warn('Could not verify/add posterImageData columns:', colErr);
      }

      const rows: any[] = await (prisma as any).$queryRawUnsafe(
        'SELECT id FROM "SitePopupConfig" ORDER BY "updatedAt" DESC LIMIT 1'
      );
      const existing = rows && rows.length > 0 ? rows[0] : null;

      if (existing?.id) {
        await (prisma as any).$executeRawUnsafe(
          `UPDATE "SitePopupConfig" 
           SET "posterImageUrl" = $1, "posterImageData" = $2, "posterImageMime" = $3, "updatedAt" = NOW() 
           WHERE id = $4`,
          publicUrl,
          base64Str,
          mime,
          existing.id
        );
      } else {
        await (prisma as any).$executeRawUnsafe(
          `INSERT INTO "SitePopupConfig" (
            id, "standardPopupActive", "megaJobFairActive", "megaJobFairBannerActive",
            "megaJobFairTitle", "megaJobFairSubtitle", "megaJobFairVenue", "eventDate",
            "megaJobFairFee", "megaJobFairHelpline", "megaJobFairWebsite", "posterImageUrl",
            "posterImageData", "posterImageMime", "updatedAt", "createdAt"
          ) VALUES (
            $1, true, false, true,
            'MEGA JOB FAIR 2026', '500+ Companies | Tech & Non-Tech Domains', 'Dr. M.G.R. University', '12 December 2026',
            99.0, '7305940312', 'www.gojobsync.com', $2,
            $3, $4, NOW(), NOW()
          )`,
          `cfg_${Date.now()}`,
          publicUrl,
          base64Str,
          mime
        );
      }
    } catch (dbErr) {
      console.warn('Could not auto-update SitePopupConfig in DB during upload:', dbErr);
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename,
    });
  } catch (error: any) {
    console.error('Error uploading job fair poster:', error);
    return NextResponse.json(
      { error: 'Upload failed: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
