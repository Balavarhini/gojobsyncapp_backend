import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sourceFilter = searchParams.get('source') || 'applied';
    const cursor = searchParams.get('cursor');

    const queryOptions: any = {
      where: {
        source: sourceFilter,
        OR: [
          { resumeUrl: null },
          { currentRole: null },
          { expectedSalary: null }
        ]
      },
      take: 10,
      orderBy: { id: 'desc' }
    };

    if (cursor) {
      queryOptions.cursor = { id: cursor };
      queryOptions.skip = 1;
    }

    const incompleteCandidates = await prisma.candidate.findMany(queryOptions);

    const nextCursor = incompleteCandidates.length === 10 ? incompleteCandidates[9].id : null;

    const totalCount = await prisma.candidate.count({
      where: {
        source: sourceFilter,
        OR: [
          { resumeUrl: null },
          { currentRole: null },
          { expectedSalary: null }
        ]
      }
    });

    const totalApplied = await prisma.candidate.count({ where: { source: 'applied' } });
    const totalUploaded = await prisma.candidate.count({ where: { source: 'excel_upload' } });

    return NextResponse.json({
      data: incompleteCandidates,
      nextCursor,
      totalCount,
      totalApplied,
      totalUploaded
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch operations data' }, { status: 500 });
  }
}
