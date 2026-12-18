import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const cursor = searchParams.get('cursor');
    const sourceFilter = searchParams.get('source') || 'applied';

    const queryOptions: any = {
      where: {
        source: sourceFilter,
        OR: [
          { operationCallStatus: null },
          { operationCallStatus: 'pending' }
        ]
      },
      take: 10,
      orderBy: { createdAt: 'desc' }
    };

    if (cursor) {
      queryOptions.cursor = { id: cursor };
      queryOptions.skip = 1;
    }

    const unverifiedCandidates = await prisma.candidate.findMany(queryOptions);
    const nextCursor = unverifiedCandidates.length === 10 ? unverifiedCandidates[9].id : null;

    const totalCount = await prisma.candidate.count({
      where: {
        source: sourceFilter,
        OR: [
          { operationCallStatus: null },
          { operationCallStatus: 'pending' }
        ]
      }
    });

    const unverifiedApplied = await prisma.candidate.count({
      where: {
        source: 'applied',
        OR: [
          { operationCallStatus: null },
          { operationCallStatus: 'pending' }
        ]
      }
    });

    const unverifiedUploaded = await prisma.candidate.count({
      where: {
        source: 'excel_upload',
        OR: [
          { operationCallStatus: null },
          { operationCallStatus: 'pending' }
        ]
      }
    });

    const totalApplied = await prisma.candidateAccount.count();
    const totalUploaded = await prisma.candidate.count({ where: { source: 'excel_upload' } });

    return NextResponse.json({
      data: unverifiedCandidates,
      nextCursor,
      totalCount,
      unverifiedApplied,
      unverifiedUploaded,
      totalApplied,
      totalUploaded
    });
  } catch (error: any) {
    console.error('Error fetching unverified profiles:', error);
    return NextResponse.json({ error: 'Failed to fetch profiles' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    
    if (!body.id || !body.status) {
      return NextResponse.json({ error: 'Candidate ID and status are required' }, { status: 400 });
    }

    const updatedCandidate = await prisma.candidate.update({
      where: { id: body.id },
      data: {
        operationCallStatus: body.status, // e.g. 'verified', 'rejected'
        operationCallNotes: body.notes || null
      }
    });

    return NextResponse.json(updatedCandidate);
  } catch (error: any) {
    console.error('Error updating verification status:', error);
    return NextResponse.json({ error: 'Failed to update verification status' }, { status: 500 });
  }
}
