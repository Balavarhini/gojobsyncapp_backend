import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    // Get all application support, operation, and hr_operation users
    const supportUsers = await prisma.user.findMany({
      where: { role: { in: ['application_support', 'operation', 'support', 'hr_operation'] } },
      select: { id: true, name: true, email: true, role: true }
    });

    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const metrics = await Promise.all(supportUsers.map(async (user) => {
      // 1. Fresh: Assigned today, un-touched, status new
      const freshCount = await prisma.candidate.count({
        where: {
          assignedSupportId: user.id,
          status: 'new',
          operationCallStatus: null,
          updatedAt: { gte: startOfToday }
        }
      });

      // 2. Pending: Not completed, not fresh
      const pendingCount = await prisma.candidate.count({
        where: {
          assignedSupportId: user.id,
          status: { not: 'completed' },
          AND: [
            {
              OR: [
                { status: { not: 'new' } },
                { operationCallStatus: { not: null } },
                { updatedAt: { lt: startOfToday } }
              ]
            }
          ]
        }
      });

      // 3. Completed Today
      const completedToday = await prisma.candidate.count({
        where: {
          assignedSupportId: user.id,
          status: 'completed',
          updatedAt: { gte: startOfToday }
        }
      });

      // 4. Completed All Time
      const completedTotal = await prisma.candidate.count({
        where: {
          assignedSupportId: user.id,
          status: 'completed'
        }
      });

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        fresh: freshCount,
        pending: pendingCount,
        completedToday: completedToday,
        completedTotal: completedTotal,
        // Legacy fields for backward compatibility
        today: completedToday,
        total: completedTotal
      };
    }));

    return NextResponse.json(metrics);
  } catch (error: any) {
    console.error('Error fetching support metrics:', error);
    return NextResponse.json({ error: 'Failed to fetch metrics' }, { status: 500 });
  }
}
