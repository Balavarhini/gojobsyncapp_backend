"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function updateTicketStatus(id: string, status: "open" | "resolved" | "closed") {
  // @ts-ignore
  await prisma.ticket.update({
    where: { id },
    data: { status },
  });
  revalidatePath("/crm/support/escalated-tickets");
  revalidatePath("/crm/support/support-reports");
}

export async function addTicketMessage(ticketId: string, senderId: string, message: string) {
  // @ts-ignore
  await prisma.ticketMessage.create({
    data: {
      ticketId,
      senderId,
      message
    }
  });
  revalidatePath("/crm/support/escalated-tickets");
}
