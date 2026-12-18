"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function shareJobWithCandidates(jobId: string, candidateIds: string[], userId: string) {
  const shares = candidateIds.map(candidateId => ({
    portalJobId: jobId,
    candidateAccountId: candidateId,
    sharedByUserId: userId,
    status: "Shared"
  }));

  // @ts-ignore
  await prisma.portalJobShare.createMany({
    data: shares,
    skipDuplicates: true
  });

  revalidatePath("/crm/support/share-jobs");
  revalidatePath("/crm/support/track-candidate-response");
  revalidatePath("/crm/support/follow-ups");
}
