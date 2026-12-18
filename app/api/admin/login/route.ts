import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { SignJWT } from 'jose';
import bcrypt from 'bcryptjs';
import { getUserJwtSecret } from '@/lib/auth';
import { getClientIp } from '@/lib/deviceDetector';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ message: 'Email and password are required' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await prisma.user.findFirst({
      where: { 
        email: { equals: cleanEmail, mode: 'insensitive' }, 
        isActive: true 
      },
    });

    if (!user) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    let isPasswordValid = false;
    let shouldMigrateToHash = false;

    // Support both bcrypt hashes and legacy plaintext with auto-upgrade
    if (user.password && (user.password.startsWith('$2a$') || user.password.startsWith('$2b$'))) {
      isPasswordValid = await bcrypt.compare(password.trim(), user.password);
    } else {
      isPasswordValid = user.password === password.trim();
      shouldMigrateToHash = isPasswordValid;
    }

    if (!isPasswordValid) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    const allowedAdminRoles = ['admin', 'super_admin', 'admin_erp', 'super_admin_erp', 'it_admin'];
    if (!allowedAdminRoles.includes(user.role)) {
      return NextResponse.json({ message: 'Unauthorized. Not an admin account.' }, { status: 403 });
    }

    // Auto-migrate legacy password to bcrypt in background
    if (shouldMigrateToHash) {
      bcrypt.hash(password.trim(), 12).then(hashed => {
        prisma.user.update({ where: { id: user.id }, data: { password: hashed } }).catch(console.error);
      });
    }

    // Log successful admin login with device and accurate IP (non-blocking)
    try {
      const detectedIp = getClientIp(request.headers);
      const userAgent = request.headers.get('user-agent') || 'Unknown';
      await (prisma as any).loginLog.create({
        data: {
          userId: user.id,
          ipAddress: detectedIp,
          userAgent: userAgent,
          status: 'success',
        },
      });
    } catch {
      // Non-critical
    }

    // Create JWT Token using centralized secret
    const token = await new SignJWT({
      userId: user.id,
      email: user.email,
      role: user.role,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(getUserJwtSecret());

    // Return success and role
    const response = NextResponse.json({ 
      message: 'Login successful', 
      role: user.role,
      user: { id: user.id, email: user.email, name: user.name } 
    }, { status: 200 });

    const isLocalhost = request.nextUrl.hostname === 'localhost' || request.nextUrl.hostname === '127.0.0.1';
    const isSecure = process.env.NODE_ENV === 'production' && request.nextUrl.protocol === 'https:' && !isLocalhost;

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;

  } catch (error: any) {
    console.error("Login error:", error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
