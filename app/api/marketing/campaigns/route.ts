import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const campaigns = await prisma.marketingCampaign.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(campaigns);
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch campaigns' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.name || !body.platform) {
      return NextResponse.json({ error: 'Name and Platform are required' }, { status: 400 });
    }

    const campaign = await prisma.marketingCampaign.create({
      data: {
        name: body.name,
        platform: body.platform,
        budget: parseFloat(body.budget) || 0,
        startDate: body.startDate ? new Date(body.startDate) : undefined,
      }
    });

    return NextResponse.json(campaign);
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to create campaign' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: 'Campaign ID is required' }, { status: 400 });
    }

    const campaign = await prisma.marketingCampaign.update({
      where: { id: body.id },
      data: {
        name: body.name,
        platform: body.platform,
        status: body.status,
        budget: parseFloat(body.budget),
        spent: parseFloat(body.spent),
        leads: parseInt(body.leads),
        clicks: parseInt(body.clicks),
        impressions: parseInt(body.impressions),
      }
    });

    return NextResponse.json(campaign);
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to update campaign' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

    await prisma.marketingCampaign.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to delete campaign' }, { status: 500 });
  }
}
