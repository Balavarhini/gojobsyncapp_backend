export const dynamic = 'force-dynamic';
// @ts-nocheck
import { prisma } from "@/lib/db";
import SupportDashboardClient from "./SupportDashboardClient";

export default async function SupportDashboardPage() {
  const [
    totalCandidates,
    pendingProfiles,
    totalJobs,
    pendingJobs,
    totalEmployers,
    pendingEmployers
  ] = await Promise.all([
    prisma.candidate.count(),
    prisma.candidate.count({ where: { profileVerificationStatus: "Pending" } }),
    prisma.portalJob.count(),
    prisma.portalJob.count({ where: { verificationStatus: "Pending" } }),
    prisma.portalEmployer.count(),
    prisma.portalEmployer.count({ where: { verificationStatus: "Pending" } })
  ]);

  const recentCandidates = await prisma.candidate.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, profileVerificationStatus: true, createdAt: true }
  });

  const recentJobs = await prisma.portalJob.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, verificationStatus: true, createdAt: true }
  });

  const metrics = {
    totalCandidates,
    pendingProfiles,
    totalJobs,
    pendingJobs,
    totalEmployers,
    pendingEmployers
  };

  return <SupportDashboardClient metrics={metrics} recentCandidates={recentCandidates} recentJobs={recentJobs} />;
}

