import { NextRequest, NextResponse } from 'next/server';
import { verifyCandidateAuth } from '@/lib/auth';

/** Verifies the Bearer token and returns the candidate id taken from the TOKEN, never from the client. */
export async function requireCandidate(req: NextRequest) {
  const auth = await verifyCandidateAuth(req);
  if (!auth.success || !auth.data?.candidateId) {
    return {
      error: auth.response ?? NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    } as const;
  }
  return { candidateId: auth.data.candidateId, email: auth.data.email } as const;
}

export function parseSkills(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw !== 'string') return [];
  const t = raw.trim();
  if (!t) return [];
  if (t.startsWith('[')) {
    try {
      const p = JSON.parse(t);
      if (Array.isArray(p)) return p.map(String);
    } catch {}
  }
  return t.replace(/[\[\]"]/g, '').split(',').map((s) => s.trim()).filter(Boolean);
}

/** Public job shape. HR contact fields are deliberately NOT included (they are a paid feature). */
export function serializeJob(r: any, flags: { applied: boolean; saved: boolean }) {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    skills: parseSkills(r.skills),
    experience: r.experience,
    location: r.location,
    salaryRange: r.salaryRange,
    deadline: r.deadline,
    createdAt: r.createdAt,
    company: r.client?.companyName ?? 'Confidential',
    industry: r.client?.industry ?? null,
    applied: flags.applied,
    saved: flags.saved,
  };
}

/**
 * Re-uses an existing web route handler (so apply/save keep all their business logic:
 * round-robin HR assignment, emails, WhatsApp...) but forces candidateAccountId to the
 * authenticated candidate so it cannot be spoofed.
 */
export function forward(
  req: NextRequest,
  candidateId: string,
  opts: { method?: string; body?: Record<string, unknown>; query?: Record<string, string> } = {}
) {
  const url = new URL(req.url);
  url.search = '';
  for (const [k, v] of Object.entries(opts.query ?? {})) url.searchParams.set(k, v);
  url.searchParams.set('candidateAccountId', candidateId);
  const method = opts.method ?? req.method;
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  const authz = req.headers.get('authorization');
  if (authz) headers.authorization = authz; // the patched web handlers re-verify the token
  const init: { method: string; headers: Record<string, string>; body?: string } = { method, headers };
  if (opts.body) init.body = JSON.stringify({ ...opts.body, candidateAccountId: candidateId });
  return new NextRequest(url, init);
}
