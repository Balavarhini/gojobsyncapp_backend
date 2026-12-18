export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import JobVerificationClient from "./JobVerificationClient";



export default async function JobVerificationPage() {
  // @ts-ignore
  const jobs = await prisma.portalJob.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      employer: true
    }
  });

  return <JobVerificationClient jobs={jobs} />;
}

