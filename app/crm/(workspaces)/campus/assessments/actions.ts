"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function addAssessment(data: { driveId: string; title: string; type: string; date: string; status: string }) {
  // @ts-ignore
  await prisma.campusAssessment.create({
    data: {
      driveId: data.driveId,
      title: data.title,
      type: data.type,
      date: data.date,
      status: data.status,
    },
  });
  revalidatePath("/crm/campus/assessments");
}

export async function deleteAssessment(id: string) {
  // @ts-ignore
  await prisma.campusAssessment.delete({ where: { id } });
  revalidatePath("/crm/campus/assessments");
}
