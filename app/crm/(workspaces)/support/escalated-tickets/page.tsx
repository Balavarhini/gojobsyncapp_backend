export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import EscalatedTicketsClient from "./EscalatedTicketsClient";

export default async function EscalatedTicketsPage() {
  const whereClause: any = { isEscalated: true };
  const tickets = await prisma.ticket.findMany({
    where: whereClause,
    orderBy: {
      createdAt: 'desc'
    },
    include: {
      creator: {
        select: { id: true, name: true }
      },
      messages: {
        orderBy: { createdAt: 'asc' },
        include: {
          sender: { select: { id: true, name: true } }
        }
      }
    }
  });

  // Just passing a dummy user ID for now since we don't have session auth set up here.
  // In a real app this would come from auth()
  const currentUserId = "support-lead-123";

  return <EscalatedTicketsClient tickets={tickets} currentUserId={currentUserId} />;
}

