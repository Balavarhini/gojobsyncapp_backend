"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function addJob(data: { employerId: string; title: string; location: string; jobType: string; salary: string; status: string }) {
  // @ts-ignore
  await prisma.portalJob.create({
    data: {
      employerId: data.employerId,
      title: data.title,
      location: data.location,
      jobType: data.jobType,
      salary: data.salary,
      status: data.status,
    },
  });
  revalidatePath("/crm/support/job-management");
  revalidatePath("/crm/support/portal-reports");
}

export async function updateJobStatus(id: string, status: "Active" | "Closed" | "Draft") {
  // @ts-ignore
  await prisma.portalJob.update({
    where: { id },
    data: { status },
  });
  revalidatePath("/crm/support/job-management");
  revalidatePath("/crm/support/portal-reports");
}

export async function deleteJob(id: string) {
  // @ts-ignore
  await prisma.portalJob.delete({ where: { id } });
  revalidatePath("/crm/support/job-management");
  revalidatePath("/crm/support/portal-reports");
}
