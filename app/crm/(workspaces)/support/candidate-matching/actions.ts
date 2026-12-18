"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function createPlacement(candidateAccountId: string, portalJobId: string) {
  // @ts-ignore
  await prisma.portalPlacement.create({
    data: {
      candidateAccountId,
      portalJobId,
      status: "Placed" // Set as Placed for this MVP
    }
  });
  revalidatePath("/crm/support/candidate-matching");
  revalidatePath("/crm/support/placement-reports");
}
