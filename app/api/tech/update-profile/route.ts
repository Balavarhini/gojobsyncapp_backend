import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q');

    if (!query) {
      return NextResponse.json({ error: 'Search query is required' }, { status: 400 });
    }

    const candidates = await prisma.candidate.findMany({
      where: {
        OR: [
          { email: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } },
          { name: { contains: query, mode: 'insensitive' } }
        ]
      },
      take: 10
    });

    return NextResponse.json(candidates);
  } catch (error: any) {
    console.error('Error searching profiles:', error);
    return NextResponse.json({ error: 'Failed to search profiles' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    
    if (!body.id) {
      return NextResponse.json({ error: 'Candidate ID is required' }, { status: 400 });
    }

    const updatedCandidate = await prisma.candidate.update({
      where: { id: body.id },
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        location: body.location,
        skills: body.skills,
        experience: body.experience,
        education: body.education,
        currentRole: body.currentRole,
        expectedSalary: body.expectedSalary,
        currentCompany: body.currentCompany,
        resumeUrl: body.resumeUrl,
      }
    });

    return NextResponse.json(updatedCandidate);
  } catch (error: any) {
    console.error('Error updating profile:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
