"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function sendCandidateMessage(candidateAccountId: string, message: string) {
  await prisma.candidateMessage.create({
    data: {
      candidateAccountId,
      sender: "hr",
      message
    }
  });
  revalidatePath("/crm/support/candidate-communication");
}
