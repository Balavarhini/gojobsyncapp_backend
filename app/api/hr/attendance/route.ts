import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { detectShift, getOfficialShiftCutoffDate, calculateEffectiveHours } from '@/lib/shiftConfig';
import { enrichAttendanceRecords } from '@/lib/attendanceEngine';

function computeAutoLogout(dateStr: string, loginTime: Date, userShiftStart?: string | null, userShiftEnd?: string | null) {
  const shift = detectShift(loginTime, userShiftStart, userShiftEnd);
  const cutoff = getOfficialShiftCutoffDate(shift, dateStr);
  const { effectiveHours } = calculateEffectiveHours(shift, loginTime, cutoff);
  return { logout: cutoff, hours: effectiveHours };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const month = searchParams.get('month');

    // Auto-close any pending unclosed records from past days using their detected shift official cutoff
    const todayStr = new Date().toISOString().slice(0, 10);
    const openPastRecords = await prisma.attendance.findMany({
      where: {
        date: { lt: todayStr },
        logoutTime: null
      },
      include: {
        user: {
          select: { shiftStartTime: true, shiftEndTime: true }
        }
      },
      take: 50
    });

    if (openPastRecords.length > 0) {
      for (const rec of openPastRecords) {
        const { logout, hours } = computeAutoLogout(rec.date, rec.loginTime, rec.user?.shiftStartTime, rec.user?.shiftEndTime);
        await prisma.attendance.update({
          where: { id: rec.id },
          data: { logoutTime: logout, totalHours: hours }
        });
        await prisma.attendanceSession.updateMany({
          where: { attendanceId: rec.id, logoutTime: null },
          data: { logoutTime: logout }
        });
      }
    }

    const where: any = {};
    if (date) {
      where.date = date;
    } else if (month) {
      where.date = { startsWith: month };
    }

    const records = await prisma.attendance.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            designation: true,
            avatar: true,
            department: true,
            shiftStartTime: true,
            shiftEndTime: true
          }
        },
        sessions: {
          orderBy: { loginTime: 'asc' },
        }
      },
      orderBy: [
        { date: 'desc' },
        { loginTime: 'desc' }
      ],
      take: date ? 500 : 2000
    });

    const enriched = enrichAttendanceRecords(records);
    return NextResponse.json(enriched);
  } catch (error) {
    console.error('HR Attendance API error:', error);
    return NextResponse.json({ error: 'Failed to fetch attendance' }, { status: 500 });
  }
}
