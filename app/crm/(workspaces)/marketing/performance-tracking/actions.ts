"use server";
import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function addPerformance(data: { title: string; type: string; views: string; shares: number; status: string }) {
  // @ts-ignore - Prisma types may be cached by the IDE
  await prisma.marketingPerformance.create({
    data: {
      title: data.title,
      type: data.type,
      views: data.views,
      shares: data.shares,
      status: data.status,
    },
  });
  revalidatePath("/crm/marketing/performance-tracking");
}

export async function deletePerformance(id: string) {
  // @ts-ignore - Prisma types may be cached by the IDE
  await prisma.marketingPerformance.delete({ where: { id } });
  revalidatePath("/crm/marketing/performance-tracking");
}
