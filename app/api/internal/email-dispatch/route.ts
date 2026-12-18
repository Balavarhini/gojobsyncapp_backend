import { NextRequest, NextResponse, after } from 'next/server';
import {
  dispatchNewJobAlert,
  runDailyHotJobsDigestChunk,
  runDailyProfileReminderChunk,
  verifyDispatchToken,
  type DispatchEnvelope,
  type HotJobsDigestPayload,
  type NewJobAlertPayload,
} from '@/lib/bulkJobMailer';

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const headerToken = req.headers.get('x-dispatch-token');
    const authHeader = req.headers.get('authorization');
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = headerToken || body.token || bearerToken;

    const authorized = await verifyDispatchToken(token);
    if (!authorized) {
      return NextResponse.json({ error: 'Unauthorized dispatch token' }, { status: 401 });
    }

    const envelope: DispatchEnvelope = {
      mode: body.mode,
      cursor: body.cursor,
      hop: Number(body.hop || 1),
      dispatchOrigin: body.dispatchOrigin || req.nextUrl.origin,
      payload: body.payload,
    };

    if (!envelope.mode || !envelope.cursor) {
      return NextResponse.json({ error: 'Missing mode or cursor' }, { status: 400 });
    }

    after(async () => {
      try {
        if (envelope.mode === 'new-job' && envelope.payload) {
          await dispatchNewJobAlert({
            payload: envelope.payload as NewJobAlertPayload,
            cursor: envelope.cursor,
            hop: envelope.hop,
            dispatchOrigin: envelope.dispatchOrigin,
          });
        } else if (envelope.mode === 'hot-jobs-digest') {
          await runDailyHotJobsDigestChunk({
            cursor: envelope.cursor,
            hop: envelope.hop,
            dispatchOrigin: envelope.dispatchOrigin,
            snapshot: envelope.payload as HotJobsDigestPayload | undefined,
          });
        } else if (envelope.mode === 'profile-reminder') {
          await runDailyProfileReminderChunk({
            cursor: envelope.cursor,
            hop: envelope.hop,
            dispatchOrigin: envelope.dispatchOrigin,
          });
        }
      } catch (err) {
        console.error('[Internal Email Dispatch] Chunk error:', err);
      }
    });

    return NextResponse.json({ ok: true, queued: true, mode: envelope.mode, hop: envelope.hop });
  } catch (err: any) {
    console.error('[Internal Email Dispatch] Error:', err);
    return NextResponse.json({ error: err?.message || 'Internal error' }, { status: 500 });
  }
}
