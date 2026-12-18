import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const ad = await (prisma as any).adBanner.findFirst({
      orderBy: { updatedAt: 'desc' }
    });
    
    if (ad) {
      return NextResponse.json(ad);
    }
    
    // Return a default if none exists yet
    return NextResponse.json({
      title: "Try Mock AI Interview for just ₹49",
      subText: "Get Noticed Instantly",
      badgeText: "LIMITED OFFER",
      isActive: true,
      heroTitle: "Mock AI",
      heroSubText: "₹49 Only",
      heroIsActive: true
    });
  } catch (error) {
    console.error('Error fetching ad banner:', error);
    return NextResponse.json({ error: 'Failed to fetch ad banner' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { title, subText, badgeText, isActive, heroTitle, heroSubText, heroIsActive } = body;

    let ad = await (prisma as any).adBanner.findFirst();

    if (ad) {
      ad = await (prisma as any).adBanner.update({
        where: { id: ad.id },
        data: { title, subText, badgeText, isActive, heroTitle, heroSubText, heroIsActive }
      });
    } else {
      ad = await (prisma as any).adBanner.create({
        data: { title, subText, badgeText, isActive, heroTitle, heroSubText, heroIsActive }
      });
    }

    return NextResponse.json({ success: true, ad });
  } catch (error) {
    console.error('Error updating ad banner:', error);
    return NextResponse.json({ error: 'Failed to update ad banner' }, { status: 500 });
  }
}
