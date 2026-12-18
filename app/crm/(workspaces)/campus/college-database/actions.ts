"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function addCollege(data: { name: string; location: string; contactPerson: string; contactPhone: string; contactEmail: string; tier: string; status: string }) {
  await prisma.college.create({
    data: {
      name: data.name,
      location: data.location,
      contactPerson: data.contactPerson,
      contactPhone: data.contactPhone,
      contactEmail: data.contactEmail,
      tier: data.tier,
      status: data.status,
    },
  });
  revalidatePath("/crm/campus/college-database");
}

export async function deleteCollege(id: string) {
  await prisma.college.delete({ where: { id } });
  revalidatePath("/crm/campus/college-database");
}
