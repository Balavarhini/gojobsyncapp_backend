import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const totalCandidates = await prisma.candidate.count();
    
    // Count active interviews (scheduled or in progress)
    const activeInterviews = await prisma.interview.count({
      where: {
        status: { in: ['scheduled', 'in_progress'] }
      }
    });

    const openRequirements = await prisma.jobRequirement.count({
      where: { status: 'open' }
    });

    const recentPlacements = await prisma.placement.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        candidate: { select: { name: true } },
        client: { select: { companyName: true } }
      }
    });

    // Get counts of open requirements by Client
    const activeClientsData = await prisma.jobRequirement.groupBy({
      by: ['clientId'],
      where: { status: 'open' },
      _count: { id: true }
    });

    // enrich with client names
    const enrichedClients = await Promise.all(activeClientsData.map(async (ac) => {
      const client = await prisma.client.findUnique({ where: { id: ac.clientId }});
      return {
        clientName: client?.companyName || 'Unknown',
        openJobs: ac._count.id
      };
    }));

    return NextResponse.json({
      totalCandidates,
      activeInterviews,
      openRequirements,
      recentPlacements,
      activeClients: enrichedClients.slice(0, 5) // top 5
    });
  } catch (error) {
    console.error('TA Dashboard API error:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
