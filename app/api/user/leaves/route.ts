import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const leaves = await prisma.leaveRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(leaves);
  } catch (error) {
    console.error('Error fetching leaves:', error);
    return NextResponse.json({ error: 'Failed to fetch leaves' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    if (!data.userId || !data.type || !data.startDate || !data.endDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const startStr = String(data.startDate).split('T')[0];
    const endStr = String(data.endDate).split('T')[0];

    // Get server date YYYY-MM-DD
    const today = new Date().toISOString().split('T')[0];

    if (startStr < today) {
      return NextResponse.json({ error: 'Start Date cannot be in the past' }, { status: 400 });
    }

    if (endStr < today) {
      return NextResponse.json({ error: 'End Date cannot be in the past' }, { status: 400 });
    }

    if (endStr < startStr) {
      return NextResponse.json({ error: 'End Date cannot be earlier than Start Date' }, { status: 400 });
    }

    const leave = await prisma.leaveRequest.create({
      data: {
        userId: data.userId,
        startDate: startStr,
        endDate: endStr,
        reason: data.reason || '',
        status: 'pending'
      }
    });

    return NextResponse.json(leave, { status: 201 });
  } catch (error) {
    console.error('Error creating leave:', error);
    return NextResponse.json({ error: 'Failed to create leave request' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Leave ID is required' }, { status: 400 });
    }

    await prisma.leaveRequest.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting leave:', error);
    return NextResponse.json({ error: 'Failed to delete leave' }, { status: 500 });
  }
}
