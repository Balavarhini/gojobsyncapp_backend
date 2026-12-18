"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function addVenue(data: { collegeId: string; name: string; capacity: number; facilities: string; status: string }) {
  // @ts-ignore
  await prisma.campusVenue.create({
    data: {
      collegeId: data.collegeId,
      name: data.name,
      capacity: data.capacity,
      facilities: data.facilities,
      status: data.status,
    },
  });
  revalidatePath("/crm/campus/venue-management");
}

export async function deleteVenue(id: string) {
  // @ts-ignore
  await prisma.campusVenue.delete({ where: { id } });
  revalidatePath("/crm/campus/venue-management");
}
