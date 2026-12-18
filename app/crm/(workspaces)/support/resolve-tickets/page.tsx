export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import ResolveTicketsClient from "./ResolveTicketsClient";

export default async function ResolveTicketsPage() {
  // In a real app this would come from auth()
  const currentUserId = "support-agent-123";

  // @ts-nocheck
  const whereClause: any = { 
    status: { in: ["resolved", "closed"] }
    // assignedToId: currentUserId // Commented out for demo purposes
  };

  const tickets = await prisma.ticket.findMany({
    where: whereClause,
    orderBy: { updatedAt: 'desc' },
    include: {
      creator: { select: { id: true, name: true } }
    }
  });

  return <ResolveTicketsClient tickets={tickets} />;
}

