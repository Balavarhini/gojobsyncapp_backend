import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { signCandidateToken } from '@/lib/auth';
import { requireCandidate } from '@/lib/mobileBridge';

type HandoffEntry = {
  candidateId: string;
  email: string;
  name: string;
  redirectPath: string;
  expiresAt: number;
};

const globalStore = globalThis as unknown as {
  __gojobsyncWebHandoffs?: Map<string, HandoffEntry>;
};

function getHandoffStore(): Map<string, HandoffEntry> {
  if (!globalStore.__gojobsyncWebHandoffs) {
    globalStore.__gojobsyncWebHandoffs = new Map<string, HandoffEntry>();
  }
  const now = Date.now();
  for (const [k, v] of globalStore.__gojobsyncWebHandoffs.entries()) {
    if (v.expiresAt <= now) {
      globalStore.__gojobsyncWebHandoffs.delete(k);
    }
  }
  return globalStore.__gojobsyncWebHandoffs;
}

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  let redirectPath = '/careers/portfolio';
  try {
    const body = await req.json();
    const candidatePath = String(body?.redirectPath || '').trim();
    if (
      candidatePath.startsWith('/careers') ||
      candidatePath.startsWith('/api/candidate/invoices/')
    ) {
      redirectPath = candidatePath;
    }
  } catch {
    // default to /careers/portfolio
  }

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: { id: true, email: true, name: true },
  });
  if (!account) {
    return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
  }

  const code = crypto.randomBytes(24).toString('hex');
  const store = getHandoffStore();
  store.set(code, {
    candidateId: account.id,
    email: account.email,
    name: account.name || 'Candidate',
    redirectPath,
    expiresAt: Date.now() + 90 * 1000,
  });

  return NextResponse.json({
    ok: true,
    handoffUrl: `/api/mobile/me/web-session?code=${code}`,
  });
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code') || '';
  const store = getHandoffStore();
  const entry = code ? store.get(code) : undefined;
  if (code) store.delete(code); // single-use

  if (!entry || entry.expiresAt <= Date.now()) {
    return NextResponse.redirect(new URL('/careers/login?redirect=/careers/portfolio', req.url));
  }

  const jwt = await signCandidateToken({
    id: entry.candidateId,
    email: entry.email,
    name: entry.name,
  });

  const res = NextResponse.redirect(new URL(entry.redirectPath, req.url));
  const hostHeader = (req.headers.get('host') || req.nextUrl.hostname || '').split(':')[0].toLowerCase();
  const isLocalhost = hostHeader === 'localhost' || hostHeader === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(hostHeader);
  const forwardedProto = (req.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  const isHttps = req.nextUrl.protocol === 'https:' || forwardedProto === 'https';

  res.cookies.set('candidate_token', jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && isHttps && !isLocalhost,
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  });
  return res;
}

