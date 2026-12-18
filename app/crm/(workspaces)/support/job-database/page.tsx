import { prisma } from "@/lib/db";
import JobDatabaseClient from "./JobDatabaseClient";

export default async function JobDatabasePage() {
  // @ts-nocheck
  const jobs = await (prisma as any).portalJob.findMany({
    where: {
      verificationStatus: "Verified"
    },
    orderBy: { createdAt: 'desc' },
    include: {
      employer: true
    }
  });

  return <JobDatabaseClient jobs={jobs} />;
}
