"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function updateProgrammingScore(studentId: string, score: number) {
  // @ts-ignore
  await prisma.campusTechnicalRecord.update({
    where: { studentId },
    data: { programmingScore: score },
  });
  revalidatePath("/crm/campus/programming-assessments");
}

export async function advanceToInterview(studentId: string) {
  // @ts-ignore
  await prisma.campusTechnicalRecord.update({
    where: { studentId },
    data: { status: "Programming Passed" },
  });
  revalidatePath("/crm/campus/programming-assessments");
}

export async function rejectFromProgramming(studentId: string) {
  // @ts-ignore
  await prisma.campusTechnicalRecord.update({
    where: { studentId },
    data: { status: "Rejected" },
  });
  revalidatePath("/crm/campus/programming-assessments");
}
