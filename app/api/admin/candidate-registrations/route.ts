import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 29);
    thirtyDaysAgo.setUTCHours(0, 0, 0, 0);

    const dailyCounts: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      const dateString = d.toISOString().split('T')[0];
      dailyCounts[dateString] = 0;
    }

    let chartRawData: { createdAt: Date | string }[] = [];
    try {
      chartRawData = await prisma.candidateAccount.findMany({
        where: {
          createdAt: {
            gte: thirtyDaysAgo
          }
        },
        select: {
          createdAt: true,
        }
      });
    } catch (e: any) {
      console.error('Error fetching candidate registration chart raw data:', e);
      try {
        chartRawData = await prisma.candidateAccount.findMany({
          select: { createdAt: true },
          orderBy: { createdAt: 'desc' }
        });
      } catch (e2) {
        console.error('Fallback chart fetch failed:', e2);
      }
    }

    chartRawData.forEach(c => {
      if (!c || !c.createdAt) return;
      try {
        const dt = new Date(c.createdAt);
        if (isNaN(dt.getTime())) return;
        const dateString = dt.toISOString().split('T')[0];
        if (dailyCounts[dateString] !== undefined) {
          dailyCounts[dateString]++;
        }
      } catch (err) {
        // ignore date formatting errors
      }
    });

    const chartData = Object.keys(dailyCounts).map(date => ({
      date,
      count: dailyCounts[date]
    })).sort((a, b) => a.date.localeCompare(b.date));

    let candidates: any[] = [];
    try {
      const [candidatesRaw, resumeIdsRaw] = await Promise.all([
        prisma.candidateAccount.findMany({
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            location: true,
            isVerified: true,
            createdAt: true,
            gender: true,
            headline: true,
            summary: true,
            skills: true,
            experience: true,
            education: true,
            preferredRoles: true,
            subscriptions: {
              where: { status: 'active' },
              select: { id: true, planName: true, amount: true, totalAmount: true, razorpayOrderId: true }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        }),
        prisma.candidateAccount.findMany({
          where: { resumeUrl: { not: null } },
          select: { id: true }
        })
      ]);

      function classifyCandidatePass(subs: any[] = [], source?: string | null) {
        let hasPaidCareer = false;
        let hasPaidJobFair = false;
        let hasFreeJobFair = false;
        let passName: string | null = null;

        for (const s of (subs || [])) {
          if (s.status !== 'active') continue;
          if (s.expiresAt && new Date(s.expiresAt) <= new Date()) continue;

          const amt = Number(s.amount) || Number(s.totalAmount) || 0;
          const planLower = String(s.planName || '').toLowerCase();
          const isFreeOrder = s.razorpayOrderId === 'free_registration';
          const isFreePlan = planLower.includes('free pass') || planLower.includes('free registration') || planLower.includes('(free');

          if (amt > 0 && !isFreeOrder && !isFreePlan) {
            if (planLower.includes('job fair') || planLower.includes('jobfair') || planLower.includes('mjf')) {
              hasPaidJobFair = true;
              if (!passName) passName = s.planName;
            } else {
              hasPaidCareer = true;
              if (!passName) passName = s.planName;
            }
          } else if (amt === 0 || isFreeOrder || isFreePlan) {
            if (planLower.includes('job fair') || planLower.includes('jobfair') || planLower.includes('mjf') || (s.features && String(s.features).includes('mega_job_fair_pass'))) {
              hasFreeJobFair = true;
              if (!passName) passName = s.planName;
            }
          }
        }

        const sLower = String(source || '').toLowerCase();
        if (!hasPaidJobFair && (sLower.includes('mega_job_fair') || sLower.includes('job_fair'))) {
          hasFreeJobFair = true;
          if (!passName) passName = 'MEGA JOB FAIR 2026 Official Entry Pass (Free Pass)';
        }

        const isPaid = hasPaidCareer || hasPaidJobFair;
        const isFreePass = hasFreeJobFair && !hasPaidJobFair;
        const passType = hasPaidJobFair ? 'mjf_paid' : (hasPaidCareer ? 'career_paid' : (hasFreeJobFair ? 'mjf_free' : null));

        return {
          hasPaidCareer,
          hasPaidJobFair,
          hasFreeJobFair,
          isPaid,
          isFreePass,
          passType,
          passName
        };
      }

      const resumeIdSet = new Set(resumeIdsRaw.map(r => r.id));
      candidates = candidatesRaw.map((c: any) => {
        const passInfo = classifyCandidatePass(c.subscriptions, c.source);

        return {
          ...c,
          hasResume: resumeIdSet.has(c.id),
          isPaid: passInfo.isPaid,
          hasPaidCareer: passInfo.hasPaidCareer,
          hasPaidJobFair: passInfo.hasPaidJobFair,
          hasFreeJobFair: passInfo.hasFreeJobFair,
          isFreePass: passInfo.isFreePass,
          passType: passInfo.passType,
          passName: passInfo.passName
        };
      });
    } catch (e: any) {
      console.error('Error fetching candidates list for registration chart:', e);
    }

    let totalPortalRegistrations = 0;
    let totalBulkUploaded = 0;

    try {
      totalPortalRegistrations = await prisma.candidateAccount.count();
      totalBulkUploaded = await prisma.candidate.count({
        where: { source: 'excel_upload' }
      });
    } catch (e: any) {
      console.error('Error fetching total counts:', e);
    }

    return NextResponse.json(
      { chartData, candidates, totalPortalRegistrations, totalBulkUploaded },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error: any) {
    console.error('Global candidate-registrations error:', error);
    const dailyCounts: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateString = d.toISOString().split('T')[0];
      dailyCounts[dateString] = 0;
    }
    const chartData = Object.keys(dailyCounts).map(date => ({ date, count: 0 }));
    return NextResponse.json(
      { chartData, candidates: [] },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120',
        },
      }
    );
  }
}
