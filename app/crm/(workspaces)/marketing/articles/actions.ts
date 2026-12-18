"use server";
import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function addArticle(data: { title: string; category: string; date: string; reads: string; status: string }) {
  // @ts-ignore
  await prisma.marketingArticle.create({
    data: {
      title: data.title,
      category: data.category,
      date: data.date,
      reads: data.reads,
      status: data.status,
    },
  });
  revalidatePath("/crm/marketing/articles");
}

export async function deleteArticle(id: string) {
  // @ts-ignore
  await prisma.marketingArticle.delete({ where: { id } });
  revalidatePath("/crm/marketing/articles");
}
