import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // Validate basic required fields
    if (!body.name || !body.email || !body.phone) {
      return NextResponse.json({ error: 'Name, email, and phone are required' }, { status: 400 });
    }

    // Check if email already exists
    const existing = await prisma.candidate.findFirst({
      where: {
        OR: [
          { email: body.email },
          { phone: body.phone }
        ]
      }
    });

    if (existing) {
      return NextResponse.json({ error: 'A candidate with this email or phone already exists' }, { status: 400 });
    }

    const newCandidate = await prisma.candidate.create({
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        location: body.location || '',
        skills: body.skills || '[]',
        experience: body.experience || '0',
        education: body.education || '',
        currentRole: body.currentRole,
        expectedSalary: body.expectedSalary,
        currentCompany: body.currentCompany,
        resumeUrl: body.resumeUrl,
        source: 'manual_entry', // Mark it as manually entered by data operator
        status: 'new'
      }
    });

    return NextResponse.json(newCandidate);
  } catch (error: any) {
    console.error('Error creating profile:', error);
    return NextResponse.json({ error: 'Failed to create profile' }, { status: 500 });
  }
}
