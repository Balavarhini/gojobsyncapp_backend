"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export interface ReelInput {
  title: string;
  platform?: string;
  views?: string;
  likes?: string;
  duration?: string;
  status: string;
  script?: string;
  audioTrack?: string;
  mediaUrl?: string;
  assignedTo?: string;
  editor?: string;
  scheduledDate?: string;
  cta?: string;
  notes?: string;
}

export async function addReel(data: ReelInput) {
  try {
    const durationPayload = JSON.stringify({
      duration: data.duration || "0:30",
      platform: data.platform || "Instagram Reels",
      script: data.script || "",
      audioTrack: data.audioTrack || "",
      mediaUrl: data.mediaUrl || "",
      assignedTo: data.assignedTo || "",
      editor: data.editor || "",
      scheduledDate: data.scheduledDate || "",
      cta: data.cta || "",
      notes: data.notes || "",
    });

    const created = await prisma.marketingReel.create({
      data: {
        title: data.title,
        views: data.views || "0",
        likes: data.likes || "0",
        duration: durationPayload,
        status: data.status || "Ideation",
      },
    });

    revalidatePath("/crm/marketing/reels");
    return created;
  } catch (err: any) {
    console.error("Error creating reel:", err);
    throw err;
  }
}

export async function updateReel(id: string, data: Partial<ReelInput>) {
  try {
    if (!id || id.startsWith("temp-")) return null;

    const existing = await prisma.marketingReel.findUnique({ where: { id } });
    if (!existing) return null;

    let parsed: any = {};
    try {
      if (existing.duration && existing.duration.startsWith("{")) {
        parsed = JSON.parse(existing.duration);
      } else {
        parsed = { duration: existing.duration };
      }
    } catch {
      parsed = { duration: existing.duration };
    }

    const updatedMeta = {
      duration: data.duration !== undefined ? data.duration : (parsed.duration || "0:30"),
      platform: data.platform !== undefined ? data.platform : (parsed.platform || "Instagram Reels"),
      script: data.script !== undefined ? data.script : (parsed.script || ""),
      audioTrack: data.audioTrack !== undefined ? data.audioTrack : (parsed.audioTrack || ""),
      mediaUrl: data.mediaUrl !== undefined ? data.mediaUrl : (parsed.mediaUrl || ""),
      assignedTo: data.assignedTo !== undefined ? data.assignedTo : (parsed.assignedTo || ""),
      editor: data.editor !== undefined ? data.editor : (parsed.editor || ""),
      scheduledDate: data.scheduledDate !== undefined ? data.scheduledDate : (parsed.scheduledDate || ""),
      cta: data.cta !== undefined ? data.cta : (parsed.cta || ""),
      notes: data.notes !== undefined ? data.notes : (parsed.notes || ""),
    };

    const updated = await prisma.marketingReel.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title : existing.title,
        views: data.views !== undefined ? data.views : existing.views,
        likes: data.likes !== undefined ? data.likes : existing.likes,
        status: data.status !== undefined ? data.status : existing.status,
        duration: JSON.stringify(updatedMeta),
      },
    });

    revalidatePath("/crm/marketing/reels");
    return updated;
  } catch (err: any) {
    console.error("Error updating reel:", err);
    return null;
  }
}

export async function updateReelStatus(id: string, status: string) {
  try {
    if (!id || id.startsWith("temp-")) return null;

    const res = await prisma.marketingReel.updateMany({
      where: { id },
      data: { status },
    });
    revalidatePath("/crm/marketing/reels");
    return res;
  } catch (err: any) {
    console.error("Error updating reel status:", err);
    return null;
  }
}

export async function deleteReel(id: string) {
  try {
    if (!id || id.startsWith("temp-")) {
      return { success: true, count: 0 };
    }
    const res = await prisma.marketingReel.deleteMany({ where: { id } });
    revalidatePath("/crm/marketing/reels");
    return { success: true, count: res.count };
  } catch (err: any) {
    console.error("Error deleting reel:", err);
    return { success: false, error: err.message };
  }
}
