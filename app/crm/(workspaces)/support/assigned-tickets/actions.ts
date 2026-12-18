"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function escalateTicket(id: string) {
  const updateData: any = { isEscalated: true };
  // @ts-ignore
  await prisma.ticket.update({
    where: { id },
    data: updateData,
  });
  revalidatePath("/crm/support/assigned-tickets");
  revalidatePath("/crm/support/escalated-tickets");
}

export async function updateTicketStatus(id: string, status: "open" | "resolved" | "closed") {
  // @ts-ignore
  await prisma.ticket.update({
    where: { id },
    data: { status },
  });
  revalidatePath("/crm/support/assigned-tickets");
  revalidatePath("/crm/support/resolve-tickets");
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
  revalidatePath("/crm/support/assigned-tickets");
}
