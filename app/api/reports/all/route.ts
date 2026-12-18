import { NextRequest, NextResponse } from 'next/server';
import { getAllDailyReports, reviewDailyReport, getIstDateString } from '@/lib/reports';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') || getIstDateString();
    const department = searchParams.get('department') || undefined;
    const role = searchParams.get('role') || undefined;
    const search = searchParams.get('search') || undefined;

    const result = await getAllDailyReports({
      date,
      department,
      role,
      search,
    });

    return NextResponse.json(result, {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Error fetching all daily reports:', error);
    return NextResponse.json(
      {
        reports: [],
        missingEmployees: [],
        error: error.message || 'Failed to fetch reports',
      },
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { reportId, feedback, reviewerName, replyTo } = body;

    if (!reportId || !feedback) {
      return NextResponse.json({ error: 'Report ID and feedback are required' }, { status: 400 });
    }

    const updated = await reviewDailyReport(reportId, feedback, reviewerName || 'Super Admin', replyTo);
    return NextResponse.json({ success: true, updated });
  } catch (error: any) {
    console.error('Error reviewing report:', error);
    return NextResponse.json({ error: error.message || 'Failed to review report' }, { status: 500 });
  }
}
