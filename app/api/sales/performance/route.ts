import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    // Get all sales reps
    const salesReps = await prisma.user.findMany({
      where: {
        designation: { in: ['BD Head', 'BD Manager', 'Sales Executive'] },
        isActive: true
      },
      select: {
        id: true,
        name: true,
        designation: true,
        avatar: true,
      }
    });

    // Group leads by DMS (Sales Rep)
    const leadsByDms = await prisma.companyLead.groupBy({
      by: ['dmsId', 'status'],
      _count: {
        id: true,
      }
    });

    // Process data to map to each sales rep
    const performanceData = salesReps.map(rep => {
      // Find all leads for this rep
      const repLeads = leadsByDms.filter(l => l.dmsId === rep.id);
      
      const totalAssigned = repLeads.reduce((sum, curr) => sum + curr._count.id, 0);
      
      const interested = repLeads.find(l => l.status === 'interested')?._count.id || 0;
      const notInterested = repLeads.find(l => l.status === 'not_interested')?._count.id || 0;
      const rnr = repLeads.find(l => l.status === 'rnr')?._count.id || 0;
      const callBack = repLeads.find(l => l.status === 'call_back')?._count.id || 0;
      
      const contacted = rnr + callBack + interested + notInterested;
      const conversionRate = totalAssigned > 0 ? ((interested / totalAssigned) * 100).toFixed(1) : "0.0";

      return {
        id: rep.id,
        name: rep.name,
        designation: rep.designation,
        avatar: rep.avatar,
        metrics: {
          totalAssigned,
          contacted,
          interested,
          conversionRate
        }
      };
    });

    // Sort by most interested leads, then by conversion rate
    performanceData.sort((a, b) => {
      if (b.metrics.interested !== a.metrics.interested) {
        return b.metrics.interested - a.metrics.interested;
      }
      return parseFloat(b.metrics.conversionRate) - parseFloat(a.metrics.conversionRate);
    });

    return NextResponse.json({
      data: performanceData
    });
  } catch (error) {
    console.error('Team Performance API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch team performance' }, { status: 500 });
  }
}
