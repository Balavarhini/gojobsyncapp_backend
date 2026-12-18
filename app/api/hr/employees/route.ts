import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';

    const employees = await prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
          { role: { contains: search } }
        ]
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        department: true,
        designation: true,
        isActive: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(employees);
  } catch (error) {
    console.error('HR Employees API error:', error);
    return NextResponse.json({ error: 'Failed to fetch employees' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const data = await request.json();
    const { employeeId, action, role } = data;

    if (!employeeId) return NextResponse.json({ error: 'Employee ID required' }, { status: 400 });

    let updateData: any = {};
    if (action === 'deactivate') updateData.isActive = false;
    if (action === 'activate') updateData.isActive = true;
    if (action === 'update_role' && role) updateData.role = role;

    const updated = await prisma.user.update({
      where: { id: employeeId },
      data: updateData
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to update employee:', error);
    return NextResponse.json({ error: 'Failed to update employee' }, { status: 500 });
  }
}
