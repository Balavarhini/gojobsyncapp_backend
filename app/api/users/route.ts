import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';
import { sendEmployeeWelcomeEmail } from '@/lib/employeeEmail';
import bcrypt from 'bcryptjs';

// GET /api/users
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request);
    if (!auth.success) return auth.response!;

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role') || '';

    const where: Record<string, unknown> = {};
    if (role && role !== 'all') where.role = role;

    const users = await prisma.user.findMany({
      where: where as any,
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
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

// POST /api/users
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, [
      'super_admin', 'admin', 'it_admin', 'super_admin_erp'
    ]);
    if (!auth.success) return auth.response!;

    const data = await request.json();

    const errors: string[] = [];
    if (!data.name?.trim()) errors.push('Name is required');
    if (!data.email?.trim()) errors.push('Email is required');
    if (!data.password?.trim()) errors.push('Password is required');
    if (!data.role?.trim()) errors.push('Role is required');

    if (errors.length > 0) {
      return NextResponse.json({ error: 'Validation failed', errors }, { status: 400 });
    }

    // Check email uniqueness
    const emailLower = data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: emailLower } });
    if (existing) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
    }

    // Hash password with bcrypt
    const hashedPassword = await bcrypt.hash(data.password.trim(), 12);

    const user = await (prisma as any).user.create({
      data: {
        name: data.name.trim(),
        email: emailLower,
        password: hashedPassword,
        role: data.role,
        phone: data.phone?.trim() || '',
        department: data.department?.trim() || null,
        team: data.team?.trim() || null,
        designation: data.designation?.trim() || null,
        isActive: data.isActive !== false,
        autoLogoutEnabled: data.autoLogoutEnabled !== false,
        autoLogoutMinutes: data.autoLogoutMinutes !== undefined ? parseInt(data.autoLogoutMinutes, 10) || 2 : 2,
        shiftStartTime: data.shiftStartTime?.trim() || '09:30',
        shiftEndTime: data.shiftEndTime?.trim() || '18:30',
        gracePeriodMinutes: data.gracePeriodMinutes !== undefined ? parseInt(data.gracePeriodMinutes, 10) || 15 : 15,
      },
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

    // Dispatch employee welcome email with login ID, password, designation & shift timings
    const plainPassword = data.password.trim();
    try {
      await sendEmployeeWelcomeEmail({
        name: user.name,
        email: user.email,
        password: plainPassword,
        role: user.role,
        designation: user.designation,
        department: user.department,
        team: user.team,
        shiftStartTime: user.shiftStartTime || '09:30',
        shiftEndTime: user.shiftEndTime || '18:30',
        gracePeriodMinutes: user.gracePeriodMinutes ?? 15,
        autoLogoutEnabled: user.autoLogoutEnabled ?? false,
        autoLogoutMinutes: user.autoLogoutMinutes ?? 2,
      });
    } catch (err) {
      console.error('Failed to dispatch employee welcome email:', err);
    }

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}
