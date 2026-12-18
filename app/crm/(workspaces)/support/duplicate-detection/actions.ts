"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function deleteCandidate(id: string) {
  await prisma.candidate.delete({ where: { id } });
  revalidatePath("/crm/support/duplicate-detection");
  revalidatePath("/crm/support/candidate-profile-verification");
}
