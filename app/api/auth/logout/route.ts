import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { detectShift, calculateEffectiveHours } from '@/lib/shiftConfig';
import { jwtVerify } from 'jose';
import { getUserJwtSecret } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { userId, isAutoCutoff, isManual } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Find today's attendance record
    const today = new Date();
    const dateString = today.toISOString().split('T')[0];

    const attendance = await (prisma as any).attendance.findUnique({
      where: {
        userId_date: {
          userId,
          date: dateString,
        }
      },
      include: {
        sessions: {
          orderBy: { loginTime: 'desc' },
          take: 1
        }
      }
    });

    let logoutSummary: any = null;

    if (attendance) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { shiftStartTime: true, shiftEndTime: true }
      });

      const shift = detectShift(attendance.loginTime, user?.shiftStartTime, user?.shiftEndTime);
      // Always record the exact actual logout timestamp (e.g., 7:30 PM stays 7:30 PM, never clamped back to 7:00 PM)
      const effectiveLogoutTime = new Date();

      // Close ALL open unclosed sessions for this attendance so no dangling zombie session remains
      await (prisma as any).attendanceSession.updateMany({
        where: {
          attendanceId: attendance.id,
          logoutTime: null
        },
        data: { logoutTime: effectiveLogoutTime }
      });

      // Re-calculate total hours for the day based on all sessions
      const allSessions = await (prisma as any).attendanceSession.findMany({
        where: { attendanceId: attendance.id }
      });

      let totalMs = 0;
      allSessions.forEach((s: any) => {
        if (s.loginTime && s.logoutTime) {
          totalMs += new Date(s.logoutTime).getTime() - new Date(s.loginTime).getTime();
        } else if (s.loginTime) {
          totalMs += effectiveLogoutTime.getTime() - new Date(s.loginTime).getTime();
        }
      });

      const { effectiveHours, shortfallHours, isCompleted } = calculateEffectiveHours(
        shift,
        attendance.loginTime,
        effectiveLogoutTime
      );

      // Determine updated attendance status:
      // If employee completed their 7h target, they are fully present
      let updatedStatus = attendance.status;
      if (isCompleted && updatedStatus !== 'late') {
        updatedStatus = 'present';
      }

      // Update the main attendance record
      await (prisma as any).attendance.update({
        where: { id: attendance.id },
        data: {
          logoutTime: effectiveLogoutTime,
          totalHours: effectiveHours,
          status: updatedStatus,
        }
      });

      logoutSummary = {
        shiftName: shift.name,
        targetWorkHours: shift.targetWorkHours,
        effectiveHours,
        shortfallHours,
        isCompleted,
      };
    }

    const response = NextResponse.json({
      message: 'Logged out successfully',
      summary: logoutSummary,
    });

    // Check if the caller is logging themselves out or an admin clocking out another employee
    let callerUserId: string | null = null;
    const token = request.cookies.get('token')?.value;
    if (token) {
      try {
        const { payload } = await jwtVerify(token, getUserJwtSecret());
        callerUserId = (payload.userId || payload.id || null) as string | null;
      } catch {
        // Token invalid or unparseable
      }
    }

    // Only delete caller's cookie if logging themselves out (not when HR/Admin clocks out an employee)
    const shouldClearCookie = !userId || !callerUserId || callerUserId === userId;
    if (shouldClearCookie) {
      response.cookies.set('token', '', {
        path: '/',
        maxAge: 0,
        expires: new Date(0),
      });
    }
    return response;
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ error: 'Failed to process logout' }, { status: 500 });
  }
}
