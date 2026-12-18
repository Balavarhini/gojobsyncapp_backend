import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const [
      totalCandidates,
      totalCompanies,
      totalJobs,
      pendingJobs,
      totalUsers,
      totalInvoices,
      totalPackages,
      dayResumeViews,
      weekResumeViews,
      totalResumes,
      viewedResumesGroup
    ] = await Promise.all([
      prisma.candidate.count().catch(() => 0),
      prisma.client.count().catch(() => 0),
      prisma.jobRequirement.count().catch(() => 0),
      prisma.jobRequirement.count({ where: { status: 'open' } }).catch(() => 0),
      prisma.user.count().catch(() => 0),
      (prisma as any).invoice?.count ? (prisma as any).invoice.count().catch(() => 0) : Promise.resolve(0),
      (prisma as any).package?.count ? (prisma as any).package.count().catch(() => 0) : Promise.resolve(0),
      prisma.auditLog.count({ where: { action: 'VIEW_RESUME', createdAt: { gte: startOfToday } } }).catch(() => 0),
      prisma.auditLog.count({ where: { action: 'VIEW_RESUME', createdAt: { gte: startOfWeek } } }).catch(() => 0),
      prisma.candidateAccount.count({ where: { resumeUrl: { not: null } } }).catch(() => 0),
      prisma.auditLog.groupBy({ by: ['details'], where: { action: 'VIEW_RESUME' } }).catch(() => [])
    ]);

    const pendingResumeViews = Math.max(0, totalResumes - (Array.isArray(viewedResumesGroup) ? viewedResumesGroup.length : 0));

    return NextResponse.json({
      totalCandidates,
      totalCompanies,
      totalJobs,
      pendingJobs,
      totalUsers,
      totalInvoices,
      totalPackages,
      dayResumeViews,
      weekResumeViews,
      pendingResumeViews,
    });
  } catch (error: any) {
    console.error('Error fetching admin stats:', error);
    return NextResponse.json({
      totalCandidates: 0,
      totalCompanies: 0,
      totalJobs: 0,
      pendingJobs: 0,
      totalUsers: 0,
      totalInvoices: 0,
      totalPackages: 0,
      dayResumeViews: 0,
      weekResumeViews: 0,
      pendingResumeViews: 0,
      message: error?.message || 'Error fetching stats'
    }, { status: 200 });
  }
}
