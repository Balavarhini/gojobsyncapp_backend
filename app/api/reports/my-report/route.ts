import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { detectShift, calculateEffectiveHours } from '@/lib/shiftConfig';
import {
  getUserDailyReport,
  getUserReportHistory,
  submitDailyReport,
  editDailyReportMessage,
  deleteDailyReportMessage,
  getIstDateString
} from '@/lib/reports';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const date = searchParams.get('date') || getIstDateString();

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const [todayReport, history, attendance] = await Promise.all([
      getUserDailyReport(userId, date),
      getUserReportHistory(userId, 30),
      prisma.attendance.findUnique({
        where: {
          userId_date: {
            userId,
            date,
          }
        },
        include: {
          sessions: {
            orderBy: { loginTime: 'asc' }
          }
        }
      })
    ]);

    return NextResponse.json({
      todayReport,
      history,
      date,
      attendance: attendance ? {
        id: attendance.id,
        loginTime: attendance.loginTime,
        logoutTime: attendance.logoutTime,
        status: attendance.status,
        totalHours: attendance.totalHours,
      } : null,
    });
  } catch (error: any) {
    console.error('Error fetching my report:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch report' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, date, ...reportData } = body;

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const textContent = (reportData.reportText || reportData.message || reportData.tasksCompleted || reportData.tasksSummary || '').trim();
    if (!textContent) {
      return NextResponse.json({ error: 'Please enter or paste your daily work report.' }, { status: 400 });
    }

    if (reportData.message && !reportData.reportText) {
      reportData.reportText = reportData.message;
    }

    const now = new Date();
    let calculatedWorkedHours = typeof reportData.workedHours === 'number' ? reportData.workedHours : 7.0;

    // Option 1: If employee submitted report to end their shift, record official attendance logout
    if (reportData.isLogout) {
      try {
        const attendance = await prisma.attendance.findUnique({
          where: {
            userId_date: {
              userId,
              date: date || getIstDateString(),
            }
          },
          include: {
            sessions: true,
          }
        });

        if (attendance) {
          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { shiftStartTime: true, shiftEndTime: true }
          });

          const shift = detectShift(attendance.loginTime, user?.shiftStartTime, user?.shiftEndTime);
          const { effectiveHours } = calculateEffectiveHours(shift, attendance.loginTime, now);
          calculatedWorkedHours = effectiveHours;

          // Close all open unclosed sessions for this attendance
          await prisma.attendanceSession.updateMany({
            where: {
              attendanceId: attendance.id,
              logoutTime: null,
            },
            data: { logoutTime: now }
          });

          // Update attendance record with logout time and total hours
          await prisma.attendance.update({
            where: { id: attendance.id },
            data: {
              logoutTime: now,
              totalHours: effectiveHours,
              status: effectiveHours >= (shift.targetWorkHours - 0.05) && attendance.status !== 'late' ? 'present' : attendance.status,
            }
          });
        }
      } catch (attErr) {
        console.warn('Error recording attendance logout during report submission:', attErr);
      }
    }

    reportData.workedHours = calculatedWorkedHours;
    const saved = await submitDailyReport(userId, reportData, date || getIstDateString());
    return NextResponse.json({
      success: true,
      report: saved,
      isLogout: !!reportData.isLogout,
      workedHours: calculatedWorkedHours,
      logoutTime: now.toISOString(),
    });
  } catch (error: any) {
    console.error('Error submitting daily report:', error);
    return NextResponse.json({ error: error.message || 'Failed to submit report' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, messageId, newText, date } = body;

    if (!userId || !messageId || !newText?.trim()) {
      return NextResponse.json({ error: 'User ID, message ID, and updated text are required' }, { status: 400 });
    }

    const updated = await editDailyReportMessage(userId, messageId, newText, date || getIstDateString());
    return NextResponse.json({ success: true, report: updated });
  } catch (error: any) {
    console.error('Error editing report message:', error);
    return NextResponse.json({ error: error.message || 'Failed to edit message' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, messageId, deleteType = 'for_everyone', date } = body;

    if (!userId || !messageId) {
      return NextResponse.json({ error: 'User ID and message ID are required' }, { status: 400 });
    }

    const result = await deleteDailyReportMessage(userId, messageId, deleteType, date || getIstDateString());
    return NextResponse.json({ success: true, report: result.report, deleted: result.deleted });
  } catch (error: any) {
    console.error('Error deleting report message:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete message' }, { status: 500 });
  }
}
