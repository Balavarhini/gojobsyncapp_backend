import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('q') || '';
    
    // We fetch follow-ups where status isn't completed/closed
    const whereCondition: any = {
      status: { notIn: ['completed', 'closed'] }
    };

    if (search) {
      whereCondition.candidate = {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ]
      };
    }

    const followUps = await prisma.followUp.findMany({
      where: whereCondition,
      orderBy: { createdAt: 'desc' },
      include: {
        candidate: {
          select: {
            name: true,
            email: true,
            phone: true,
            currentRole: true
          }
        },
        hr: {
          select: {
            name: true
          }
        }
      }
    });

    return NextResponse.json({ data: followUps });
  } catch (error) {
    console.error('Follow-ups Candidates API GET Error:', error);
    return NextResponse.json({ error: 'Failed to fetch candidate follow-ups' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, status, remarks } = await req.json();

    if (!id || (!status && !remarks)) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const dataToUpdate: any = {};
    if (status) dataToUpdate.status = status;
    if (remarks) dataToUpdate.remarks = remarks;

    const updatedFollowUp = await prisma.followUp.update({
      where: { id },
      data: dataToUpdate
    });

    return NextResponse.json({ data: updatedFollowUp, message: 'Status updated successfully' });
  } catch (error) {
    console.error('Follow-ups Candidates API PATCH Error:', error);
    return NextResponse.json({ error: 'Failed to update candidate follow-up' }, { status: 500 });
  }
}
