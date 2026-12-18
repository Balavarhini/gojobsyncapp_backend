"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export interface PostInput {
  title: string;
  platform: string;
  type?: string;
  status: string;
  date: string;
  caption?: string;
  hashtags?: string;
  mediaUrl?: string;
  assignedTo?: string;
  audience?: string;
  notes?: string;
}

export async function addPost(data: PostInput) {
  try {
    const typePayload = JSON.stringify({
      type: data.type || "Post",
      caption: data.caption || "",
      hashtags: data.hashtags || "",
      mediaUrl: data.mediaUrl || "",
      assignedTo: data.assignedTo || "",
      audience: data.audience || "",
      notes: data.notes || "",
    });

    const created = await prisma.marketingPost.create({
      data: {
        title: data.title,
        platform: data.platform,
        type: typePayload,
        status: data.status,
        date: data.date,
      },
    });

    revalidatePath("/crm/marketing/posts");
    return created;
  } catch (err: any) {
    console.error("Error creating marketing post:", err);
    throw err;
  }
}

export async function updatePost(id: string, data: Partial<PostInput>) {
  try {
    if (!id || id.startsWith("temp-")) return null;

    const existing = await prisma.marketingPost.findUnique({ where: { id } });
    if (!existing) return null;

    let parsed: any = {};
    try {
      if (existing.type.startsWith("{")) {
        parsed = JSON.parse(existing.type);
      } else {
        parsed = { type: existing.type };
      }
    } catch {
      parsed = { type: existing.type };
    }

    const updatedMeta = {
      type: data.type !== undefined ? data.type : (parsed.type || "Post"),
      caption: data.caption !== undefined ? data.caption : (parsed.caption || ""),
      hashtags: data.hashtags !== undefined ? data.hashtags : (parsed.hashtags || ""),
      mediaUrl: data.mediaUrl !== undefined ? data.mediaUrl : (parsed.mediaUrl || ""),
      assignedTo: data.assignedTo !== undefined ? data.assignedTo : (parsed.assignedTo || ""),
      audience: data.audience !== undefined ? data.audience : (parsed.audience || ""),
      notes: data.notes !== undefined ? data.notes : (parsed.notes || ""),
    };

    const updated = await prisma.marketingPost.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title : existing.title,
        platform: data.platform !== undefined ? data.platform : existing.platform,
        status: data.status !== undefined ? data.status : existing.status,
        date: data.date !== undefined ? data.date : existing.date,
        type: JSON.stringify(updatedMeta),
      },
    });

    revalidatePath("/crm/marketing/posts");
    return updated;
  } catch (err: any) {
    console.error("Error updating marketing post:", err);
    return null;
  }
}

export async function updatePostStatus(id: string, status: string) {
  try {
    if (!id || id.startsWith("temp-")) return null;

    const res = await prisma.marketingPost.updateMany({
      where: { id },
      data: { status },
    });
    revalidatePath("/crm/marketing/posts");
    return res;
  } catch (err: any) {
    console.error("Error updating marketing post status:", err);
    return null;
  }
}

export async function deletePost(id: string) {
  try {
    if (!id || id.startsWith("temp-")) {
      return { success: true, count: 0 };
    }
    const res = await prisma.marketingPost.deleteMany({ where: { id } });
    revalidatePath("/crm/marketing/posts");
    return { success: true, count: res.count };
  } catch (err: any) {
    console.error("Error deleting marketing post:", err);
    return { success: false, error: err.message };
  }
}
