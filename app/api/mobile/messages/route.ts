// GET / POST /api/mobile/messages   (candidate token required)
export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { forward, requireCandidate, requireCandidateSession } from '@/lib/mobileBridge';
import { firstZodError, mobileMessageSchema } from '@/lib/mobileValidation';
import { GET as webList, POST as webSend } from '@/app/api/candidate-auth/messages/route';

export async function GET(req: NextRequest) {
  const who = await requireCandidateSession(req);
  if ('error' in who) return who.error;
  const markRead = req.nextUrl.searchParams.get('markRead') === 'true';
  return webList(forward(req, '/api/candidate-auth/messages', {
    method: 'GET', query: { candidateAccountId: who.id, ...(markRead ? { markRead: 'true' } : {}) },
  }));
}

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const raw = await req.json().catch(() => ({}));
  const parsed = mobileMessageSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
  }
  return webSend(forward(req, '/api/candidate-auth/messages', {
    method: 'POST', body: { candidateAccountId: who.id, message: parsed.data.message },
  }));
}
