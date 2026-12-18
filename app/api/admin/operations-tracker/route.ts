import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)));
    const skip = (page - 1) * limit;
    const assignedSupportId = searchParams.get('assignedSupportId');

    const where: any = {
      assignedSupportId: assignedSupportId ? assignedSupportId : { not: null },
      assignedById: { not: null }
    };

    const [total, candidates] = await Promise.all([
      prisma.candidate.count({ where }),
      prisma.candidate.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          assignedBy: { select: { id: true, name: true, role: true } },
          assignedSupport: { select: { id: true, name: true, role: true } },
        }
      })
    ]);

    // Calculate stats if assignedSupportId is provided
    let stats = null;
    if (assignedSupportId) {
      const allCandidatesForSupport = await prisma.candidate.findMany({
        where,
        select: { status: true, operationCallStatus: true }
      });
      
      const totalAssigned = allCandidatesForSupport.length;
      const completed = allCandidatesForSupport.filter(c => c.operationCallStatus === 'Completed' || c.status === 'completed').length;
      const pending = totalAssigned - completed;

      stats = { total: totalAssigned, pending, completed };
    }

    return NextResponse.json({
      data: candidates,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      stats
    });
  } catch (error: any) {
    console.error('Error fetching operations tracker:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch operations tracking data' }, { status: 500 });
  }
}
