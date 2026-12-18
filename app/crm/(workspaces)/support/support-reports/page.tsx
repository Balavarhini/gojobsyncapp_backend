export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import SupportReportsClient from "./SupportReportsClient";

export default async function SupportReportsPage() {
  const [
    totalTickets,
    openTickets,
    resolvedTickets,
    closedTickets,
    escalatedTickets,
    totalMessages
  ] = await Promise.all([
    // @ts-ignore
    prisma.ticket.count(),
    // @ts-ignore
    prisma.ticket.count({ where: { status: "open" } }),
    // @ts-ignore
    prisma.ticket.count({ where: { status: "resolved" } }),
    // @ts-ignore
    prisma.ticket.count({ where: { status: "closed" } }),
    // @ts-ignore
    prisma.ticket.count({ where: { isEscalated: true } }),
    // @ts-ignore
    prisma.ticketMessage.count()
  ]);

  const metrics = {
    totalTickets,
    openTickets,
    resolvedTickets,
    closedTickets,
    escalatedTickets,
    totalMessages
  };

  return <SupportReportsClient metrics={metrics} />;
}

