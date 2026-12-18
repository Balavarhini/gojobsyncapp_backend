import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { parseUserAgent, cleanIpAddress } from '@/lib/deviceDetector';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Fetch different types of activities to create a rich timeline
    const [auditLogs, loginLogs, tasks, leaves] = await Promise.all([
      prisma.auditLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.loginLog.findMany({
        where: { userId },
        orderBy: { timestamp: 'desc' },
        take: 30,
      }),
      prisma.dailyTask.findMany({
        where: { creatorId: userId },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.leaveRequest.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    // Unify them into a structured array conforming to the Log type expected by the frontend
    const combinedLogs = [
      ...auditLogs.map((log) => {
        let cleanDetails = log.details;
        let reportData: any = null;

        if (typeof log.details === 'string' && log.details.trim().startsWith('{')) {
          try {
            const parsed = JSON.parse(log.details);
            if (parsed && typeof parsed === 'object') {
              reportData = parsed;
              if (log.action === 'DAILY_WORK_REPORT' || parsed.date || parsed.reportText) {
                const parts: string[] = [];
                if (parsed.date) parts.push(`Date: ${parsed.date}`);
                if (parsed.workedHours) parts.push(`Worked: ${parsed.workedHours}h`);
                if (parsed.reportText) {
                  const preview = parsed.reportText.trim().replace(/\s+/g, ' ');
                  parts.push(`"${preview.slice(0, 100)}${preview.length > 100 ? '...' : ''}"`);
                }
                cleanDetails = parts.join(' • ') || 'Daily work report submitted';
              }
            }
          } catch {
            // Keep raw details if JSON parse fails
          }
        }

        return {
          id: `audit_${log.id}`,
          action: log.action,
          module: log.module,
          details: cleanDetails,
          rawDetails: log.details,
          reportData,
          ipAddress: log.ipAddress ? cleanIpAddress(log.ipAddress) : undefined,
          createdAt: log.createdAt,
        };
      }),

      ...loginLogs.map((log) => {
        const clientIp = cleanIpAddress(log.ipAddress);
        const devInfo = parseUserAgent(log.userAgent);

        return {
          id: `login_${log.id}`,
          action: 'User Login',
          module: 'Authentication',
          status: log.status || 'success',
          ipAddress: clientIp,
          userAgent: log.userAgent,
          deviceType: devInfo.deviceType, // 'laptop' | 'mobile' | 'tablet' | 'desktop'
          deviceCategory: devInfo.deviceCategory, // 'Laptop' | 'Phone' | 'Tablet'
          deviceName: devInfo.deviceSummary, // e.g. 'Laptop (Windows 11/10 · Chrome)'
          browser: devInfo.browser,
          os: devInfo.os,
          details: `Login status: ${log.status} from ${devInfo.deviceCategory} (${devInfo.os} · ${devInfo.browser}) from IP ${clientIp}`,
          createdAt: log.timestamp,
        };
      }),

      ...tasks.map((task) => ({
        id: `task_${task.id}`,
        action: 'Created Task',
        module: 'Tasks & To-Do',
        details: `Added new task: "${task.text}"`,
        createdAt: task.createdAt,
      })),

      ...leaves.map((leave) => ({
        id: `leave_${leave.id}`,
        action: 'Leave Request',
        module: 'Universal Calendar',
        details: `Requested leave from ${leave.startDate} to ${leave.endDate}. Reason: ${leave.reason}`,
        createdAt: leave.createdAt,
      })),
    ];

    // Sort by most recent first and take top 50
    const sortedLogs = combinedLogs
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 50);

    return NextResponse.json(sortedLogs);
  } catch (error) {
    console.error('Error fetching activity logs:', error);
    return NextResponse.json({ error: 'Failed to fetch activity logs' }, { status: 500 });
  }
}
