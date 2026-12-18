export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import AssignedTicketsClient from "./AssignedTicketsClient";

export default async function AssignedTicketsPage() {
  // In a real app this would come from auth()
  const currentUserId = "support-agent-123";

  // @ts-nocheck
  const whereClause: any = { 
    status: "open",
    isEscalated: false
    // assignedToId: currentUserId // Commented out for demo purposes to show all open unescalated tickets
  };

  const tickets = await prisma.ticket.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    include: {
      creator: { select: { id: true, name: true } },
      messages: {
        orderBy: { createdAt: 'asc' },
        include: { sender: { select: { id: true, name: true } } }
      }
    }
  });

  return <AssignedTicketsClient tickets={tickets} currentUserId={currentUserId} />;
}

