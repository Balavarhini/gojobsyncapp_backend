import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const totalCandidates = await prisma.candidateAccount.count();
    const totalEmployers = await prisma.employer.count();
    const totalApplications = await prisma.candidateApplication.count();
    
    const activeCampaigns = await prisma.marketingCampaign.count({
      where: { status: 'Active' }
    });

    const recentCampaigns = await prisma.marketingCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    // 30 days registrations trend for chart
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentCandidates = await prisma.candidateAccount.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true }
    });

    const dailyCounts: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateString = d.toISOString().split('T')[0];
      dailyCounts[dateString] = 0;
    }

    recentCandidates.forEach(c => {
      const dateString = c.createdAt.toISOString().split('T')[0];
      if (dailyCounts[dateString] !== undefined) {
        dailyCounts[dateString]++;
      }
    });

    const chartData = Object.keys(dailyCounts).map(date => ({
      date,
      count: dailyCounts[date]
    })).sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json({
      metrics: {
        totalCandidates,
        totalEmployers,
        totalApplications,
        activeCampaigns
      },
      recentCampaigns,
      chartData
    });
  } catch (error: any) {
    console.error('Error fetching marketing dashboard data:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
