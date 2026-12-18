import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { deleteUserWithRelations } from '@/lib/userDelete';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        department: true,
        team: true,
        designation: true,
        isActive: true,
        autoLogoutEnabled: true,
        autoLogoutMinutes: true,
        shiftStartTime: true,
        shiftEndTime: true,
        gracePeriodMinutes: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    return NextResponse.json(user);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const data = await request.json();

    const updateData: Record<string, unknown> = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.email !== undefined) updateData.email = data.email.trim();
    if (data.password !== undefined && data.password.trim()) {
      if (data.currentPassword !== undefined) {
        const currentUser = await prisma.user.findUnique({ where: { id }, select: { password: true } });
        if (!currentUser || currentUser.password !== data.currentPassword) {
          return NextResponse.json({ error: 'Incorrect current password' }, { status: 401 });
        }
      }
      updateData.password = data.password.trim();
    }
    if (data.role !== undefined) updateData.role = data.role;
    if (data.phone !== undefined) updateData.phone = data.phone.trim();
    if (data.department !== undefined) updateData.department = data.department?.trim() || null;
    if (data.team !== undefined) updateData.team = data.team?.trim() || null;
    if (data.designation !== undefined) updateData.designation = data.designation?.trim() || null;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.autoLogoutEnabled !== undefined) updateData.autoLogoutEnabled = data.autoLogoutEnabled;
    if (data.autoLogoutMinutes !== undefined) updateData.autoLogoutMinutes = parseInt(data.autoLogoutMinutes, 10) || 2;
    if (data.shiftStartTime !== undefined) updateData.shiftStartTime = data.shiftStartTime?.trim() || '09:30';
    if (data.shiftEndTime !== undefined) updateData.shiftEndTime = data.shiftEndTime?.trim() || '18:30';
    if (data.gracePeriodMinutes !== undefined) updateData.gracePeriodMinutes = parseInt(data.gracePeriodMinutes, 10) || 15;

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        department: true,
        team: true,
        designation: true,
        isActive: true,
        autoLogoutEnabled: true,
        autoLogoutMinutes: true,
        shiftStartTime: true,
        shiftEndTime: true,
        gracePeriodMinutes: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(user);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    await deleteUserWithRelations(id);
    return NextResponse.json({ success: true, message: 'User permanently deleted' });
  } catch (error: any) {
    console.error('Delete user error:', error);
    return NextResponse.json({ error: 'Failed to delete user', details: error.message }, { status: 500 });
  }
}
