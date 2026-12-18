"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";



export async function addEmployer(data: { name: string; email: string; phone: string; companyName: string; website: string }) {
  // @ts-ignore
  await prisma.portalEmployer.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      companyName: data.companyName,
      website: data.website,
    },
  });
  revalidatePath("/crm/support/employer-verification");
  revalidatePath("/crm/support/job-management");
  revalidatePath("/crm/support/portal-reports");
}

export async function updateEmployerVerification(id: string, status: "Verified" | "Rejected" | "Pending") {
  // @ts-ignore
  await prisma.portalEmployer.update({
    where: { id },
    data: { verificationStatus: status },
  });
  revalidatePath("/crm/support/employer-verification");
  revalidatePath("/crm/support/job-management");
  revalidatePath("/crm/support/portal-reports");
}

export async function deleteEmployer(id: string) {
  // @ts-ignore
  await prisma.portalEmployer.delete({ where: { id } });
  revalidatePath("/crm/support/employer-verification");
  revalidatePath("/crm/support/job-management");
  revalidatePath("/crm/support/portal-reports");
}
