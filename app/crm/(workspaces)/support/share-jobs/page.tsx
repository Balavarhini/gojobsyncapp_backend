export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import ShareJobsClient from "./ShareJobsClient";

export default async function ShareJobsPage() {
  const currentUserId = "placement-exec-123";

  // @ts-nocheck
  const jobs = await (prisma as any).portalJob.findMany({
    where: { verificationStatus: "Verified" },
    orderBy: { createdAt: 'desc' },
    include: { employer: true }
  });

  // @ts-nocheck
  const candidates = await prisma.candidateAccount.findMany({
    take: 100,
    orderBy: { id: 'desc' },
    include: {
      jobShares: true
    } as any
  });

  return <ShareJobsClient jobs={jobs} candidates={candidates} currentUserId={currentUserId} />;
}

