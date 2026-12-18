export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

type SeasonalRow = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  active: boolean;
  bannerText: string;
};

function getIstDateStrings() {
  const ist = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const y = ist.getFullYear();
  const m = String(ist.getMonth() + 1).padStart(2, '0');
  const d = String(ist.getDate()).padStart(2, '0');
  return { full: `${y}-${m}-${d}`, mmdd: `${m}-${d}` };
}

function isDateInRange(start: string, end: string, full: string, mmdd: string): boolean {
  // Exact YYYY-MM-DD range (for Diwali / Pongal or preview overrides)
  if (/^\d{4}-\d{2}-\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}$/.test(end)) {
    return full >= start && full <= end;
  }
  // Recurring MM-DD range (supports year wrap like 12-31 to 01-07)
  if (/^\d{2}-\d{2}$/.test(start) && /^\d{2}-\d{2}$/.test(end)) {
    if (start <= end) return mmdd >= start && mmdd <= end;
    return mmdd >= start || mmdd <= end;
  }
  return false;
}

export async function GET() {
  try {
    const rows = await prisma.$queryRaw<SeasonalRow[]>`
      SELECT "id", "name", "startDate", "endDate", "active", "bannerText"
      FROM "seasonal_theme"
      WHERE "active" = true
    `.catch(() => []);

    const { full, mmdd } = getIstDateStrings();
    const matched = rows.find((r) => isDateInRange(r.startDate.trim(), r.endDate.trim(), full, mmdd)) || null;

    return NextResponse.json(
      {
        theme: matched
          ? {
              name: matched.name,
              bannerText: matched.bannerText,
              startDate: matched.startDate,
              endDate: matched.endDate,
            }
          : null,
      },
      { headers: { 'Cache-Control': 'public, max-age=60' } }
    );
  } catch (err) {
    console.error('Seasonal theme error:', err);
    return NextResponse.json({ theme: null });
  }
}

