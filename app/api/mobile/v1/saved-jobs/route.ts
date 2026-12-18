import { NextRequest } from 'next/server';
import { GET as webGet, POST as webPost, DELETE as webDelete } from '@/app/api/candidate-auth/saved-jobs/route';
import { requireCandidate, forward } from '@/lib/mobileApi';

// GET -> saved jobs   POST { jobId } -> save   DELETE ?jobId= -> unsave
export async function GET(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  return webGet(forward(req, auth.candidateId, { method: 'GET' }));
}

export async function POST(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => ({}));
  return webPost(forward(req, auth.candidateId, { method: 'POST', body: { jobId: body.jobId } }));
}

export async function DELETE(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;
  const jobId = new URL(req.url).searchParams.get('jobId') ?? '';
  return webDelete(forward(req, auth.candidateId, { method: 'DELETE', query: { jobId } }));
}
