import { NextRequest, NextResponse, after } from 'next/server';
import { runDailyHotJobsDigestChunk } from '@/lib/bulkJobMailer';

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized: Invalid cron secret' }, { status: 401 });
    }

    const dispatchOrigin = req.nextUrl.origin;
    const syncMode = req.nextUrl.searchParams.get('sync') === '1';

    if (syncMode) {
      const result = await runDailyHotJobsDigestChunk({ dispatchOrigin });
      return NextResponse.json({
        success: true,
        mode: 'hot-jobs-digest-sync',
        ...result,
      });
    }

    after(async () => {
      try {
        await runDailyHotJobsDigestChunk({ dispatchOrigin });
      } catch (err) {
        console.error('[Cron daily-job-reminder] Background digest error:', err);
      }
    });

    return NextResponse.json({
      success: true,
      queued: true,
      mode: 'hot-jobs-digest',
      message: 'Daily 10:00 AM Hot Jobs Digest triggered for all deliverable candidates.',
    });
  } catch (error: any) {
    console.error('Error running daily job reminder cron:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
