// lib/mobileBridge.ts  (NEW FILE — copy into your Next.js repo's /lib)
// Helpers for the /api/mobile/* routes. The candidate id ALWAYS comes from the
// verified JWT, never from the query string/body (the older candidate-auth
// routes trust a client-supplied candidateAccountId, which anyone could change).
import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { formatJobDescription, parseJobApplyInfo } from '@/lib/jobApplyUtils';
import {
  AVATAR_SIGNED_URL_TTL_SECONDS,
  createSignedAvatarUrl,
  isSupabaseStorageConfigured,
} from '@/lib/supabaseStorage';

export { requireRole };

export async function resolveCandidatePhotoSignedUrl(account: {
  id?: string | null;
  photoPath?: string | null;
  photoUrl?: string | null;
  updatedAt?: Date | string | null;
}): Promise<string | null> {
  if (account?.photoPath && isSupabaseStorageConfigured()) {
    try {
      return await createSignedAvatarUrl(account.photoPath, AVATAR_SIGNED_URL_TTL_SECONDS);
    } catch (err) {
      console.error('Failed to sign candidate avatar URL:', err);
    }
  }
  return sanitizeCandidatePhotoUrl(account);
}

export function sanitizeCandidatePhotoUrl(account: {
  id?: string | null;
  photoUrl?: string | null;
  updatedAt?: Date | string | null;
}): string | null {
  const raw = account?.photoUrl;
  if (!raw || typeof raw !== 'string') return null;
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) {
    return raw;
  }
  if (raw.startsWith('data:image/') && account?.id) {
    const v = account.updatedAt ? new Date(account.updatedAt).getTime() : 0;
    return `/api/mobile/me/photo?uid=${encodeURIComponent(account.id)}${v ? `&v=${v}` : ''}`;
  }
  return null;
}

export async function requireCandidateSession(
  req: NextRequest
): Promise<{ id: string; email: string } | { error: NextResponse }> {
  const auth = await requireRole(req, 'candidate');
  if ('error' in auth) return auth;
  if (auth.role !== 'candidate') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { id: auth.id, email: auth.email };
}

export async function requireCandidate(
  req: NextRequest
): Promise<{ id: string; email: string } | { error: NextResponse }> {
  const auth = await requireRole(req, 'candidate');
  if ('error' in auth) return auth;
  if (auth.role !== 'candidate') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: auth.id },
    select: { emailVerified: true },
  });
  if (!account || !account.emailVerified) {
    return {
      error: NextResponse.json(
        {
          error: 'Please verify your email address before continuing.',
          code: 'EMAIL_NOT_VERIFIED',
        },
        { status: 403 }
      ),
    };
  }
  return { id: auth.id, email: auth.email };
}

/** Build a request for an existing handler, forwarding only the auth header. */
export function forward(
  req: NextRequest,
  path: string,
  init: { method: string; query?: Record<string, string>; body?: unknown }
) {
  const url = new URL(path, req.url);
  Object.entries(init.query ?? {}).forEach(([k, v]) => url.searchParams.set(k, v));
  const headers = new Headers({ 'content-type': 'application/json' });
  const a = req.headers.get('authorization');
  if (a) headers.set('authorization', a);
  return new NextRequest(url, {
    method: init.method,
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
}

// Only these columns ever leave the server. HR contact fields (hrEmail, hrPhone,
// hrWhatsapp) are deliberately excluded: the web app sells them as a paid package.
export const JOB_SELECT = {
  id: true, title: true, description: true, skills: true, experience: true,
  location: true, salaryRange: true, positions: true, deadline: true, createdAt: true,
  client: { select: { companyName: true, industry: true } },
} as const;

function parseSkills(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw !== 'string') return [];
  const t = raw.trim();
  if (t.startsWith('[')) {
    try { const p = JSON.parse(t); if (Array.isArray(p)) return p.map(String); } catch { /* fall through */ }
  }
  return t.replace(/[\[\]"]/g, '').split(',').map((s) => s.trim()).filter(Boolean);
}

export function toMobileJob(r: any) {
  const apply = parseJobApplyInfo(r.description);
  return {
    id: r.id,
    title: r.title,
    company: r.client?.companyName ?? null,
    industry: r.client?.industry ?? null,
    location: r.location,
    salaryRange: r.salaryRange,
    experience: r.experience,
    skills: parseSkills(r.skills),
    positions: r.positions,
    deadline: r.deadline,
    createdAt: r.createdAt,
    description: formatJobDescription(r.description),
    isExternal: apply.isExternal,
    applyUrl: apply.applyUrl,
  };
}
