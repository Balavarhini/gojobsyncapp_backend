import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      let projects: any[] = [];
      try {
        const raw = await prisma.$queryRawUnsafe<any[]>(
          `SELECT p.id, p.name, p.description, p.status, p.priority, p.progress, p."startDate", p."dueDate", p."teamMembers", p."createdAt", p."updatedAt",
           (SELECT COUNT(*)::int FROM "ProjectTask" WHERE "projectId" = p.id) as "taskCount",
           (SELECT COUNT(*)::int FROM "Bug" WHERE "projectId" = p.id) as "bugCount"
           FROM "Project" p
           ORDER BY p."createdAt" DESC`
        );
        projects = raw.map(p => ({
          ...p,
          _count: { tasks: p.taskCount || 0, bugs: p.bugCount || 0 }
        }));
      } catch {
        projects = await (prisma as any).project.findMany({
          include: {
            _count: {
              select: { tasks: true, bugs: true }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        });
      }

      return NextResponse.json(projects);
    } catch (error: any) {
      if (attempt === 1) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      console.warn('Error fetching projects, returning safe fallback:', error.message || error);
      return NextResponse.json([], { status: 200, headers: { 'x-db-fallback': 'true' } });
    }
  }

  return NextResponse.json([]);
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    if (!data.name) {
      return NextResponse.json({ error: 'Project name is required' }, { status: 400 });
    }

    const project = await prisma.project.create({
      data: {
        name: data.name,
        description: data.description || '',
        status: data.status || 'active',
      }
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json({ error: 'Failed to create project' }, { status: 500 });
  }
}
