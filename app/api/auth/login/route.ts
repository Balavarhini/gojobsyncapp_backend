import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { SignJWT } from 'jose';
import bcrypt from 'bcryptjs';
import { detectShift, calculateTargetLogout, formatTime12h, getIstTime } from '@/lib/shiftConfig';
import { isCrmBlocked, isAttendanceExempt } from '@/lib/roles';
import { getClientIp } from '@/lib/deviceDetector';
import { getUserJwtSecret } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { 
        email: { equals: email.trim(), mode: 'insensitive' }, 
        isActive: true 
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    let isPasswordValid = false;
    let shouldMigrateToHash = false;
    // Check if it's a bcrypt hash; auto-upgrade legacy plaintext passwords on successful login
    if (user.password && (user.password.startsWith('$2a$') || user.password.startsWith('$2b$'))) {
      isPasswordValid = await bcrypt.compare(password.trim(), user.password);
    } else {
      isPasswordValid = user.password === password.trim();
      shouldMigrateToHash = isPasswordValid;
    }

    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    if (shouldMigrateToHash) {
      bcrypt.hash(password.trim(), 12).then(hashed => {
        prisma.user.update({ where: { id: user.id }, data: { password: hashed } }).catch(console.error);
      });
    }

    // Block admin_erp and super_admin_erp roles from CRM login — they have their own portals
    if (isCrmBlocked(user.role)) {
      return NextResponse.json(
        { error: 'Access Denied. Please login via the Admin Portal or Super Admin Portal.' },
        { status: 403 }
      );
    }

    // --- ATTENDANCE SYSTEM ---
    const exemptFromAttendance = isAttendanceExempt(user.role);

    const now = new Date();
    const dateString = now.toISOString().split('T')[0];

    // Check if attendance already exists today to preserve initial shift detection
    let existingAttendance = await (prisma as any).attendance.findUnique({
      where: { userId_date: { userId: user.id, date: dateString } },
    });

    // Auto-detect shift: If user already logged in earlier today, preserve their initial login shift!
    const shiftBaseTime = existingAttendance?.loginTime ? new Date(existingAttendance.loginTime) : now;
    const matchedShift = detectShift(shiftBaseTime, user.shiftStartTime, user.shiftEndTime);
    const targetLogout = calculateTargetLogout(matchedShift, shiftBaseTime);

    if (!exemptFromAttendance) {
      try {
        const { hour, minute, totalMinutes } = getIstTime(now);

        const [sHRaw, sMRaw] = matchedShift.startTime.split(':').map(Number);
        const shiftStartMinutes = sHRaw * 60 + sMRaw;
        const graceMins = (user as any).gracePeriodMinutes !== undefined && (user as any).gracePeriodMinutes !== null
          ? Number((user as any).gracePeriodMinutes)
          : 15;
        const maxLoginMinutes = shiftStartMinutes + graceMins;
        const isLate = totalMinutes > maxLoginMinutes;

        const cutoffTimeStr = formatTime12h(`${Math.floor(maxLoginMinutes / 60)}:${maxLoginMinutes % 60}`);
        const shiftStartTimeStr = formatTime12h(matchedShift.startTime);
        const targetIst = getIstTime(targetLogout);
        const targetLogoutStr = formatTime12h(`${targetIst.hour}:${targetIst.minute}`);

        if (!existingAttendance) {
          existingAttendance = await (prisma as any).attendance.create({
            data: {
              userId: user.id,
              date: dateString,
              loginTime: now,
              status: isLate ? 'late' : 'present',
              isApproved: true, // Allow employee to login and work their 7h target
            },
          });

          // If late, notify super admins for audit tracking without blocking the employee's work
          if (isLate) {
            try {
              const superAdmins = await prisma.user.findMany({ where: { role: 'super_admin' } });
              await Promise.all(
                superAdmins.map(sa =>
                  prisma.notification.create({
                    data: {
                      userId: sa.id,
                      title: 'Late Login Recorded',
                      message: `${user.name} (${user.role}) logged in at ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} IST (${matchedShift.name}). Expected start: ${shiftStartTimeStr}. Target logout: ${targetLogoutStr} to complete 7h work.`,
                      type: 'warning',
                    },
                  })
                )
              );
            } catch (notifErr) {
              console.warn('Failed to send late notification:', notifErr);
            }
          }
        } else {
          // If the employee is re-logging in today, clear any past logoutTime so they become Active Now!
          if (existingAttendance.logoutTime) {
            await (prisma as any).attendance.update({
              where: { id: existingAttendance.id },
              data: { logoutTime: null, totalHours: null },
            });
          }
        }
        
        // Add the session log to the attendance record
        if (existingAttendance) {
          // Close any previous dangling unclosed session before starting a new one
          await (prisma as any).attendanceSession.updateMany({
            where: {
              attendanceId: existingAttendance.id,
              logoutTime: null,
            },
            data: { logoutTime: now }
          });

          await (prisma as any).attendanceSession.create({
            data: {
              attendanceId: existingAttendance.id,
              loginTime: now,
            }
          });
        }
      } catch (attendanceError) {
        // If attendance table doesn't exist yet, log but don't block login
        console.warn('Attendance tracking skipped:', attendanceError);
      }
    }

    // Log successful login with accurate IP and device user-agent (non-blocking)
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
      // Non-critical, don't block login
    }

    const { password: _, ...userWithoutPassword } = user;
    
    // Attach dynamically resolved shift details for employees; exempt roles have autoLogout disabled
    const isExempt = exemptFromAttendance;
    const userWithShift = isExempt
      ? {
          ...userWithoutPassword,
          autoLogoutEnabled: false,
        }
      : {
          ...userWithoutPassword,
          detectedShift: matchedShift.id,
          detectedShiftName: matchedShift.name,
          shiftStartTime: matchedShift.startTime,
          shiftEndTime: matchedShift.endTime,
          targetLogoutTime: targetLogout.toISOString(),
          targetWorkHours: matchedShift.targetWorkHours,
        };

    // Create JWT Token using centralized secret
    const JWT_SECRET = getUserJwtSecret();
    const token = await new SignJWT({
      userId: user.id,
      email: user.email,
      role: user.role,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(JWT_SECRET);

    const response = NextResponse.json(userWithShift);
    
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
    console.error('Login error:', error);
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 });
  }
}
