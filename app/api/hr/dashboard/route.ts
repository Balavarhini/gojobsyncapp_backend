import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const totalEmployees = await prisma.user.count({ where: { isActive: true } });
    
    // Count leaves that are pending
    const pendingLeaves = await prisma.leaveRequest.count({
      where: { status: 'pending' }
    });

    // Count today's attendance
    const todayStr = new Date().toISOString().split('T')[0];
    const todaysAttendance = await prisma.attendance.count({
      where: { date: todayStr }
    });

    // Count open jobs
    const openJobs = await prisma.jobRequirement.count();

    // Get recent activities (Audit logs related to HR/Employees)
    const recentActivity = await prisma.auditLog.findMany({
      where: {
        module: { in: ['Profile', 'User', 'Attendance', 'Leave'] }
      },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    return NextResponse.json({
      metrics: {
        totalEmployees,
        pendingLeaves,
        todaysAttendance,
        openJobs
      },
      recentActivity
    });
  } catch (error) {
    console.error('HR Dashboard API error:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
