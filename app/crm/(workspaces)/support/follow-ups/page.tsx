import { prisma } from "@/lib/db";
import FollowUpsClient from "./FollowUpsClient";

export default async function FollowUpsPage() {
  // @ts-nocheck
  const followUps = await (prisma as any).portalJobShare.findMany({
    where: {
      status: "Shared",
      OR: [
        { nextFollowUpDate: null },
        { nextFollowUpDate: { lte: new Date() } }
      ]
    },
    orderBy: { updatedAt: 'asc' }, // Oldest first
    include: {
      candidateAccount: true,
      portalJob: {
        include: { employer: true }
      }
    }
  });

  return <FollowUpsClient shares={followUps} />;
}
