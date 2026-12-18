"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export interface TeamTaskInput {
  title: string;
  description?: string;
  category: 'Posts' | 'Reels' | 'Creatives' | 'Publishing' | 'General' | 'Campaigns';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  status?: 'To Do' | 'In Progress' | 'In Review' | 'Completed';
  dueDate?: string;
  assetLink?: string;
  assigneeId?: string;
  assigneeName?: string;
  creatorId?: string;
  creatorName?: string;
}

// Helper to resolve valid creator and assignee IDs from active users
async function resolveUserIds(creatorId?: string, assigneeId?: string) {
  const allUsers = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    take: 10,
  });

  if (allUsers.length === 0) {
    // If no users exist, fallback or create placeholder
    const fallback = await prisma.user.findFirst();
    const id = fallback?.id || 'admin-user';
    return { cId: id, aId: id };
  }

  const userIds = new Set(allUsers.map((u) => u.id));

  const cId = creatorId && userIds.has(creatorId) ? creatorId : allUsers[0].id;
  const aId = assigneeId && userIds.has(assigneeId) ? assigneeId : cId;

  return { cId, aId };
}

export async function createTeamTask(data: TeamTaskInput) {
  try {
    const { cId, aId } = await resolveUserIds(data.creatorId, data.assigneeId);

    const isCompleted = data.status === 'Completed';
    const payload = JSON.stringify({
      title: data.title,
      description: data.description || '',
      category: data.category || 'General',
      status: data.status || 'To Do',
      dueDate: data.dueDate || '',
      assetLink: data.assetLink || '',
      assigneeName: data.assigneeName || '',
      creatorName: data.creatorName || '',
    });

    const task = await prisma.dailyTask.create({
      data: {
        text: payload,
        priority: (data.priority || 'medium').toLowerCase(),
        completed: isCompleted,
        creatorId: cId,
        assigneeId: aId,
      },
    });

    revalidatePath("/crm/marketing/team-tasks");
    revalidatePath("/crm/marketing/posts");
    revalidatePath("/crm/marketing/reels");
    revalidatePath("/crm/marketing/creatives");
    revalidatePath("/crm/marketing/publishing");

    return { success: true, task };
  } catch (error: any) {
    console.error("Error creating team task:", error);
    return { success: false, error: error.message || "Failed to create task" };
  }
}

export async function updateTeamTask(id: string, data: Partial<TeamTaskInput>) {
  try {
    if (!id || id.startsWith("temp-")) return { success: true };

    const existing = await prisma.dailyTask.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "Task not found" };

    let parsed: any = {};
    try {
      if (existing.text && existing.text.startsWith('{')) {
        parsed = JSON.parse(existing.text);
      } else {
        parsed = { title: existing.text };
      }
    } catch {
      parsed = { title: existing.text };
    }

    const updatedDetails = {
      ...parsed,
      title: data.title !== undefined ? data.title : parsed.title,
      description: data.description !== undefined ? data.description : parsed.description,
      category: data.category !== undefined ? data.category : parsed.category,
      status: data.status !== undefined ? data.status : parsed.status,
      dueDate: data.dueDate !== undefined ? data.dueDate : parsed.dueDate,
      assetLink: data.assetLink !== undefined ? data.assetLink : parsed.assetLink,
      assigneeName: data.assigneeName !== undefined ? data.assigneeName : parsed.assigneeName,
      creatorName: data.creatorName !== undefined ? data.creatorName : parsed.creatorName,
    };

    const isCompleted = updatedDetails.status === 'Completed';

    await prisma.dailyTask.update({
      where: { id },
      data: {
        text: JSON.stringify(updatedDetails),
        priority: data.priority ? data.priority.toLowerCase() : existing.priority,
        completed: isCompleted,
        ...(data.assigneeId ? { assigneeId: data.assigneeId } : {}),
      },
    });

    revalidatePath("/crm/marketing/team-tasks");
    return { success: true };
  } catch (error: any) {
    console.error("Error updating team task:", error);
    return { success: false, error: error.message };
  }
}

export async function updateTeamTaskStatus(id: string, newStatus: 'To Do' | 'In Progress' | 'In Review' | 'Completed') {
  return updateTeamTask(id, { status: newStatus });
}

export async function deleteTeamTask(id: string) {
  try {
    if (!id || id.startsWith("temp-")) {
      return { success: true, count: 0 };
    }
    const res = await prisma.dailyTask.deleteMany({ where: { id } });
    revalidatePath("/crm/marketing/team-tasks");
    return { success: true, count: res.count };
  } catch (error: any) {
    console.error("Error deleting team task:", error);
    return { success: false, error: error.message };
  }
}

