"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function upsertScreeningScore(studentId: string, score: number) {
  // @ts-ignore
  await prisma.campusTechnicalRecord.upsert({
    where: { studentId },
    update: { screeningScore: score },
    create: { studentId, screeningScore: score },
  });
  revalidatePath("/crm/campus/technical-screening");
}

export async function advanceToProgramming(studentId: string) {
  // @ts-ignore
  await prisma.campusTechnicalRecord.upsert({
    where: { studentId },
    update: { status: "Screening Passed" },
    create: { studentId, status: "Screening Passed" },
  });
  revalidatePath("/crm/campus/technical-screening");
}

export async function rejectStudent(studentId: string) {
  // @ts-ignore
  await prisma.campusTechnicalRecord.upsert({
    where: { studentId },
    update: { status: "Rejected" },
    create: { studentId, status: "Rejected" },
  });
  // Also update the main student record if needed, but we'll just track it here for now
  revalidatePath("/crm/campus/technical-screening");
}
