import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyUserAuth } from '@/lib/auth';

const DEFAULT_LOCATIONS = [
  {
    id: 'loc-chennai',
    city: 'Chennai',
    venue: 'Dr. M.G.R. Educational and Research Institute',
    eventDate: '12 December 2026',
    isComingSoon: false,
    status: 'confirmed',
    feeAmount: 99.0,
    tagCode: 'MGR',
  },
  {
    id: 'loc-coimbatore',
    city: 'Coimbatore',
    venue: 'Top Engineering College Campus',
    eventDate: 'Coming Soon',
    isComingSoon: true,
    status: 'coming_soon',
    feeAmount: 99.0,
    tagCode: 'CBE',
  },
];

const DEFAULT_CONFIG = {
  standardPopupActive: true,
  megaJobFairActive: false,
  megaJobFairBannerActive: true,
  megaJobFairTitle: 'MEGA JOB FAIR 2026',
  megaJobFairSubtitle: '500+ Companies | Tech & Non-Tech Domains',
  megaJobFairVenue: 'Dr. M.G.R. University',
  eventDate: '12 December 2026',
  megaJobFairFee: 99.0,
  megaJobFairEmployerFee: 499.0,
  megaJobFairJobseekerActive: true,
  megaJobFairEmployerActive: true,
  megaJobFairHelpline: '7305940312',
  megaJobFairWebsite: 'www.gojobsync.com',
  posterImageUrl: '/images/jobfair/poster-1792568579095.png',
  domains:
    'IT & Software, Engineering & Manufacturing, Automobile & Automotive Components, Logistics & Supply Chain, HR & Recruitment, Banking, Finance & Accounting, Sales & Marketing, BPO & Customer Support, Healthcare & Pharmaceuticals, Retail, FMCG & E-Commerce',
  tagPrefix: 'MJF-',
  megaJobFairTickerText: '',
  locationsJson: JSON.stringify(DEFAULT_LOCATIONS),
};

let hasEnsuredColumns = false;
async function ensureColumnsOnce() {
  if (hasEnsuredColumns) return;
  try {
    await (prisma as any).$executeRawUnsafe(
      'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "megaJobFairTickerText" TEXT'
    );
    await (prisma as any).$executeRawUnsafe(
      'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "locationsJson" TEXT'
    );
    await (prisma as any).$executeRawUnsafe(
      'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "posterImageData" TEXT'
    );
    await (prisma as any).$executeRawUnsafe(
      'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "posterImageMime" TEXT'
    );
    await (prisma as any).$executeRawUnsafe(
      'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "megaJobFairEmployerFee" DOUBLE PRECISION DEFAULT 499.0'
    );
    await (prisma as any).$executeRawUnsafe(
      'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "megaJobFairJobseekerActive" BOOLEAN DEFAULT true'
    );
    await (prisma as any).$executeRawUnsafe(
      'ALTER TABLE "SitePopupConfig" ADD COLUMN IF NOT EXISTS "megaJobFairEmployerActive" BOOLEAN DEFAULT true'
    );
    hasEnsuredColumns = true;
  } catch { }
}

export async function GET() {
  try {
    await ensureColumnsOnce();

    const rows: any[] = await (prisma as any).$queryRawUnsafe(
      'SELECT * FROM "SitePopupConfig" ORDER BY "updatedAt" DESC LIMIT 1'
    );

    let config = rows && rows.length > 0 ? rows[0] : null;

    if (!config) {
      config = await (prisma as any).sitePopupConfig.create({
        data: DEFAULT_CONFIG,
      });
    }

    let parsedLocations = DEFAULT_LOCATIONS;
    if (config?.locationsJson) {
      try {
        const arr = JSON.parse(config.locationsJson);
        if (Array.isArray(arr) && arr.length > 0) {
          parsedLocations = arr;
        }
      } catch { }
    }

    const sanitizedConfig = config ? { ...config } : {};
    delete sanitizedConfig.posterImageData;

    return NextResponse.json(
      {
        ...sanitizedConfig,
        locations: parsedLocations,
        locationsJson: JSON.stringify(parsedLocations),
      },
      {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching popup config:', error);
    return NextResponse.json({
      ...DEFAULT_CONFIG,
      locations: DEFAULT_LOCATIONS,
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyUserAuth(req, ['super_admin', 'super_admin_erp', 'admin', 'admin_erp']);
    if (!auth.success) return auth.response!;
    await ensureColumnsOnce();

    const body = await req.json();
    const {
      standardPopupActive,
      megaJobFairActive,
      megaJobFairBannerActive,
      megaJobFairTitle,
      megaJobFairSubtitle,
      megaJobFairVenue,
      eventDate,
      megaJobFairFee,
      megaJobFairEmployerFee,
      megaJobFairJobseekerActive,
      megaJobFairEmployerActive,
      megaJobFairHelpline,
      megaJobFairWebsite,
      posterImageUrl,
      domains,
      tagPrefix,
      megaJobFairTickerText,
      locations,
      locationsJson,
    } = body;

    const existingRows: any[] = await (prisma as any).$queryRawUnsafe(
      'SELECT id, "megaJobFairTickerText", "locationsJson" FROM "SitePopupConfig" ORDER BY "updatedAt" DESC LIMIT 1'
    );
    const existing = existingRows && existingRows.length > 0 ? existingRows[0] : null;

    let finalLocationsJson = existing?.locationsJson || JSON.stringify(DEFAULT_LOCATIONS);
    if (locationsJson && typeof locationsJson === 'string') {
      finalLocationsJson = locationsJson;
    } else if (Array.isArray(locations)) {
      finalLocationsJson = JSON.stringify(locations);
    }

    let finalPosterImageUrl = posterImageUrl || existing?.posterImageUrl || '/images/jobfair/poster-1792568579095.png';
    if (finalPosterImageUrl.startsWith('data:image/')) {
      try {
        const mimeMatch = finalPosterImageUrl.match(/^data:(image\/[^;]+);base64,/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/png';
        const rawBase64 = finalPosterImageUrl.replace(/^data:[^;]+;base64,/, '');
        finalPosterImageUrl = `/api/ads/poster-image?t=${Date.now()}`;
        if (existing?.id) {
          await (prisma as any).$executeRawUnsafe(
            `UPDATE "SitePopupConfig" SET "posterImageData" = $1, "posterImageMime" = $2 WHERE id = $3`,
            rawBase64,
            mime,
            existing.id
          );
        }
      } catch (inlineErr) {
        console.warn('Could not store inline poster data:', inlineErr);
      }
    }

    const parsedFee =
      typeof megaJobFairFee === 'number'
        ? megaJobFairFee
        : megaJobFairFee !== undefined && megaJobFairFee !== null && megaJobFairFee !== ''
          ? parseFloat(megaJobFairFee)
          : 99.0;
    const finalMegaJobFairFee = isNaN(parsedFee) ? 99.0 : Math.max(0, parsedFee);

    const parsedEmployerFee =
      typeof megaJobFairEmployerFee === 'number'
        ? megaJobFairEmployerFee
        : megaJobFairEmployerFee !== undefined && megaJobFairEmployerFee !== null && megaJobFairEmployerFee !== ''
          ? parseFloat(megaJobFairEmployerFee)
          : 499.0;
    const finalMegaJobFairEmployerFee = isNaN(parsedEmployerFee) ? 499.0 : Math.max(0, parsedEmployerFee);

    const dataToSave = {
      standardPopupActive: standardPopupActive ?? true,
      megaJobFairActive: megaJobFairActive ?? false,
      megaJobFairBannerActive: megaJobFairBannerActive ?? false,
      megaJobFairTitle: megaJobFairTitle || 'MEGA JOB FAIR 2026',
      megaJobFairSubtitle: megaJobFairSubtitle || '500+ Companies | Tech & Non-Tech Domains',
      megaJobFairVenue: megaJobFairVenue || 'Dr. M.G.R. University',
      eventDate: eventDate || '12 December 2026',
      megaJobFairFee: finalMegaJobFairFee,
      megaJobFairEmployerFee: finalMegaJobFairEmployerFee,
      megaJobFairJobseekerActive: megaJobFairJobseekerActive !== undefined ? Boolean(megaJobFairJobseekerActive) : true,
      megaJobFairEmployerActive: megaJobFairEmployerActive !== undefined ? Boolean(megaJobFairEmployerActive) : true,
      megaJobFairHelpline: megaJobFairHelpline || '7305940312',
      megaJobFairWebsite: megaJobFairWebsite || 'www.gojobsync.com',
      posterImageUrl: finalPosterImageUrl,
      domains: domains || DEFAULT_CONFIG.domains,
      tagPrefix: tagPrefix || 'MJF-',
      megaJobFairTickerText:
        megaJobFairTickerText !== undefined
          ? megaJobFairTickerText
          : (existing?.megaJobFairTickerText ?? null),
      locationsJson: finalLocationsJson,
    };

    if (existing) {
      await (prisma as any).$executeRawUnsafe(
        `UPDATE "SitePopupConfig" SET 
          "standardPopupActive" = $1,
          "megaJobFairActive" = $2,
          "megaJobFairBannerActive" = $3,
          "megaJobFairTitle" = $4,
          "megaJobFairSubtitle" = $5,
          "megaJobFairVenue" = $6,
          "eventDate" = $7,
          "megaJobFairFee" = $8,
          "megaJobFairEmployerFee" = $9,
          "megaJobFairHelpline" = $10,
          "megaJobFairWebsite" = $11,
          "posterImageUrl" = $12,
          "domains" = $13,
          "tagPrefix" = $14,
          "megaJobFairTickerText" = $15,
          "locationsJson" = $16,
          "megaJobFairJobseekerActive" = $17,
          "megaJobFairEmployerActive" = $18,
          "updatedAt" = NOW()
        WHERE id = $19`,
        dataToSave.standardPopupActive,
        dataToSave.megaJobFairActive,
        dataToSave.megaJobFairBannerActive,
        dataToSave.megaJobFairTitle,
        dataToSave.megaJobFairSubtitle,
        dataToSave.megaJobFairVenue,
        dataToSave.eventDate,
        dataToSave.megaJobFairFee,
        dataToSave.megaJobFairEmployerFee,
        dataToSave.megaJobFairHelpline,
        dataToSave.megaJobFairWebsite,
        dataToSave.posterImageUrl,
        dataToSave.domains,
        dataToSave.tagPrefix,
        dataToSave.megaJobFairTickerText,
        dataToSave.locationsJson,
        dataToSave.megaJobFairJobseekerActive,
        dataToSave.megaJobFairEmployerActive,
        existing.id
      );
    } else {
      await (prisma as any).$executeRawUnsafe(
        `INSERT INTO "SitePopupConfig" (
          id,
          "standardPopupActive",
          "megaJobFairActive",
          "megaJobFairBannerActive",
          "megaJobFairTitle",
          "megaJobFairSubtitle",
          "megaJobFairVenue",
          "eventDate",
          "megaJobFairFee",
          "megaJobFairEmployerFee",
          "megaJobFairHelpline",
          "megaJobFairWebsite",
          "posterImageUrl",
          "domains",
          "tagPrefix",
          "megaJobFairTickerText",
          "locationsJson",
          "megaJobFairJobseekerActive",
          "megaJobFairEmployerActive",
          "updatedAt",
          "createdAt"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, NOW(), NOW()
        )`,
        `cfg_${Date.now()}`,
        dataToSave.standardPopupActive,
        dataToSave.megaJobFairActive,
        dataToSave.megaJobFairBannerActive,
        dataToSave.megaJobFairTitle,
        dataToSave.megaJobFairSubtitle,
        dataToSave.megaJobFairVenue,
        dataToSave.eventDate,
        dataToSave.megaJobFairFee,
        dataToSave.megaJobFairEmployerFee,
        dataToSave.megaJobFairHelpline,
        dataToSave.megaJobFairWebsite,
        dataToSave.posterImageUrl,
        dataToSave.domains,
        dataToSave.tagPrefix,
        dataToSave.megaJobFairTickerText,
        dataToSave.locationsJson,
        dataToSave.megaJobFairJobseekerActive,
        dataToSave.megaJobFairEmployerActive
      );
    }

    const updatedRows: any[] = await (prisma as any).$queryRawUnsafe(
      'SELECT * FROM "SitePopupConfig" ORDER BY "updatedAt" DESC LIMIT 1'
    );
    const savedConfig = updatedRows && updatedRows.length > 0 ? updatedRows[0] : dataToSave;

    let parsedLocations = DEFAULT_LOCATIONS;
    if (savedConfig?.locationsJson) {
      try {
        const arr = JSON.parse(savedConfig.locationsJson);
        if (Array.isArray(arr) && arr.length > 0) {
          parsedLocations = arr;
        }
      } catch { }
    }

    const sanitizedSavedConfig = savedConfig ? { ...savedConfig } : {};
    delete sanitizedSavedConfig.posterImageData;

    return NextResponse.json({
      success: true,
      config: {
        ...sanitizedSavedConfig,
        locations: parsedLocations,
      },
    });
  } catch (error: any) {
    console.error('Error saving popup config:', error);
    return NextResponse.json(
      { error: 'Failed to update popup configuration', details: error.message },
      { status: 500 }
    );
  }
}
