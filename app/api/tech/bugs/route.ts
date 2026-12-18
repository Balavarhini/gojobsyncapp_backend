import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('projectId');
  const status = searchParams.get('status');

  const where: any = {};
  if (projectId) where.projectId = projectId;
  if (status) where.status = status;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const bugs = await prisma.bug.findMany({
        where,
        include: {
          project: { select: { name: true } },
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return NextResponse.json(bugs);
    } catch (error: any) {
      if (attempt === 1) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      console.warn('Error fetching bugs, returning safe fallback:', error.message || error);
      return NextResponse.json([], { status: 200, headers: { 'x-db-fallback': 'true' } });
    }
  }

  return NextResponse.json([]);
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    if (!data.title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Resolve assigneeId to valid User ID if passed as name or email
    let finalAssigneeId = data.assigneeId || null;
    if (finalAssigneeId) {
      try {
        const matchedUser = await prisma.user.findFirst({
          where: {
            OR: [
              { id: finalAssigneeId },
              { email: { equals: finalAssigneeId, mode: 'insensitive' } },
              { name: { equals: finalAssigneeId, mode: 'insensitive' } }
            ]
          },
          select: { id: true }
        });
        if (matchedUser) {
          finalAssigneeId = matchedUser.id;
        }
      } catch (err) {
        console.warn('Assignee resolution failed, fallback to raw id:', err);
      }
    }

    const bug = await prisma.bug.create({
      data: {
        title: data.title,
        description: data.description || '',
        severity: data.severity || 'medium',
        status: data.status || 'open',
        projectId: data.projectId || null,
        reporterId: data.reporterId || null,
        assigneeId: finalAssigneeId,
      }
    });

    // Notify assigned developer / tester directly so it immediately reflects in their topbar bell icon
    if (bug.assigneeId) {
      try {
        let projectName = 'Assigned Project';
        if (bug.projectId) {
          const p = await prisma.project.findUnique({
            where: { id: bug.projectId },
            select: { name: true }
          });
          if (p?.name) projectName = p.name;
        }

        await prisma.notification.create({
          data: {
            userId: bug.assigneeId,
            title: `🚨 New Bug Assigned: ${bug.title}`,
            message: `You were tagged on a ${bug.severity.toUpperCase()} severity bug in ${projectName}: "${bug.title}". Please inspect and resolve.`,
            type: 'error',
            link: '/crm/tech/my-workspace?tab=workspace',
          }
        });
      } catch (notifErr) {
        console.error('Failed to dispatch notification to assignee:', notifErr);
      }
    }

    return NextResponse.json(bug, { status: 201 });
  } catch (error) {
    console.error('Error creating bug:', error);
    return NextResponse.json({ error: 'Failed to create bug' }, { status: 500 });
  }
}
