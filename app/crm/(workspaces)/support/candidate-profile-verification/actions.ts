"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function verifyCandidateProfile(id: string, status: "Verified" | "Rejected" | "Pending") {
  const data: any = { profileVerificationStatus: status };
  await prisma.candidate.update({
    where: { id },
    data,
  });
  revalidatePath("/crm/support/candidate-profile-verification");
}
