import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const leadsByStatus = await prisma.companyLead.groupBy({
      by: ['status'],
      _count: {
        id: true,
      },
    });

    // Map Prisma group by results into a structured funnel
    const dataMap = leadsByStatus.reduce((acc, curr) => {
      acc[curr.status] = curr._count.id;
      return acc;
    }, {} as Record<string, number>);

    const fresh = dataMap['fresh'] || 0;
    const contacted = (dataMap['call_back'] || 0) + (dataMap['rnr'] || 0) + (dataMap['updated'] || 0);
    const interested = dataMap['interested'] || 0;
    const notInterested = dataMap['not_interested'] || 0;

    const total = fresh + contacted + interested + notInterested;

    const funnelData = [
      { stage: 'Total Leads', count: total },
      { stage: 'Contacted', count: contacted + interested + notInterested },
      { stage: 'Interested', count: interested },
    ];

    return NextResponse.json({
      funnelData,
      breakdown: {
        fresh,
        contacted,
        interested,
        notInterested
      }
    });
  } catch (error) {
    console.error('Sales Conversion API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch conversion data' }, { status: 500 });
  }
}
