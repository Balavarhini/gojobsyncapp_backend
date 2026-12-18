import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { candidateId, packageType } = await req.json();

    if (!candidateId) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    const candidate = await (prisma as any).candidateAccount.findUnique({
      where: { id: candidateId },
      select: { name: true, portfolioSlug: true }
    });

    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found.' }, { status: 404 });
    }

    const updateData: Record<string, any> = {};
    if (packageType === 'resume') updateData.hasResumePackage = true;
    if (packageType === 'portfolio') {
      updateData.hasPortfolioPackage = true;
      if (!candidate.portfolioSlug) {
        const baseSlug = (candidate.name || 'user').toLowerCase().replace(/[^a-z0-9]/g, '-');
        const randomStr = Math.random().toString(36).substring(2, 6);
        updateData.portfolioSlug = `${baseSlug}-${randomStr}`;
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'Invalid packageType.' }, { status: 400 });
    }

    // Create subscription to enforce limits
    const expiryDate = new Date();
    if (packageType === 'resume') {
      expiryDate.setDate(expiryDate.getDate() + 30); // 30 days
    } else {
      expiryDate.setFullYear(expiryDate.getFullYear() + 10); // Lifetime (10 years)
    }
    const expiryMs = expiryDate.getTime();

    const planName = packageType === 'resume' ? 'ATS Resume Check' : 'Dynamic Portfolio';
    const featuresArr = packageType === 'resume' 
      ? [`__FEAT__:resume:expiry=${expiryMs}:attempts=5:used=0`]
      : ['__FOCUS__:portfolio'];

    await (prisma as any).candidateSubscription.create({
      data: {
        candidateAccountId: candidateId,
        planName,
        amount: 49,
        totalAmount: 49,
        status: 'active',
        features: JSON.stringify(featuresArr),
        expiresAt: expiryDate
      }
    });

    await (prisma as any).candidateAccount.update({
      where: { id: candidateId },
      data: updateData,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[resume/unlock]', error);
    return NextResponse.json({ error: 'Unlock failed: ' + error.message }, { status: 500 });
  }
}
