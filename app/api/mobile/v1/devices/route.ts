import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileApi';

const EXPO_TOKEN = /^Expo(nent)?PushToken\[[^\]]{10,}\]$/;

// POST { token, platform } -> register this phone for push (re-assigns it if another user logged in before)
export async function POST(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  const { token, platform } = await req.json().catch(() => ({}));
  if (typeof token !== 'string' || !EXPO_TOKEN.test(token)) {
    return NextResponse.json({ error: 'Invalid push token' }, { status: 400 });
  }
  const plat = platform === 'ios' ? 'ios' : 'android';
  await (prisma as any).deviceToken.upsert({
    where: { token },
    create: { token, platform: plat, candidateAccountId: auth.candidateId },
    update: { platform: plat, candidateAccountId: auth.candidateId },
  });
  return NextResponse.json({ ok: true });
}

// DELETE ?token=  -> unregister on logout
export async function DELETE(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  const token = new URL(req.url).searchParams.get('token');
  if (token) await (prisma as any).deviceToken.deleteMany({ where: { token, candidateAccountId: auth.candidateId } });
  return NextResponse.json({ ok: true });
}
