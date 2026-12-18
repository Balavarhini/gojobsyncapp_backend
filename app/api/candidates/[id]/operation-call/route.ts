import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { status, notes, screenshot, isCompleted } = body;

    const candidate = await prisma.candidate.findUnique({
      where: { id }
    });

    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    // Prepare data to update
    const updateData: any = {
      operationCallStatus: status,
      operationCallNotes: notes,
      status: isCompleted ? 'completed' : 'new'
    };
    
    // Only update screenshot if it was provided (allows partial updates without overwriting existing ss)
    if (screenshot !== undefined) {
      updateData.operationCallScreenshot = screenshot;
    }

    const updatedCandidate = await prisma.candidate.update({
      where: { id },
      data: updateData
    });

    return NextResponse.json(updatedCandidate);
  } catch (error: any) {
    console.error('Error updating operation call:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
