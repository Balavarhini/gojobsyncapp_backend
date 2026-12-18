export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireCandidateSession } from '@/lib/mobileBridge';
import { getUserEntitlements } from '@/lib/userEntitlements';

export async function GET(req: NextRequest) {
  const who = await requireCandidateSession(req);
  if ('error' in who) return who.error;

  const entitlements = await getUserEntitlements(who.id);
  return NextResponse.json(entitlements, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

