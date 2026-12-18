export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import HRDashboardClient from "./HRDashboardClient";

export default async function HRDashboardPage() {
  const todayStr = new Date().toISOString().split("T")[0];

  const totalEmployees = await prisma.user.count({ where: { isActive: true } });
  
  const presentToday = await prisma.attendance.count({
    where: { date: todayStr, status: "present" }
  });

  const pendingLeaves = await prisma.leaveRequest.count({
    where: { status: "pending" }
  });

  // Calculate average KPI score
  // @ts-ignore
  const reviews = await (prisma as any).performanceReview.findMany({
    select: { kpiScore: true }
  });
  const avgKpiScore = reviews.length > 0 
    ? Math.round(reviews.reduce((acc: number, curr: any) => acc + curr.kpiScore, 0) / reviews.length) 
    : 0;

  // Group by department
  const users = await prisma.user.findMany({ where: { isActive: true }, select: { department: true } });
  const deptMap: Record<string, number> = {};
  users.forEach(u => {
    const d = u.department || "General";
    deptMap[d] = (deptMap[d] || 0) + 1;
  });
  const departmentCounts = Object.entries(deptMap).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

  // Recent reviews
  // @ts-ignore
  const recentReviews = await (prisma as any).performanceReview.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { employee: { select: { name: true } } }
  });

  const metrics = {
    totalEmployees,
    presentToday,
    pendingLeaves,
    avgKpiScore,
    departmentCounts,
    recentReviews
  };

  return <HRDashboardClient metrics={metrics} />;
}

