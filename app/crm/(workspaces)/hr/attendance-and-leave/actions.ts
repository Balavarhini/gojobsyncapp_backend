"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function markAttendance(userId: string, date: string, status: string) {
  // Check if exists
  const existing = await prisma.attendance.findFirst({
    where: { userId, date }
  });

  if (existing) {
    await prisma.attendance.update({
      where: { id: existing.id },
      data: { status }
    });
  } else {
    await prisma.attendance.create({
      data: {
        userId,
        date,
        loginTime: new Date(),
        status
      }
    });
  }
  revalidatePath("/crm/hr/attendance-and-leave");
  revalidatePath("/crm/hr/hr-dashboard");
}

export async function processLeave(leaveId: string, status: string) {
  await prisma.leaveRequest.update({
    where: { id: leaveId },
    data: { status }
  });
  revalidatePath("/crm/hr/attendance-and-leave");
}
