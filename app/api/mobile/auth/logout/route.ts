export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { verifyCandidateAuth } from '@/lib/auth';
import { logSecurityEvent } from '@/lib/auditLog';
import { revokeMobileRefreshSessions } from '@/lib/mobileSession';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const refreshToken = typeof body?.refreshToken === 'string' ? body.refreshToken.trim() : '';
    const allDevices = body?.allDevices === true;
    const auth = await verifyCandidateAuth(req);
    const candidateId = auth.success ? auth.data?.candidateId : null;

    await revokeMobileRefreshSessions({
      refreshToken: refreshToken || null,
      candidateId: allDevices || !refreshToken ? candidateId : null,
    });

    if (candidateId) {
      await logSecurityEvent({
        actorId: candidateId,
        actorRole: 'candidate',
        action: allDevices ? 'logout_all' : 'logout',
        req,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Mobile logout error:', err);
    return NextResponse.json({ ok: true });
  }
}

