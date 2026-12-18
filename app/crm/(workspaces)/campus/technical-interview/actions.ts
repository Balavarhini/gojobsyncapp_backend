"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function submitInterview(studentId: string, score: number, feedback: string, decision: "Selected" | "Rejected") {
  // @ts-ignore
  await prisma.campusTechnicalRecord.update({
    where: { studentId },
    data: { 
      interviewScore: score,
      interviewerFeedback: feedback,
      status: decision
    },
  });

  // Also update the main pipeline status
  // @ts-ignore
  await prisma.campusStudent.update({
    where: { id: studentId },
    data: { status: decision }
  });

  revalidatePath("/crm/campus/technical-interview");
  revalidatePath("/crm/campus/recruitment-pipeline");
  revalidatePath("/crm/campus/student-profiles");
}
