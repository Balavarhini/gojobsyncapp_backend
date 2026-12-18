import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const assigneeId = searchParams.get('assigneeId');

    // Fetch tasks that contain [ONBOARDING] in text
    let whereClause: any = {
      text: { startsWith: '[ONBOARDING]' }
    };

    if (assigneeId) {
      whereClause.assigneeId = assigneeId;
    }

    const tasks = await prisma.dailyTask.findMany({
      where: whereClause,
      include: {
        assignee: { select: { name: true, email: true } },
        creator: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error('HR Onboarding API error:', error);
    return NextResponse.json({ error: 'Failed to fetch onboarding tasks' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const { creatorId, assigneeId, taskList } = data;

    if (!creatorId || !assigneeId || !taskList || !Array.isArray(taskList)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Create multiple tasks
    const createPromises = taskList.map(taskText => {
      return prisma.dailyTask.create({
        data: {
          text: `[ONBOARDING] ${taskText}`,
          priority: 'high',
          creatorId,
          assigneeId
        }
      });
    });

    await Promise.all(createPromises);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to create onboarding tasks:', error);
    return NextResponse.json({ error: 'Failed to assign tasks' }, { status: 500 });
  }
}
