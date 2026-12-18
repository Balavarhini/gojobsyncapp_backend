"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function addDrive(data: { collegeId: string; date: string; status: string; expectedStudents: number; requirements: string }) {
  await prisma.campusDrive.create({
    data: {
      collegeId: data.collegeId,
      date: data.date,
      status: data.status,
      expectedStudents: data.expectedStudents,
      requirements: data.requirements,
    },
  });
  revalidatePath("/crm/campus/drive-management");
}

export async function deleteDrive(id: string) {
  await prisma.campusDrive.delete({ where: { id } });
  revalidatePath("/crm/campus/drive-management");
}
