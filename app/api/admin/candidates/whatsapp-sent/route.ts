import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { id } = await req.json();

    if (!id) {
      return NextResponse.json({ error: 'Candidate ID is required' }, { status: 400 });
    }

    // Using raw SQL to bypass stale Prisma Client on Windows during dev
    await prisma.$executeRawUnsafe(
      `UPDATE "Candidate" SET "whatsappSent" = true, status = 'completed' WHERE id = $1`,
      id
    );

    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    console.error('Error marking WhatsApp as sent:', error);
    return NextResponse.json({ error: 'Failed to update candidate' }, { status: 500 });
  }
}
