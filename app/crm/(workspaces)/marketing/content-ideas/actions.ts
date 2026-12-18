"use server";
import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function addIdea(data: { idea: string; category: string; priority: string }) {
  await prisma.marketingIdea.create({
    data: {
      idea: data.idea,
      category: data.category,
      priority: data.priority,
    },
  });
  revalidatePath("/crm/marketing/content-ideas");
}

export async function deleteIdea(id: string) {
  await prisma.marketingIdea.delete({ where: { id } });
  revalidatePath("/crm/marketing/content-ideas");
}
