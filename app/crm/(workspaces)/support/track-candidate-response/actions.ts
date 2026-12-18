"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function updateShareStatus(shareId: string, status: string, remarks?: string, followUpDate?: Date | null) {
  const dataToUpdate: any = { status };
  if (remarks !== undefined) dataToUpdate.remarks = remarks;
  if (followUpDate !== undefined) dataToUpdate.nextFollowUpDate = followUpDate;

  // @ts-ignore
  await (prisma as any).portalJobShare.update({
    where: { id: shareId },
    data: dataToUpdate
  });

  revalidatePath("/crm/support/track-candidate-response");
  revalidatePath("/crm/support/follow-ups");
}
