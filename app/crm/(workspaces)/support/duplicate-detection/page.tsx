export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import DuplicateClient from "./DuplicateClient";



export default async function DuplicateDetectionPage() {
  // Fetch all candidates to group in memory (avoids Prisma groupBy issue with connection pools)
  const allCandidates = await prisma.candidate.findMany({
    orderBy: { createdAt: 'desc' }
  });

  // Group them manually by email
  const duplicateGroups: Record<string, any[]> = {};
  allCandidates.forEach(c => {
    if (!c.email) return;
    if (!duplicateGroups[c.email]) duplicateGroups[c.email] = [];
    duplicateGroups[c.email].push(c);
  });

  // Filter only groups that have duplicates
  const actualDuplicates: Record<string, any[]> = {};
  for (const [email, group] of Object.entries(duplicateGroups)) {
    if (group.length > 1) {
      actualDuplicates[email] = group;
    }
  }

  return <DuplicateClient duplicateGroups={actualDuplicates} />;
}

