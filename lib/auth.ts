import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify, SignJWT } from 'jose';
import { prisma } from '@/lib/db';

// Centralized JWT Secrets
export const getUserJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    console.warn('SECURITY WARNING: JWT_SECRET is not defined in environment variables.');
  }
  return new TextEncoder().encode(secret || 'gojobsync_jwt_secret_2024_secure');
};

export const getEmployerJwtSecret = () => {
  const secret = process.env.EMPLOYER_JWT_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    console.warn('SECURITY WARNING: EMPLOYER_JWT_SECRET is not defined in environment variables.');
  }
  return new TextEncoder().encode(secret || 'employer_jwt_secret_gojobsync_2024');
};

export const getCandidateJwtSecret = () => {
  const secret = process.env.CANDIDATE_JWT_SECRET || process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    console.warn('SECURITY WARNING: CANDIDATE_JWT_SECRET is not defined in environment variables.');
  }
  return new TextEncoder().encode(secret || 'candidate_jwt_secret_gojobsync_2024');
};

const JWT_SECRET = getEmployerJwtSecret();
export { JWT_SECRET };

export interface AuthUser {
  userId: string;
  email: string;
  role: string;
}

export interface AuthResult<T> {
  success: boolean;
  data?: T;
  response?: NextResponse;
}

/**
 * Extracts and verifies the CRM employee / admin user from cookies or Authorization header.
 * If allowedRoles is provided, ensures the user's role is in the list.
 */
export async function verifyUserAuth(
  req: NextRequest,
  allowedRoles?: string[]
): Promise<AuthResult<AuthUser>> {
  try {
    let token = req.cookies.get('token')?.value;
    if (!token) {
      const authHeader = req.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7).trim();
      }
    }

    if (!token) {
      return {
        success: false,
        response: NextResponse.json({ error: 'Unauthorized: Login required' }, { status: 401 }),
      };
    }

    const { payload } = await jwtVerify(token, getUserJwtSecret(), { algorithms: ['HS256'] });
    const user: AuthUser = {
      userId: (payload.userId || payload.id || '') as string,
      email: (payload.email || '') as string,
      role: (payload.role || '') as string,
    };

    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      return {
        success: false,
        response: NextResponse.json(
          { error: 'Forbidden: Insufficient privileges' },
          { status: 403 }
        ),
      };
    }

    return { success: true, data: user };
  } catch (error) {
    return {
      success: false,
      response: NextResponse.json({ error: 'Unauthorized: Invalid or expired session' }, { status: 401 }),
    };
  }
}

/**
 * Extracts and verifies the employer ID from the request cookies or header.
 */
export async function getEmployerId(req: NextRequest): Promise<string | null> {
  try {
    let token = req.cookies.get('employer_token')?.value;
    if (!token) {
      const authHeader = req.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7).trim();
      }
    }
    if (!token) return null;

    const { payload } = await jwtVerify(token, getEmployerJwtSecret(), { algorithms: ['HS256'] });
    return (payload.employerId as string) || null;
  } catch (error) {
    return null;
  }
}

/**
 * Extracts and verifies Candidate from candidate_token cookie or Authorization header.
 */
export async function verifyCandidateAuth(
  req: NextRequest
): Promise<AuthResult<{ candidateId: string; email: string }>> {
  try {
    const authHeader = req.headers.get('authorization');
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.substring(7).trim()
        : undefined;
    const token = bearerToken || req.cookies.get('candidate_token')?.value;

    if (!token) {
      return {
        success: false,
        response: NextResponse.json({ error: 'Unauthorized: Candidate login required' }, { status: 401 }),
      };
    }

    const { payload } = await jwtVerify(token, getCandidateJwtSecret(), { algorithms: ['HS256'] });
    if (payload.role && payload.role !== 'candidate') {
      return {
        success: false,
        response: NextResponse.json({ error: 'Forbidden: Candidate role required' }, { status: 403 }),
      };
    }

    const candidateId = (payload.candidateId || payload.id || '') as string;
    if (!candidateId) {
      return {
        success: false,
        response: NextResponse.json({ error: 'Unauthorized: Invalid candidate session' }, { status: 401 }),
      };
    }

    const rows = await prisma.$queryRaw<Array<{ tokenInvalidBefore: Date | null }>>`
      SELECT "tokenInvalidBefore"
      FROM "CandidateAccount"
      WHERE "id" = ${candidateId}
      LIMIT 1
    `.catch(() => []);

    if (!rows.length) {
      return {
        success: false,
        response: NextResponse.json({ error: 'Unauthorized: Account not found' }, { status: 401 }),
      };
    }

    const invalidBefore = rows[0]?.tokenInvalidBefore ? new Date(rows[0].tokenInvalidBefore).getTime() : 0;
    const issuedAtMs = typeof payload.iat === 'number' ? payload.iat * 1000 : 0;
    if (invalidBefore > 0 && (!issuedAtMs || issuedAtMs + 1000 < invalidBefore)) {
      return {
        success: false,
        response: NextResponse.json({ error: 'Session expired. Please sign in again.' }, { status: 401 }),
      };
    }

    return {
      success: true,
      data: {
        candidateId,
        email: (payload.email || '') as string,
      },
    };
  } catch (error) {
    return {
      success: false,
      response: NextResponse.json({ error: 'Unauthorized: Invalid or expired candidate session' }, { status: 401 }),
    };
  }
}

/**
 * Invalidates all existing JWT sessions for a candidate (e.g. after password reset or password change).
 */
export async function invalidateCandidateSessions(candidateId: string): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "CandidateAccount"
    SET "tokenInvalidBefore" = ${new Date()}
    WHERE "id" = ${candidateId}
  `;
}

/**
 * Enforces role-based access on API routes using verified server-side tokens and DB records.
 */
export async function requireRole(
  req: NextRequest,
  role: 'candidate' | 'company'
): Promise<
  | { role: 'candidate'; id: string; email: string }
  | { role: 'company'; id: string }
  | { error: NextResponse }
> {
  if (role === 'candidate') {
    const auth = await verifyCandidateAuth(req);
    if (!auth.success || !auth.data?.candidateId) {
      return {
        error: auth.response ?? NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      };
    }
    return { role: 'candidate', id: auth.data.candidateId, email: auth.data.email };
  }

  const employerId = await getEmployerId(req);
  if (!employerId) {
    return { error: NextResponse.json({ error: 'Unauthorized: Company login required' }, { status: 401 }) };
  }
  const employer = await prisma.employer.findUnique({
    where: { id: employerId },
    select: { id: true },
  });
  if (!employer) {
    return { error: NextResponse.json({ error: 'Forbidden: Company role required' }, { status: 403 }) };
  }
  return { role: 'company', id: employer.id };
}

/**
 * Helper to generate candidate JWT token
 */
export async function signCandidateToken(candidate: { id: string; email: string; name?: string }) {
  return await new SignJWT({
    candidateId: candidate.id,
    email: candidate.email,
    name: candidate.name,
    role: 'candidate',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getCandidateJwtSecret());
}

/**
 * Builds consistent cookie attributes for employer_token across gojobsync.com and www.gojobsync.com.
 */
export function getEmployerCookieOptions(req: NextRequest, clear = false) {
  const hostHeader = (req.headers.get('host') || req.nextUrl.hostname || '').split(':')[0].toLowerCase();
  const isLocalhost = hostHeader === 'localhost' || hostHeader === '127.0.0.1';
  const forwardedProto = (req.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  const isHttps = req.nextUrl.protocol === 'https:' || forwardedProto === 'https';
  const isSecure = process.env.NODE_ENV === 'production' && isHttps && !isLocalhost;
  const domain =
    hostHeader === 'gojobsync.com' || hostHeader.endsWith('.gojobsync.com')
      ? '.gojobsync.com'
      : undefined;

  return {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax' as const,
    path: '/',
    ...(domain ? { domain } : {}),
    ...(clear ? { maxAge: 0, expires: new Date(0) } : { maxAge: 7 * 24 * 60 * 60 }),
  };
}
