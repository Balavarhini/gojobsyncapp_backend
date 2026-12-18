"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function addStudent(data: { driveId: string; name: string; email: string; phone: string; department: string; cgpa: string; status: string }) {
  // @ts-ignore
  await prisma.campusStudent.create({
    data: {
      driveId: data.driveId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      department: data.department,
      cgpa: data.cgpa,
      status: data.status,
    },
  });
  revalidatePath("/crm/campus/student-registration");
}

export async function addStudentsBulk(students: any[]) {
  // @ts-ignore
  await prisma.campusStudent.createMany({
    data: students.map(s => ({
      driveId: s.driveId,
      name: s.name,
      email: s.email,
      phone: String(s.phone || ""),
      department: s.department || "General",
      cgpa: String(s.cgpa || ""),
      status: s.status || "Registered",
    })),
    skipDuplicates: true,
  });
  revalidatePath("/crm/campus/student-registration");
}

export async function deleteStudent(id: string) {
  // @ts-ignore
  await prisma.campusStudent.delete({ where: { id } });
  revalidatePath("/crm/campus/student-registration");
}
