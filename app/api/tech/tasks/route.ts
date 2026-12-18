import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('sprintId');
    const assigneeId = searchParams.get('assigneeId');

    const where: any = {};
    if (projectId) where.projectId = projectId;
    if (assigneeId) where.assigneeId = assigneeId;

    const [tasks, users] = await Promise.all([
      prisma.projectTask.findMany({
        where,
        include: {
          project: { select: { name: true } },
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prisma.user.findMany({
        select: { id: true, name: true, email: true, avatar: true, designation: true }
      })
    ]);

    const userMap = new Map(users.map(u => [u.id, u]));

    // Map to frontend expected shape
    const formattedTasks = tasks.map((t: any) => {
      const assignedUser = t.assigneeId ? userMap.get(t.assigneeId) : null;
      return {
        ...t,
        type: 'feature',
        sprint: t.project,
        assignedTo: assignedUser ? {
          id: assignedUser.id,
          name: assignedUser.name,
          avatar: assignedUser.avatar || null,
          email: assignedUser.email,
          designation: assignedUser.designation,
        } : null
      };
    });

    return NextResponse.json(formattedTasks);
  } catch (error) {
    console.error('Error fetching project tasks:', error);
    return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    const targetProjectId = data.sprintId || data.projectId;
    if (!targetProjectId || !data.title) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    let finalAssigneeId = data.assigneeId || null;
    if (finalAssigneeId) {
      try {
        const matched = await prisma.user.findFirst({
          where: {
            OR: [
              { id: finalAssigneeId },
              { email: { equals: finalAssigneeId, mode: 'insensitive' } },
              { name: { equals: finalAssigneeId, mode: 'insensitive' } }
            ]
          },
          select: { id: true }
        });
        if (matched) finalAssigneeId = matched.id;
      } catch (err) {
        console.warn('Assignee resolution failed:', err);
      }
    }

    let parsedDueDate: Date | null = null;
    if (data.dueDate) {
      const d = new Date(data.dueDate);
      if (!isNaN(d.getTime())) parsedDueDate = d;
    }

    const task = await prisma.projectTask.create({
      data: {
        projectId: targetProjectId,
        title: data.title,
        description: data.description || '',
        status: data.status || 'todo',
        priority: data.priority || 'medium',
        assigneeId: finalAssigneeId,
        dueDate: parsedDueDate,
      }
    });

    // Notify assigned developer
    if (finalAssigneeId) {
      try {
        let projectName = 'Assigned Project';
        const p = await prisma.project.findUnique({
          where: { id: targetProjectId },
          select: { name: true }
        });
        if (p?.name) projectName = p.name;

        await prisma.notification.create({
          data: {
            userId: finalAssigneeId,
            title: `📋 New Task Assigned: ${data.title}`,
            message: `You were assigned a task in ${projectName}: "${data.title}" (Priority: ${(data.priority || 'medium').toUpperCase()}).`,
            type: 'info',
            link: '/crm/tech/assigned-tasks',
          }
        });
      } catch (notifErr) {
        console.error('Failed to dispatch notification to task assignee:', notifErr);
      }
    }

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    console.error('Error creating project task:', error);
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 });
  }
}
