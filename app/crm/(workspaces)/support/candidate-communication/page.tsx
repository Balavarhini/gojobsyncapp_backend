export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import CandidateCommunicationClient from "./CandidateCommunicationClient";

export default async function CandidateCommunicationPage() {
  // Fetch ALL candidates as requested, but ONLY necessary fields to prevent Prisma payload limits
  const allCandidates = await prisma.candidateAccount.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      messages: {
        select: {
          id: true,
          sender: true,
          message: true,
          sentAt: true
        },
        orderBy: { sentAt: 'asc' }
      }
    }
  });

  // Sort by latest message time first, then by newly registered
  allCandidates.sort((a, b) => {
    const aLastMessage = a.messages.length > 0 ? new Date(a.messages[a.messages.length - 1].sentAt).getTime() : 0;
    const bLastMessage = b.messages.length > 0 ? new Date(b.messages[b.messages.length - 1].sentAt).getTime() : 0;
    
    if (aLastMessage > 0 || bLastMessage > 0) {
      if (aLastMessage !== bLastMessage) return bLastMessage - aLastMessage;
    }
    // Fallback to createdAt is handled by the initial Prisma orderBy, but we can reinforce it:
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return <CandidateCommunicationClient candidates={allCandidates} />;
}

