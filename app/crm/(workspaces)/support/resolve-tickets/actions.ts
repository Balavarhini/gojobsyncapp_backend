"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function reopenTicket(id: string) {
  // @ts-ignore
  await prisma.ticket.update({
    where: { id },
    data: { status: "open" },
  });
  revalidatePath("/crm/support/resolve-tickets");
  revalidatePath("/crm/support/assigned-tickets");
}
