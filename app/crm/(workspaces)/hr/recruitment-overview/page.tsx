export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import RecruitmentOverviewClient from "./RecruitmentOverviewClient";

export default async function RecruitmentOverviewPage() {
  const candidates = await prisma.candidate.findMany({
    where: { 
      // Exclude completely raw or fully archived/rejected old ones if we wanted to
      // For now, show active pipeline + recent hires
      status: { notIn: ["Rejected"] } 
    },
    orderBy: { updatedAt: 'desc' },
    take: 50
  });

  // Calculate metrics
  const total = await prisma.candidate.count();
  
  // Count from both ERP and Application tables to ensure accurate reflection of Pipeline actions
  const screeningERP = await (prisma as any).candidate.count({ where: { status: "shortlisted" } });
  const screeningApps = await (prisma as any).candidateApplication.count({ where: { status: "shortlisted" } });
  const screening = screeningERP + screeningApps;

  const interviewingERP = await (prisma as any).candidate.count({ where: { status: { in: ["interview_scheduled", "interviewed"] } } });
  const interviewingApps = await (prisma as any).candidateApplication.count({ where: { status: "interviewing" } });
  const interviewing = interviewingERP + interviewingApps;

  const hiredERP = await (prisma as any).candidate.count({ where: { status: "joined" } });
  const hiredApps = await (prisma as any).candidateApplication.count({ where: { status: "selected" } });
  const hired = hiredERP + hiredApps;

  const metrics = { total, screening, interviewing, hired };

  return <RecruitmentOverviewClient candidates={candidates} metrics={metrics} />;
}

