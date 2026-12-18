"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function submitReview(employeeId: string, managerId: string, reviewPeriod: string, rating: number, kpiScore: number, comments: string) {
  // @ts-ignore
  await prisma.performanceReview.create({
    data: {
      employeeId,
      managerId,
      reviewPeriod,
      rating,
      kpiScore,
      comments
    }
  });

  // Create a notification for the employee
  await prisma.notification.create({
    data: {
      userId: employeeId,
      title: "New Performance Review",
      message: `Your performance review for ${reviewPeriod} has been submitted.`,
      type: "info",
      link: "/crm/common/my-reviews"
    }
  });

  revalidatePath("/crm/hr/performance-reviews");
  revalidatePath("/crm/hr/hr-dashboard");
}

export async function updateReview(id: string, reviewPeriod: string, rating: number, kpiScore: number, comments: string) {
  // @ts-ignore
  await prisma.performanceReview.update({
    where: { id },
    data: { reviewPeriod, rating, kpiScore, comments }
  });
  
  revalidatePath("/crm/hr/performance-reviews");
  revalidatePath("/crm/hr/hr-dashboard");
}

export async function deleteReview(id: string) {
  // @ts-ignore
  await prisma.performanceReview.delete({
    where: { id }
  });
  
  revalidatePath("/crm/hr/performance-reviews");
  revalidatePath("/crm/hr/hr-dashboard");
}
