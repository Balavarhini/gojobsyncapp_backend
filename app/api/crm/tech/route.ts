import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'gojobsync_jwt_secret_2024_secure'
);

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: any;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || '');
      const isConnectionError =
        msg.includes("Can't reach database server") ||
        msg.includes("Server has closed the connection") ||
        msg.includes("Connection terminated") ||
        msg.includes("ETIMEDOUT") ||
        msg.includes("ECONNRESET");
      if (isConnectionError && i < retries) {
        await new Promise(r => setTimeout(r, 600));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function getUserFromToken(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const token = req.cookies.get('token')?.value || (authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null);
    if (token) {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      return payload as { userId: string; role: string };
    }

    const headerUserId = req.headers.get('x-user-id');
    if (headerUserId) {
      const found = await prisma.user.findUnique({
        where: { id: headerUserId },
        select: { id: true, role: true }
      });
      if (found) return { userId: found.id, role: found.role };
    }
    return null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    let rawProjects: any[] = [];
    try {
      rawProjects = await withRetry(() =>
        prisma.$queryRawUnsafe<any[]>(
          `SELECT id, name, description, status, priority, progress, "startDate", "dueDate", "teamMembers", "createdAt", "updatedAt" 
           FROM "Project" 
           ORDER BY "createdAt" DESC`
        )
      );
    } catch (e) {
      console.error("rawProjects query error:", e);
      try {
        rawProjects = await (prisma as any).project.findMany({ orderBy: { createdAt: 'desc' } });
      } catch {
        rawProjects = [];
      }
    }

    let allTasks: any[] = [];
    try {
      allTasks = await (prisma as any).projectTask.findMany({
        include: { project: { select: { name: true } } },
        orderBy: { createdAt: 'desc' }
      });
    } catch {
      try {
        allTasks = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "ProjectTask" ORDER BY "createdAt" DESC`);
      } catch {
        allTasks = [];
      }
    }

    let allBugs: any[] = [];
    try {
      allBugs = await (prisma as any).bug.findMany({
        include: { project: { select: { name: true } } },
        orderBy: { createdAt: 'desc' }
      });
    } catch {
      try {
        allBugs = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "Bug" ORDER BY "createdAt" DESC`);
      } catch {
        allBugs = [];
      }
    }

    let users: any[] = [];
    try {
      users = await prisma.user.findMany({
        where: { isActive: true },
        select: { id: true, name: true, email: true, designation: true, role: true, department: true }
      });
    } catch {
      users = [];
    }

    // Map tasks and bugs by projectId
    const tasksByProject: Record<string, any[]> = {};
    for (const t of allTasks) {
      if (!tasksByProject[t.projectId]) tasksByProject[t.projectId] = [];
      tasksByProject[t.projectId].push({ id: t.id, status: t.status, title: t.title, priority: t.priority });
    }

    const bugsByProject: Record<string, any[]> = {};
    for (const b of allBugs) {
      if (!bugsByProject[b.projectId]) bugsByProject[b.projectId] = [];
      bugsByProject[b.projectId].push({ id: b.id, status: b.status, title: b.title, severity: b.severity });
    }

    const projects = rawProjects.map(p => ({
      ...p,
      tasks: tasksByProject[p.id] || [],
      bugs: bugsByProject[p.id] || []
    }));

    const user = await getUserFromToken(req);

    return NextResponse.json({ projects, tasks: allTasks, bugs: allBugs, users, user });
  } catch (error: any) {
    console.error("Tech API Error:", error);
    return NextResponse.json({ error: error.message || "Internal Error", projects: [], tasks: [], bugs: [], users: [] }, { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromToken(req);
    const body = await req.json();
    const { type, ...data } = body;

    if (type === 'project') {
      const { name, description, priority, dueDate, status, progress, teamMembers } = data;

      if (!name || !name.trim()) {
        return NextResponse.json({ error: "Project name is required" }, { status: 400 });
      }

      const serializedMembers = typeof teamMembers === 'string'
        ? teamMembers
        : Array.isArray(teamMembers)
          ? JSON.stringify(teamMembers)
          : null;

      let validDueDate: Date | null = null;
      if (dueDate) {
        const parsed = new Date(dueDate);
        if (!isNaN(parsed.getTime())) {
          validDueDate = parsed;
        }
      }

      // 1. Create base project using known Prisma fields with automatic connection retry
      const project = await withRetry(async () => {
        const p = await (prisma as any).project.create({
          data: {
            name: name.trim(),
            description: description || '',
            priority: priority || 'medium',
            status: status || 'active',
            progress: typeof progress === 'number' ? progress : 0,
            dueDate: validDueDate,
          }
        });

        // 2. Safely persist teamMembers column directly via raw SQL
        if (serializedMembers) {
          try {
            await prisma.$executeRawUnsafe(
              `UPDATE "Project" SET "teamMembers" = $1 WHERE "id" = $2`,
              serializedMembers,
              p.id
            );
            p.teamMembers = serializedMembers;
          } catch (rawErr) {
            console.error("Error setting teamMembers via SQL:", rawErr);
          }
        }
        return p;
      });

      return NextResponse.json(project);
    }

    if (type === 'task') {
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

      const task = await (prisma as any).projectTask.create({
        data: {
          title: data.title,
          description: data.description || '',
          projectId: data.projectId,
          status: data.status || 'todo',
          priority: data.priority || 'medium',
          assigneeId: finalAssigneeId,
          dueDate: parsedDueDate,
        }
      });

      // Dispatch in-app notification to the assigned user
      if (finalAssigneeId) {
        try {
          let projectName = 'Assigned Project';
          if (data.projectId) {
            const p = await prisma.project.findUnique({
              where: { id: data.projectId },
              select: { name: true }
            });
            if (p?.name) projectName = p.name;
          }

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
          console.error('Failed to notify task assignee:', notifErr);
        }
      }

      return NextResponse.json(task);
    }

    if (type === 'bug') {
      let reporterId = user?.userId;
      if (!reporterId) {
        const fallbackUser = await prisma.user.findFirst({
          where: { isActive: true },
          select: { id: true }
        });
        reporterId = fallbackUser?.id || '';
      }
      const bug = await (prisma as any).bug.create({ data: { ...data, reporterId } });

      if (data.assigneeId) {
        try {
          let projectName = 'Assigned Project';
          if (data.projectId) {
            const p = await prisma.project.findUnique({
              where: { id: data.projectId },
              select: { name: true }
            });
            if (p?.name) projectName = p.name;
          }

          await prisma.notification.create({
            data: {
              userId: data.assigneeId,
              title: `🚨 New Bug Assigned: ${data.title}`,
              message: `You were tagged on a ${(data.severity || 'medium').toUpperCase()} severity bug in ${projectName}: "${data.title}". Please inspect and resolve.`,
              type: 'error',
              link: '/crm/tech/my-workspace?tab=workspace',
            }
          });
        } catch (notifErr) {
          console.error('Failed to notify bug assignee:', notifErr);
        }
      }

      return NextResponse.json(bug);
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (error: any) {
    console.error("Tech POST Error:", error);
    return NextResponse.json({ error: error.message || "Failed to create resource" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getUserFromToken(req);
    const body = await req.json();
    const { id, type, data } = body;

    if (!id || !type || !data) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (type === 'task') {
      const task = await (prisma as any).projectTask.update({
        where: { id },
        data
      });
      return NextResponse.json(task);
    }

    if (type === 'project') {
      const updateData: any = {};
      if (data.name !== undefined) updateData.name = data.name.trim();
      if (data.description !== undefined) updateData.description = data.description;
      if (data.status !== undefined) updateData.status = data.status;
      if (data.priority !== undefined) updateData.priority = data.priority;
      if (data.progress !== undefined) updateData.progress = data.progress;
      if (data.dueDate !== undefined) {
        if (!data.dueDate) {
          updateData.dueDate = null;
        } else {
          const parsed = new Date(data.dueDate);
          updateData.dueDate = !isNaN(parsed.getTime()) ? parsed : null;
        }
      }

      const project = await (prisma as any).project.update({
        where: { id },
        data: updateData
      });

      if (data.teamMembers !== undefined) {
        const serialized = typeof data.teamMembers === 'string'
          ? data.teamMembers
          : Array.isArray(data.teamMembers)
            ? JSON.stringify(data.teamMembers)
            : null;
        try {
          await prisma.$executeRawUnsafe(
            `UPDATE "Project" SET "teamMembers" = $1 WHERE "id" = $2`,
            serialized,
            id
          );
          project.teamMembers = serialized;
        } catch (rawErr) {
          console.error("Failed to patch teamMembers via SQL:", rawErr);
        }
      }

      return NextResponse.json(project);
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (error: any) {
    console.error("Tech PATCH Error:", error);
    return NextResponse.json({ error: error.message || "Failed to update resource" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const type = searchParams.get('type');

    if (!id || !type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (type === 'project') {
      await (prisma as any).project.delete({ where: { id } });
      return NextResponse.json({ success: true });
    }

    if (type === 'task') {
      await (prisma as any).projectTask.delete({ where: { id } });
      return NextResponse.json({ success: true });
    }

    if (type === 'bug') {
      await (prisma as any).bug.delete({ where: { id } });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (error: any) {
    console.error("Tech DELETE Error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete resource" }, { status: 500 });
  }
}
