import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    // Ensure columns exist safely in PostgreSQL
    try {
      await (prisma as any).$executeRawUnsafe(
        'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "posterImageData" TEXT'
      );
      await (prisma as any).$executeRawUnsafe(
        'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "posterImageMime" TEXT'
      );
    } catch {}

    const rows: any[] = await (prisma as any).$queryRawUnsafe(
      'SELECT "posterImageData", "posterImageMime" FROM "SitePopupConfig" WHERE "posterImageData" IS NOT NULL AND "posterImageData" != \'\' ORDER BY "updatedAt" DESC LIMIT 1'
    );

    if (rows && rows.length > 0 && rows[0].posterImageData) {
      const mime = rows[0].posterImageMime || 'image/png';
      const cleanBase64 = rows[0].posterImageData.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': mime,
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      });
    }

    // Fallback: Check if static fallback file exists on disk
    try {
      const fallbackPath = path.join(process.cwd(), 'public', 'images', 'jobfair', 'mega-job-fair-2026.jpg');
      if (fs.existsSync(fallbackPath)) {
        const fileBuffer = await fs.promises.readFile(fallbackPath);
        return new NextResponse(fileBuffer, {
          status: 200,
          headers: {
            'Content-Type': 'image/jpeg',
            'Content-Length': fileBuffer.length.toString(),
            'Cache-Control': 'public, max-age=86400',
          },
        });
      }
    } catch {}

    // Final fallback: redirect to static URL
    return NextResponse.redirect(new URL('/images/jobfair/mega-job-fair-2026.jpg', req.url));
  } catch (error) {
    console.error('Error serving poster image:', error);
    return NextResponse.redirect(new URL('/images/jobfair/mega-job-fair-2026.jpg', req.url));
  }
}
