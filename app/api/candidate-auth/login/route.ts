import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { signCandidateToken } from '@/lib/auth';

// POST /api/candidate-auth/login
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const account = await (prisma as any).candidateAccount.findUnique({
      where: { email: cleanEmail },
    });

    if (!account) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    let isPasswordValid = false;
    let shouldMigrateToHash = false;

    // Check if password in DB is a bcrypt hash
    if (account.password && (account.password.startsWith('$2a$') || account.password.startsWith('$2b$') || account.password.startsWith('$2y$'))) {
      const normalized = account.password.startsWith('$2y$') ? `$2b$${account.password.slice(4)}` : account.password;
      isPasswordValid = await bcrypt.compare(password, normalized);
    } else {
      // Legacy plaintext password check
      isPasswordValid = account.password === password;
      shouldMigrateToHash = isPasswordValid;
    }

    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    if (!account.emailVerified) {
      return NextResponse.json(
        {
          error: 'Please verify your email address before continuing.',
          code: 'EMAIL_NOT_VERIFIED',
          requiresEmailVerification: true,
          email: account.email,
        },
        { status: 403 }
      );
    }

    // Seamless auto-migration: Hash legacy plaintext password in background
    if (shouldMigrateToHash) {
      bcrypt.hash(password, 12).then(hashed => {
        (prisma as any).candidateAccount.update({
          where: { id: account.id },
          data: { password: hashed },
        }).catch((err: any) => console.error('Failed to migrate candidate password to hash:', err));
      });
    }

    // Update lastLoginAt asynchronously
    (prisma as any).candidateAccount.update({
      where: { id: account.id },
      data: { lastLoginAt: new Date() },
    }).catch(console.error);

    const {
      password: _,
      emailVerificationToken: _vt,
      emailVerificationExpires: _ve,
      passwordResetToken: _prt,
      passwordResetExpires: _pre,
      ...safeAccount
    } = account;

    // Issue candidate session token
    const token = await signCandidateToken({
      id: account.id,
      email: account.email,
      name: account.name,
    });

    const isLocalhost = request.nextUrl.hostname === 'localhost' || request.nextUrl.hostname === '127.0.0.1';
    const isSecure = process.env.NODE_ENV === 'production' && request.nextUrl.protocol === 'https:' && !isLocalhost;

    const response = NextResponse.json(safeAccount);
    response.cookies.set('candidate_token', token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60, // 30 days
    });

    return response;
  } catch (error: any) {
    console.error('Candidate login API error:', error);
    return NextResponse.json({ error: 'Login failed: ' + (error.message || 'Unknown error') }, { status: 500 });
  }
}
