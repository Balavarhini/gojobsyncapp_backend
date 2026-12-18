import { NextRequest, NextResponse } from 'next/server';
import { getUserDailyReport, getIstDateString } from '@/lib/reports';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const date = searchParams.get('date') || getIstDateString();

    if (!userId) {
      return NextResponse.json({ hasSubmittedToday: false }, { status: 200 });
    }

    const report = await getUserDailyReport(userId, date);
    return NextResponse.json({
      hasSubmittedToday: !!report,
      report,
    });
  } catch (error) {
    return NextResponse.json({ hasSubmittedToday: false }, { status: 200 });
  }
}

