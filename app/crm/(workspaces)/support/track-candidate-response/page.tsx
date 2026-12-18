import { prisma } from "@/lib/db";
import TrackResponseClient from "./TrackResponseClient";

export default async function TrackResponsePage() {
  // @ts-nocheck
  const shares = await (prisma as any).portalJobShare.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      candidateAccount: true,
      portalJob: {
        include: { employer: true }
      }
    }
  });

  return <TrackResponseClient shares={shares} />;
}
