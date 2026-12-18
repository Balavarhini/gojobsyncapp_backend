export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import ProfileVerificationClient from "./ProfileVerificationClient";



export default async function CandidateProfileVerificationPage() {
  const candidates = await prisma.candidate.findMany({
    orderBy: { createdAt: 'desc' },
    // Optionally take a limit so we don't load 10,000 candidates at once
    take: 100 
  });

  return <ProfileVerificationClient candidates={candidates} />;
}

