import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const drives = await prisma.campusDrive.findMany({
      include: {
        college: true
      },
      orderBy: {
        date: 'desc'
      }
    });

    return NextResponse.json(drives);
  } catch (error) {
    console.error('Error fetching drives:', error);
    return NextResponse.json({ error: 'Failed to fetch drives' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    if (!data.collegeId || !data.date) {
      return NextResponse.json({ error: 'College and date are required' }, { status: 400 });
    }

    const drive = await prisma.campusDrive.create({
      data: {
        collegeId: data.collegeId,
        date: data.date,
        status: data.status || 'scheduled',
        expectedStudents: parseInt(data.expectedStudents) || 0,
        actualStudents: data.actualStudents ? parseInt(data.actualStudents) : null,
        notes: data.notes,
        requirements: data.requirements || '[]',
      }
    });

    return NextResponse.json(drive, { status: 201 });
  } catch (error) {
    console.error('Error creating drive:', error);
    return NextResponse.json({ error: 'Failed to create drive' }, { status: 500 });
  }
}
