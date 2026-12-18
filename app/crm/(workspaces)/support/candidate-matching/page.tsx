export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import CandidateMatchingClient from "./CandidateMatchingClient";

export default async function CandidateMatchingPage() {
  // Fetch active verified jobs
  // @ts-nocheck
  const jobs = await (prisma as any).portalJob.findMany({
    where: { verificationStatus: "Verified" },
    orderBy: { createdAt: 'desc' },
    include: { employer: true }
  });

  // Fetch candidate accounts to match against
  // Limiting to 100 for performance, in a real app this would be paginated or server-side searched
  // @ts-nocheck
  const candidates = await prisma.candidateAccount.findMany({
    take: 100,
    orderBy: { id: 'desc' },
    include: {
      portalPlacements: true
    } as any
  });

  return <CandidateMatchingClient jobs={jobs} candidates={candidates} />;
}

