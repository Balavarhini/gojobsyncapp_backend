import { NextRequest } from 'next/server';
import { GET as webGet, POST as webPost } from '@/app/api/candidate-auth/applications/route';
import { requireCandidate, forward } from '@/lib/mobileApi';

// GET  -> my applications          POST { requirementId, coverNote? } -> apply
export async function GET(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  return webGet(forward(req, auth.candidateId, { method: 'GET' }));
}

export async function POST(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => ({}));
  return webPost(forward(req, auth.candidateId, {
    method: 'POST',
    body: { requirementId: body.requirementId, coverNote: body.coverNote },
  }));
}
