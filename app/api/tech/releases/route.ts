import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    const where: any = {};
    if (projectId) where.projectId = projectId;

    const releases = await prisma.release.findMany({
      where,
      include: {
        project: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(releases);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch releases' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    if (!data.version) {
      return NextResponse.json({ error: 'Version is required' }, { status: 400 });
    }

    const release = await prisma.release.create({
      data: {
        version: data.version,
        notes: data.notes || '',
        status: data.status || 'planned',
        projectId: data.projectId || null,
        releaseDate: data.releaseDate ? new Date(data.releaseDate) : null,
      }
    });

    return NextResponse.json(release, { status: 201 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to create release', details: error.message }, { status: 500 });
  }
}
