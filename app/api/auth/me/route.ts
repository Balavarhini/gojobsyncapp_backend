import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { jwtVerify, SignJWT } from 'jose';
import { getUserJwtSecret } from '@/lib/auth';
import { detectShift, calculateTargetLogout } from '@/lib/shiftConfig';
import { isAttendanceExempt } from '@/lib/roles';

async function attachLiveShiftMetadata(user: any) {
  if (!user) return user;
  if (isAttendanceExempt(user.role)) {
    return { ...user, autoLogoutEnabled: false };
  }
  const now = new Date();
  const dateString = now.toISOString().split('T')[0];
  const existingAttendance = await (prisma as any).attendance
    .findUnique({ where: { userId_date: { userId: user.id, date: dateString } } })
    .catch(() => null);
  const shiftBaseTime = existingAttendance?.loginTime ? new Date(existingAttendance.loginTime) : now;
  const matchedShift = detectShift(shiftBaseTime, user.shiftStartTime, user.shiftEndTime);
  const targetLogout = calculateTargetLogout(matchedShift, shiftBaseTime);

  return {
    ...user,
    detectedShift: matchedShift.id,
    detectedShiftName: matchedShift.name,
    shiftStartTime: matchedShift.startTime,
    shiftEndTime: matchedShift.endTime,
    targetLogoutTime: targetLogout.toISOString(),
    targetWorkHours: matchedShift.targetWorkHours,
  };
}

export async function GET(request: NextRequest) {
  try {
    let token = request.cookies.get('token')?.value;
    if (!token) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7).trim();
      }
    }

    if (!token) {
      return NextResponse.json({ authenticated: false, error: 'No session token' }, { status: 401 });
    }

    const JWT_SECRET = getUserJwtSecret();
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userId = (payload.userId || payload.id) as string;

    if (!userId) {
      return NextResponse.json({ authenticated: false, error: 'Invalid token payload' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        designation: true,
        department: true,
        isActive: true,
        avatar: true,
        shiftStartTime: true,
        shiftEndTime: true,
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ authenticated: false, error: 'User inactive or not found' }, { status: 401 });
    }

    const enrichedUser = await attachLiveShiftMetadata(user);

    return NextResponse.json({
      authenticated: true,
      user: enrichedUser,
    });
  } catch (err: any) {
    return NextResponse.json({ authenticated: false, error: err?.message || 'Token verification failed' }, { status: 401 });
  }
}

/**
 * POST /api/auth/me
 * Client session synchronization: Re-issues and persists the auth cookie
 * when the client already holds a valid stored session (e.g. on page refresh or browser restart).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { userId } = body;

    let targetUserId = userId;

    // Check if an existing token cookie is present
    const existingToken = request.cookies.get('token')?.value;
    if (existingToken) {
      try {
        const { payload } = await jwtVerify(existingToken, getUserJwtSecret());
        if (payload.userId) {
          targetUserId = payload.userId as string;
        }
      } catch {
        // Token expired or invalid, fall back to provided userId
      }
    }

    if (!targetUserId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { id: targetUserId, isActive: true },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        designation: true,
        department: true,
        isActive: true,
        avatar: true,
        shiftStartTime: true,
        shiftEndTime: true,
        gracePeriodMinutes: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found or inactive' }, { status: 404 });
    }

    const enrichedUser = await attachLiveShiftMetadata(user);

    // Re-issue a fresh 7-day JWT token
    const token = await new SignJWT({
      userId: user.id,
      email: user.email,
      role: user.role,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(getUserJwtSecret());

    const isLocalhost = request.nextUrl.hostname === 'localhost' || request.nextUrl.hostname === '127.0.0.1';
    const isSecure = process.env.NODE_ENV === 'production' && request.nextUrl.protocol === 'https:' && !isLocalhost;

    const response = NextResponse.json({
      success: true,
      authenticated: true,
      user: enrichedUser,
    });

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error: any) {
    console.error('Session sync error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to sync session' }, { status: 500 });
  }
}
