import { NextRequest } from 'next/server';
import { GET as webGet, POST as webPost } from '@/app/api/candidate-auth/messages/route';
import { requireCandidate, forward } from '@/lib/mobileApi';

// GET -> conversation with HR (marks HR messages read)    POST { message } -> send
export async function GET(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  return webGet(forward(req, auth.candidateId, { method: 'GET', query: { markRead: 'true' } }));
}

export async function POST(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => ({}));
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';
  return webPost(forward(req, auth.candidateId, { method: 'POST', body: { message } }));
}
