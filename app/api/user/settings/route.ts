import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getClientIp } from '@/lib/deviceDetector';

export async function PUT(request: NextRequest) {
  try {
    const data = await request.json();
    const { userId, name, email, phone, currentPassword, newPassword } = data;

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const updateData: any = {};

    // Validate Name
    if (name !== undefined) {
      const trimmedName = typeof name === 'string' ? name.trim() : '';
      if (!trimmedName) {
        return NextResponse.json({ error: 'Full name is required and cannot be empty.' }, { status: 400 });
      }
      updateData.name = trimmedName;
    }

    // Validate Phone Number: Must be non-empty and valid
    if (phone !== undefined) {
      const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
      if (!trimmedPhone) {
        return NextResponse.json({ error: 'Phone number is required and cannot be empty.' }, { status: 400 });
      }
      const digitsOnly = trimmedPhone.replace(/\D/g, '');
      if (digitsOnly.length < 10) {
        return NextResponse.json({ error: 'Please enter a valid 10-digit phone number.' }, { status: 400 });
      }
      updateData.phone = trimmedPhone;
    }

    // Password change
    if (newPassword && currentPassword) {
      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
      }
      if (newPassword.length < 6) {
        return NextResponse.json({ error: 'New password must be at least 6 characters long' }, { status: 400 });
      }
      updateData.password = await bcrypt.hash(newPassword, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    // Return user without password
    const { password, ...userWithoutPassword } = updatedUser;

    // Log activity with accurate client IP
    try {
      const detectedIp = getClientIp(request.headers);
      await prisma.auditLog.create({
        data: {
          userId: userId,
          userName: user.name || 'Unknown',
          action: 'UPDATE',
          module: 'Profile',
          details: 'User updated profile settings',
          ipAddress: detectedIp,
        },
      });
    } catch {
      // Non-critical audit log failure
    }

    return NextResponse.json({ success: true, user: userWithoutPassword });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
