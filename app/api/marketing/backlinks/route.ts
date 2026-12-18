import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const backlinks = await prisma.backlink.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(backlinks);
  } catch (error) {
    console.error('Error fetching backlinks:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { source, page, da, type } = body;

    if (!source || !page) {
      return NextResponse.json({ error: 'Source and Page are required' }, { status: 400 });
    }

    const backlink = await prisma.backlink.create({
      data: {
        source,
        page,
        da: parseInt(da) || 0,
        type: type || 'DoFollow',
      },
    });

    return NextResponse.json(backlink, { status: 201 });
  } catch (error) {
    console.error('Error creating backlink:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
