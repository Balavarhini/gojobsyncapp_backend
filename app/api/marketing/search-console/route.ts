import { NextResponse } from 'next/server';
import getSearchConsoleClient, { SITE_URL } from '@/lib/gsc';

/**
 * GET /api/marketing/search-console
 * Query params:
 *   type = 'analytics' | 'pages' | 'coverage'  (default: 'analytics')
 *   days = 28 | 7 | 90                           (default: 28)
 */
export async function GET(request: Request) {
  if (!process.env.GSC_SERVICE_ACCOUNT_EMAIL || !process.env.GSC_PRIVATE_KEY || !SITE_URL) {
    return NextResponse.json(
      { error: 'Google Search Console is not configured. Set GSC_SERVICE_ACCOUNT_EMAIL, GSC_PRIVATE_KEY and GSC_SITE_URL in .env.' },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') ?? 'analytics';
  const days = parseInt(searchParams.get('days') ?? '28', 10);

  // Build date range
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - days);
  const fmt = (d: Date) => d.toISOString().split('T')[0];

  try {
    const sc = getSearchConsoleClient();

    if (type === 'analytics') {
      // Top queries + pages combined
      const [queriesRes, pagesRes] = await Promise.all([
        sc.searchanalytics.query({
          siteUrl: SITE_URL,
          requestBody: {
            startDate: fmt(startDate),
            endDate: fmt(endDate),
            dimensions: ['query'],
            rowLimit: 20,
          },
        }),
        sc.searchanalytics.query({
          siteUrl: SITE_URL,
          requestBody: {
            startDate: fmt(startDate),
            endDate: fmt(endDate),
            dimensions: ['page'],
            rowLimit: 10,
          },
        }),
      ]);

      return NextResponse.json({
        keywords: (queriesRes.data.rows ?? []).map(r => ({
          keyword: r.keys?.[0] ?? '',
          clicks: r.clicks ?? 0,
          impressions: r.impressions ?? 0,
          ctr: `${((r.ctr ?? 0) * 100).toFixed(1)}%`,
          position: parseFloat((r.position ?? 0).toFixed(1)),
        })),
        pages: (pagesRes.data.rows ?? []).map(r => ({
          page: (r.keys?.[0] ?? '').replace(SITE_URL, '/'),
          sessions: r.clicks ?? 0,
          impressions: r.impressions ?? 0,
          ctr: `${((r.ctr ?? 0) * 100).toFixed(1)}%`,
          position: parseFloat((r.position ?? 0).toFixed(1)),
        })),
      });
    }

    if (type === 'coverage') {
      const res = await sc.urlInspection.index.inspect({
        requestBody: {
          inspectionUrl: SITE_URL,
          siteUrl: SITE_URL,
        },
      });
      return NextResponse.json(res.data);
    }

    return NextResponse.json({ error: 'Unknown type' }, { status: 400 });
  } catch (err: any) {
    console.error('[GSC API Error]', err.message);
    return NextResponse.json({ error: err.message ?? 'Failed to fetch GSC data' }, { status: 500 });
  }
}
