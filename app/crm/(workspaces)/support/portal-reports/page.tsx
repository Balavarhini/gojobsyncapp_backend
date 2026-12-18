export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import ReportsClient from "./ReportsClient";



export default async function PortalReportsPage() {
  // @ts-ignore
  const [totalEmployers, verifiedEmployers, totalJobs, activeJobs, recentEmployers, recentJobs] = await Promise.all([
    // @ts-ignore
    prisma.portalEmployer.count(),
    // @ts-ignore
    prisma.portalEmployer.count({ where: { verificationStatus: "Verified" } }),
    // @ts-ignore
    prisma.portalJob.count(),
    // @ts-ignore
    prisma.portalJob.count({ where: { status: "Active" } }),
    // @ts-ignore
    prisma.portalEmployer.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
    // @ts-ignore
    prisma.portalJob.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { employer: true } })
  ]);

  const stats = {
    totalEmployers,
    verifiedEmployers,
    totalJobs,
    activeJobs,
    recentEmployers,
    recentJobs
  };

  return <ReportsClient stats={stats} />;
}

