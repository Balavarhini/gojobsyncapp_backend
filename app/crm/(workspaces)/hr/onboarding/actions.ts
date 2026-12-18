"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function toggleTaskComplete(taskId: string, currentStatus: boolean) {
  // @ts-ignore
  await (prisma as any).onboardingTask.update({
    where: { id: taskId },
    data: {
      isCompleted: !currentStatus,
      completedAt: !currentStatus ? new Date() : null
    }
  });

  revalidatePath("/crm/hr/onboarding");
}

export async function addTask(employeeId: string, taskName: string) {
  // @ts-ignore
  await (prisma as any).onboardingTask.create({
    data: {
      employeeId,
      taskName
    }
  });
  
  revalidatePath("/crm/hr/onboarding");
}

export async function editTask(taskId: string, newTaskName: string) {
  await (prisma as any).onboardingTask.update({
    where: { id: taskId },
    data: { taskName: newTaskName }
  });
  revalidatePath("/crm/hr/onboarding");
}

export async function deleteTask(taskId: string) {
  await (prisma as any).onboardingTask.delete({
    where: { id: taskId }
  });
  revalidatePath("/crm/hr/onboarding");
}
