import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { validateEmail } from '@/lib/emailValidator';

export async function POST(req: NextRequest) {
  try {
    const { name, email, phone, password, collegeName, designation } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      return NextResponse.json({ error: emailValidation.error }, { status: 400 });
    }

    const cleanEmail = emailValidation.cleanEmail;

    const existing = await (prisma as any).user.findUnique({
      where: { email: cleanEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    const user = await (prisma as any).user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        phone: phone ? phone.trim() : '',
        password,
        role: 'placement_coordinator',
        designation: designation || 'Placement Coordinator',
        department: collegeName || 'College Placement Cell',
        isActive: true,
      },
    });

    const { password: _, ...safeUser } = user;
    return NextResponse.json({ success: true, user: safeUser }, { status: 201 });
  } catch (error: any) {
    console.error('Coordinator registration error:', error);
    return NextResponse.json(
      { error: 'Registration failed: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
