"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function updateStudentStatus(studentId: string, newStatus: string) {
  // @ts-ignore
  await prisma.campusStudent.update({
    where: { id: studentId },
    data: { status: newStatus },
  });
  revalidatePath("/crm/campus/recruitment-pipeline");
  revalidatePath("/crm/campus/student-registration");
  revalidatePath("/crm/campus/student-profiles");
}
