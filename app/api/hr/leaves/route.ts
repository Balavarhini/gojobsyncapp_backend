import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    const leaves = await prisma.leaveRequest.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    // Fetch user details for these leaves
    const userIds = [...new Set(leaves.map(r => r.userId))];
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true, role: true, designation: true, avatar: true }
    });

    const userMap = users.reduce((acc: any, u) => {
      acc[u.id] = { name: u.name, email: u.email, role: u.role, designation: u.designation, avatar: u.avatar };
      return acc;
    }, {});

    const enriched = leaves.map(r => ({
      ...r,
      user: userMap[r.userId] || { name: 'Unknown', email: 'unknown', role: 'employee', avatar: null }
    }));

    return NextResponse.json(enriched);
  } catch (error) {
    console.error('HR Leaves API error:', error);
    return NextResponse.json({ error: 'Failed to fetch leaves' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const data = await request.json();
    const { leaveId, status } = data; // status: 'approved' | 'rejected'

    if (!leaveId || !status) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const updated = await prisma.leaveRequest.update({
      where: { id: leaveId },
      data: { status }
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('HR Leave update error:', error);
    return NextResponse.json({ error: 'Failed to update leave' }, { status: 500 });
  }
}
