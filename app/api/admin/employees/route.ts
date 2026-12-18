import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';
import { deleteUserWithRelations } from '@/lib/userDelete';
import { sendEmployeeWelcomeEmail } from '@/lib/employeeEmail';
import bcrypt from 'bcryptjs';

const ADMIN_ROLES = ['super_admin', 'super_admin_erp', 'admin', 'admin_erp', 'it_admin'];

// GET employees (accessible to all authenticated staff members to list operations/team members)
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request);
    if (!auth.success) return auth.response!;

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    
    let where: any = {};
    if (role) {
      const roleList = role.split(',').map(r => r.trim()).filter(Boolean);
      if (roleList.some(r => ['operation', 'support', 'application_support', 'hr_operation'].includes(r))) {
        for (const opRole of ['operation', 'support', 'application_support', 'hr_operation']) {
          if (!roleList.includes(opRole)) roleList.push(opRole);
        }
      }
      if (roleList.some(r => ['developer', 'tester', 'tech'].includes(r))) {
        for (const techRole of ['developer', 'tester', 'tech']) {
          if (!roleList.includes(techRole)) roleList.push(techRole);
        }
      }
      where.role = { in: roleList };
    } else {
      where.role = { in: [
        'admin', 'super_admin', 'recruiter', 'hr', 'hr_operation', 'operation',
        'interviewer', 'application_support', 'dms', 'coordinator', 'admin_erp',
        'super_admin_erp', 'developer', 'tester', 'placement_coordinator',
        'support', 'sales', 'tech', 'marketing', 'campus', 'founder', 'recruitment'
      ] };
    }

    const employees = await prisma.user.findMany({
      where,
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
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(employees);
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const data = await request.json();
    const existing = await prisma.user.findFirst({ where: { email: data.email.toLowerCase().trim() } });
    if (existing) return NextResponse.json({ message: 'Email already exists' }, { status: 400 });

    let hashedPassword = data.password;
    if (data.password) {
      hashedPassword = await bcrypt.hash(data.password.trim(), 12);
    }

    const user = await prisma.user.create({
      data: {
        ...data,
        password: hashedPassword || '',
        email: data.email.toLowerCase().trim(),
      },
    });
    if (data.password) {
      sendEmployeeWelcomeEmail({
        name: user.name,
        email: user.email,
        password: data.password.trim(),
        role: user.role,
        designation: user.designation,
        department: user.department,
        team: user.team,
        shiftStartTime: user.shiftStartTime || '09:30',
        shiftEndTime: user.shiftEndTime || '18:30',
        gracePeriodMinutes: user.gracePeriodMinutes ?? 15,
        autoLogoutEnabled: user.autoLogoutEnabled ?? false,
        autoLogoutMinutes: user.autoLogoutMinutes ?? 2,
      }).catch(err => console.error('Failed to dispatch employee welcome email from admin api:', err));
    }

    return NextResponse.json({ ...user, password: undefined }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const { id, ...data } = await request.json();

    if (data.password && !data.password.startsWith('$2a$') && !data.password.startsWith('$2b$')) {
      data.password = await bcrypt.hash(data.password.trim(), 12);
    }

    const user = await prisma.user.update({ where: { id }, data });
    return NextResponse.json({ ...user, password: undefined });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const { id } = await request.json();
    if (!id) return NextResponse.json({ message: 'User ID is required' }, { status: 400 });

    await deleteUserWithRelations(id);
    return NextResponse.json({ message: 'Employee permanently deleted' });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
