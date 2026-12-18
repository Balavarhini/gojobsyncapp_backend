import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const campaignId = searchParams.get('campaignId');

    const where = campaignId ? { campaignId } : {};

    const tasks = await prisma.contentTask.findMany({
      where,
      include: {
        campaign: { select: { name: true, platform: true } },
        assignedTo: { select: { name: true, avatar: true } }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error('Error fetching content tasks:', error);
    return NextResponse.json({ error: 'Failed to fetch content tasks' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    if (!data.campaignId || !data.title) {
      return NextResponse.json({ error: 'Campaign and title are required' }, { status: 400 });
    }

    const task = await prisma.contentTask.create({
      data: {
        campaignId: data.campaignId,
        title: data.title,
        contentType: data.contentType || 'post',
        assignedToId: data.assignedToId || null,
        status: data.status || 'draft',
        publishDate: data.publishDate,
      }
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    console.error('Error creating content task:', error);
    return NextResponse.json({ error: 'Failed to create content task' }, { status: 500 });
  }
}
