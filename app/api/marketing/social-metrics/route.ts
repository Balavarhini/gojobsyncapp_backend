import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const metrics = await prisma.socialMetric.findMany();
    return NextResponse.json(metrics);
  } catch (error) {
    console.error('Error fetching social metrics:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { platform, ...data } = body;

    if (!platform) {
      return NextResponse.json({ error: 'Platform is required' }, { status: 400 });
    }

    // Convert string inputs to numbers for metrics
    const metrics: any = {};
    const numberFields = ['followers', 'likes', 'comments', 'shares', 'reach', 'impressions', 'profileVisits', 'linkClicks'];
    
    numberFields.forEach(field => {
      if (data[field] !== undefined) {
        metrics[field] = parseInt(data[field]) || 0;
      }
    });

    if (data.growthRate) {
      metrics.growthRate = data.growthRate;
    }

    const metric = await prisma.socialMetric.upsert({
      where: { platform },
      update: metrics,
      create: {
        platform,
        ...metrics
      }
    });

    return NextResponse.json(metric);
  } catch (error) {
    console.error('Error updating social metrics:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
