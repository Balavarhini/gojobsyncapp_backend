export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import PlacementReportsClient from "./PlacementReportsClient";

export default async function PlacementReportsPage() {
  const [totalPlacements, totalJobs, totalCandidates] = await Promise.all([
    // @ts-ignore
    prisma.portalPlacement.count(),
    // @ts-ignore
    prisma.portalJob.count({ where: { verificationStatus: "Verified" } }),
    // @ts-ignore
    prisma.candidateAccount.count()
  ]);

  // @ts-ignore
  const recentPlacements = await prisma.portalPlacement.findMany({
    take: 20,
    orderBy: { createdAt: 'desc' },
    include: {
      candidateAccount: { select: { id: true, name: true, email: true } },
      portalJob: { 
        select: { 
          id: true, 
          title: true,
          employer: { select: { companyName: true } }
        } 
      }
    }
  });

  const metrics = {
    totalPlacements,
    totalJobs,
    totalCandidates
  };

  return <PlacementReportsClient metrics={metrics} recentPlacements={recentPlacements} />;
}

