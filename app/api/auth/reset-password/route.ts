import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const { email, token, newPassword } = await req.json();

    if (!email || !token || !newPassword) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    // 1. Find the token
    const resetRecord = await prisma.passwordReset.findUnique({
      where: { token },
    });

    if (!resetRecord) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 400 });
    }

    if (resetRecord.email.toLowerCase() !== email.toLowerCase()) {
      return NextResponse.json({ error: 'Invalid token for this email' }, { status: 400 });
    }

    if (new Date() > resetRecord.expiresAt) {
      // Delete expired token
      await prisma.passwordReset.delete({ where: { id: resetRecord.id } });
      return NextResponse.json({ error: 'Token has expired' }, { status: 400 });
    }

    // 2. Hash the new password with bcrypt
    const hashedPassword = await bcrypt.hash(newPassword.trim(), 12);
    const cleanEmail = email.toLowerCase();

    // 3. Update the password based on role
    if (resetRecord.role === 'employer') {
      await prisma.employer.update({
        where: { email: cleanEmail },
        data: { password: hashedPassword },
      });
    } else if (resetRecord.role === 'candidate') {
      await (prisma as any).candidateAccount.update({
        where: { email: cleanEmail },
        data: { password: hashedPassword },
      });
    } else {
      // internal CRM users
      await prisma.user.update({
        where: { email: cleanEmail },
        data: { password: hashedPassword },
      });
    }

    // 4. Delete the token so it cannot be used again
    await prisma.passwordReset.delete({ where: { id: resetRecord.id } });

    return NextResponse.json({ success: true, message: 'Password has been reset successfully' }, { status: 200 });

  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Failed to reset password' }, { status: 500 });
  }
}
