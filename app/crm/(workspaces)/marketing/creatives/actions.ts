"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export interface CreativeInput {
  title: string;
  type?: string;
  platform: string;
  status: string;
  dimensions?: string;
  assetUrl?: string;
  brief?: string;
  copyText?: string;
  assignedTo?: string;
  dueDate?: string;
  notes?: string;
}

export async function addCreative(data: CreativeInput) {
  try {
    const typePayload = JSON.stringify({
      type: data.type || "Social Poster",
      dimensions: data.dimensions || "1080x1350 (4:5)",
      assetUrl: data.assetUrl || "",
      brief: data.brief || "",
      copyText: data.copyText || "",
      assignedTo: data.assignedTo || "",
      dueDate: data.dueDate || "",
      notes: data.notes || "",
    });

    const created = await prisma.marketingCreative.create({
      data: {
        title: data.title,
        type: typePayload,
        platform: data.platform,
        status: data.status || "Draft",
      },
    });

    revalidatePath("/crm/marketing/creatives");
    return created;
  } catch (err: any) {
    console.error("Error creating creative:", err);
    throw err;
  }
}

export async function updateCreative(id: string, data: Partial<CreativeInput>) {
  try {
    if (!id || id.startsWith("temp-")) return null;

    const existing = await prisma.marketingCreative.findUnique({ where: { id } });
    if (!existing) return null;

    let parsed: any = {};
    try {
      if (existing.type && existing.type.startsWith("{")) {
        parsed = JSON.parse(existing.type);
      } else {
        parsed = { type: existing.type };
      }
    } catch {
      parsed = { type: existing.type };
    }

    const updatedMeta = {
      type: data.type !== undefined ? data.type : (parsed.type || "Social Poster"),
      dimensions: data.dimensions !== undefined ? data.dimensions : (parsed.dimensions || "1080x1350 (4:5)"),
      assetUrl: data.assetUrl !== undefined ? data.assetUrl : (parsed.assetUrl || ""),
      brief: data.brief !== undefined ? data.brief : (parsed.brief || ""),
      copyText: data.copyText !== undefined ? data.copyText : (parsed.copyText || ""),
      assignedTo: data.assignedTo !== undefined ? data.assignedTo : (parsed.assignedTo || ""),
      dueDate: data.dueDate !== undefined ? data.dueDate : (parsed.dueDate || ""),
      notes: data.notes !== undefined ? data.notes : (parsed.notes || ""),
    };

    const updated = await prisma.marketingCreative.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title : existing.title,
        platform: data.platform !== undefined ? data.platform : existing.platform,
        status: data.status !== undefined ? data.status : existing.status,
        type: JSON.stringify(updatedMeta),
      },
    });

    revalidatePath("/crm/marketing/creatives");
    return updated;
  } catch (err: any) {
    console.error("Error updating creative:", err);
    return null;
  }
}

export async function updateCreativeStatus(id: string, status: string) {
  try {
    if (!id || id.startsWith("temp-")) return null;

    const res = await prisma.marketingCreative.updateMany({
      where: { id },
      data: { status },
    });
    revalidatePath("/crm/marketing/creatives");
    return res;
  } catch (err: any) {
    console.error("Error updating creative status:", err);
    return null;
  }
}

export async function deleteCreative(id: string) {
  try {
    if (!id || id.startsWith("temp-")) {
      return { success: true, count: 0 };
    }
    const res = await prisma.marketingCreative.deleteMany({ where: { id } });
    revalidatePath("/crm/marketing/creatives");
    return { success: true, count: res.count };
  } catch (err: any) {
    console.error("Error deleting creative:", err);
    return { success: false, error: err.message };
  }
}
