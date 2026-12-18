"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export interface QueueInput {
  title: string;
  platform: string;
  scheduledFor: string;
  status: string;
  contentType?: string;
  caption?: string;
  mediaUrl?: string;
  liveUrl?: string;
  assignedTo?: string;
  notes?: string;
}

export async function addQueueItem(data: QueueInput) {
  try {
    const platformPayload = JSON.stringify({
      platform: data.platform || "Instagram, LinkedIn",
      contentType: data.contentType || "Post",
      caption: data.caption || "",
      mediaUrl: data.mediaUrl || "",
      liveUrl: data.liveUrl || "",
      assignedTo: data.assignedTo || "",
      notes: data.notes || "",
    });

    const created = await prisma.publishingQueue.create({
      data: {
        title: data.title,
        platform: platformPayload,
        scheduledFor: data.scheduledFor || "TBD",
        status: data.status || "Queued",
      },
    });

    revalidatePath("/crm/marketing/publishing");
    return created;
  } catch (err: any) {
    console.error("Error creating queue item:", err);
    throw err;
  }
}

export async function updateQueueItem(id: string, data: Partial<QueueInput>) {
  try {
    if (!id || id.startsWith("temp-")) return null;

    const existing = await prisma.publishingQueue.findUnique({ where: { id } });
    if (!existing) return null;

    let parsed: any = {};
    try {
      if (existing.platform && existing.platform.startsWith("{")) {
        parsed = JSON.parse(existing.platform);
      } else {
        parsed = { platform: existing.platform };
      }
    } catch {
      parsed = { platform: existing.platform };
    }

    const updatedMeta = {
      platform: data.platform !== undefined ? data.platform : (parsed.platform || "Instagram, LinkedIn"),
      contentType: data.contentType !== undefined ? data.contentType : (parsed.contentType || "Post"),
      caption: data.caption !== undefined ? data.caption : (parsed.caption || ""),
      mediaUrl: data.mediaUrl !== undefined ? data.mediaUrl : (parsed.mediaUrl || ""),
      liveUrl: data.liveUrl !== undefined ? data.liveUrl : (parsed.liveUrl || ""),
      assignedTo: data.assignedTo !== undefined ? data.assignedTo : (parsed.assignedTo || ""),
      notes: data.notes !== undefined ? data.notes : (parsed.notes || ""),
    };

    const updated = await prisma.publishingQueue.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title : existing.title,
        scheduledFor: data.scheduledFor !== undefined ? data.scheduledFor : existing.scheduledFor,
        status: data.status !== undefined ? data.status : existing.status,
        platform: JSON.stringify(updatedMeta),
      },
    });

    revalidatePath("/crm/marketing/publishing");
    return updated;
  } catch (err: any) {
    console.error("Error updating queue item:", err);
    return null;
  }
}

export async function updateQueueStatus(id: string, status: string, liveUrl?: string) {
  try {
    if (!id || id.startsWith("temp-")) return null;

    const existing = await prisma.publishingQueue.findUnique({ where: { id } });
    if (!existing) return null;

    let parsed: any = {};
    try {
      if (existing.platform.startsWith("{")) parsed = JSON.parse(existing.platform);
      else parsed = { platform: existing.platform };
    } catch {
      parsed = { platform: existing.platform };
    }

    if (liveUrl) parsed.liveUrl = liveUrl;

    const updated = await prisma.publishingQueue.update({
      where: { id },
      data: {
        status,
        platform: JSON.stringify(parsed),
      },
    });

    revalidatePath("/crm/marketing/publishing");
    return updated;
  } catch (err: any) {
    console.error("Error updating queue status:", err);
    return null;
  }
}

export async function deleteQueueItem(id: string) {
  try {
    if (!id || id.startsWith("temp-")) {
      return { success: true, count: 0 };
    }
    const res = await prisma.publishingQueue.deleteMany({ where: { id } });
    revalidatePath("/crm/marketing/publishing");
    return { success: true, count: res.count };
  } catch (err: any) {
    console.error("Error deleting queue item:", err);
    return { success: false, error: err.message };
  }
}
