import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Candidate ID is required' }, { status: 400 });

    const candidate = await prisma.candidateAccount.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        location: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
        currentCompany: true,
        currentRole: true,
        expectedSalary: true,
        preferredRoles: true,
        skills: true,
        resumeUrl: true,
        photoUrl: true,
        experience: true,
        education: true,
      }
    });

    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    return NextResponse.json({ candidate });
  } catch (error: any) {
    console.error('Error fetching candidate details:', error);
    return NextResponse.json({ error: 'Failed to fetch candidate details' }, { status: 500 });
  }
}
