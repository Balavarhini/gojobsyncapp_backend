import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const search = searchParams.get('q') || '';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const skip = (page - 1) * limit;
    
    const whereCondition = search ? {
      OR: [
        { name: { contains: search } },
        { email: { contains: search } },
        { skills: { contains: search } },
        { currentRole: { contains: search } },
      ]
    } : {};

    const [candidates, totalCount] = await prisma.$transaction([
      prisma.candidate.findMany({
        where: whereCondition,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          skills: true,
          experience: true,
          currentCompany: true,
          currentRole: true,
          expectedSalary: true,
          location: true,
          status: true,
          createdAt: true,
          resumeUrl: true,
          requirement: { select: { title: true } }
        }
      }),
      prisma.candidate.count({ where: whereCondition })
    ]);

    return NextResponse.json({
      data: candidates,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit)
      }
    });
  } catch (error) {
    console.error('Candidate API error:', error);
    return NextResponse.json({ error: 'Failed to fetch candidates' }, { status: 500 });
  }
}
