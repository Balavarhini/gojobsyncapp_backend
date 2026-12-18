"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function verifyJob(id: string, status: "Verified" | "Rejected" | "Pending") {
  // @ts-ignore
  await prisma.portalJob.update({
    where: { id },
    data: { verificationStatus: status },
  });
  revalidatePath("/crm/support/job-verification");
  revalidatePath("/crm/support/portal-reports");
  revalidatePath("/crm/support/job-management");
}
