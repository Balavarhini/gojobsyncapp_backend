"use server";
import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function addContentItem(data: { title: string; type: string; words: number; status: string }) {
  // @ts-ignore
  await prisma.marketingContentItem.create({
    data: {
      title: data.title,
      type: data.type,
      words: data.words,
      status: data.status,
    },
  });
  revalidatePath("/crm/marketing/content-creation");
}

export async function deleteContentItem(id: string) {
  // @ts-ignore
  await prisma.marketingContentItem.delete({ where: { id } });
  revalidatePath("/crm/marketing/content-creation");
}
