export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import JobClient from "./JobClient";



export default async function JobManagementPage() {
  // @ts-ignore
  const jobs = await prisma.portalJob.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      employer: true
    }
  });

  const verifiedEmployers = await prisma.portalEmployer.findMany({
    where: { verificationStatus: "Verified" },
    orderBy: { companyName: 'asc' }
  });

  return <JobClient jobs={jobs} verifiedEmployers={verifiedEmployers} />;
}

