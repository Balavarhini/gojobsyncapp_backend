"use server";
import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function addPlan(data: { topic: string; type: string; channels: string; deadline: string; status: string }) {
  await prisma.marketingPlan.create({
    data: {
      topic: data.topic,
      type: data.type,
      channels: data.channels,
      deadline: data.deadline,
      status: data.status,
    },
  });
  revalidatePath("/crm/marketing/content-planning");
}

export async function deletePlan(id: string) {
  await prisma.marketingPlan.delete({ where: { id } });
  revalidatePath("/crm/marketing/content-planning");
}
