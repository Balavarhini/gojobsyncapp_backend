import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const employers = await prisma.employer.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        companyName: true,
        contactPerson: true,
        contactPhone: true,
        email: true,
        industry: true,
        isVerified: true,
        createdAt: true,
        _count: {
          select: { jobs: true }
        }
      }
    });
    return NextResponse.json(employers);
  } catch (error) {
    console.error('Error fetching employers:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
