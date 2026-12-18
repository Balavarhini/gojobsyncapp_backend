import { NextRequest, NextResponse, after } from 'next/server';
import { runDailyProfileReminderChunk } from '@/lib/bulkJobMailer';

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized: Invalid cron secret' }, { status: 401 });
  }

  try {
    const dispatchOrigin = req.nextUrl.origin;
    const syncMode = req.nextUrl.searchParams.get('sync') === '1';

    if (syncMode) {
      const result = await runDailyProfileReminderChunk({ dispatchOrigin });
      return NextResponse.json({ success: true, mode: 'profile-reminder-sync', ...result });
    }

    after(async () => {
      try {
        await runDailyProfileReminderChunk({ dispatchOrigin });
      } catch (err) {
        console.error('[Cron daily-profile-reminder] Background error:', err);
      }
    });

    return NextResponse.json({
      success: true,
      queued: true,
      mode: 'profile-reminder',
      message: 'Daily profile reminder dispatch queued cleanly.',
    });
  } catch (error: any) {
    console.error('Error running daily reminder cron:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
