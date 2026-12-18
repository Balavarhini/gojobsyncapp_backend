import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';
import { reindexAllKnowledge } from '@/lib/ragService';

const ADMIN_ROLES = ['admin', 'ADMIN', 'superadmin', 'SUPERADMIN'];

export async function POST(req: NextRequest) {
  const auth = await verifyUserAuth(req, ADMIN_ROLES);
  if (!auth.success) return auth.response!;

  const summary = await reindexAllKnowledge();
  return NextResponse.json({ ok: true, ...summary });
}

