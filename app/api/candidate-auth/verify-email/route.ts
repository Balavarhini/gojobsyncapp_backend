import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashVerificationToken } from '@/lib/emailVerification';

async function verifyToken(rawToken: string | null | undefined) {
  const token = String(rawToken || '').trim();
  if (!token) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_TOKEN', error: 'Verification token is missing.' },
      { status: 400 }
    );
  }

  const hashedToken = hashVerificationToken(token);
  const account = await (prisma as any).candidateAccount.findFirst({
    where: { emailVerificationToken: hashedToken },
    select: {
      id: true,
      email: true,
      emailVerified: true,
      emailVerificationExpires: true,
    },
  });

  if (!account) {
    return NextResponse.json(
      {
        ok: false,
        code: 'INVALID_TOKEN',
        error: 'This verification link is invalid or has already been used.',
      },
      { status: 400 }
    );
  }

  if (!account.emailVerificationExpires || new Date(account.emailVerificationExpires).getTime() <= Date.now()) {
    return NextResponse.json(
      {
        ok: false,
        code: 'EXPIRED_TOKEN',
        email: account.email,
        error: 'Your verification link has expired. Please request a new verification email.',
      },
      { status: 400 }
    );
  }

  await (prisma as any).candidateAccount.update({
    where: { id: account.id },
    data: {
      emailVerified: true,
      emailVerifiedAt: new Date(),
      emailVerificationToken: null,
      emailVerificationExpires: null,
    },
  });

  return NextResponse.json({
    ok: true,
    email: account.email,
    message: 'Your email address has been verified successfully.',
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    return await verifyToken(body?.token);
  } catch {
    return NextResponse.json(
      { ok: false, code: 'VERIFICATION_FAILED', error: 'Email verification failed.' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    return await verifyToken(req.nextUrl.searchParams.get('token'));
  } catch {
    return NextResponse.json(
      { ok: false, code: 'VERIFICATION_FAILED', error: 'Email verification failed.' },
      { status: 500 }
    );
  }
}

