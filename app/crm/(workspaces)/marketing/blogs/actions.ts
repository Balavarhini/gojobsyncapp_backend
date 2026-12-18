"use server";
import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function addBlog(data: { title: string; author: string; date: string; reads: string; status: string }) {
  // @ts-ignore
  await prisma.marketingBlog.create({
    data: {
      title: data.title,
      author: data.author,
      date: data.date,
      reads: data.reads,
      status: data.status,
    },
  });
  revalidatePath("/crm/marketing/blogs");
}

export async function deleteBlog(id: string) {
  // @ts-ignore
  await prisma.marketingBlog.delete({ where: { id } });
  revalidatePath("/crm/marketing/blogs");
}
