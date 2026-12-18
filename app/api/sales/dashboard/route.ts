import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { subDays } from 'date-fns';

export async function GET() {
  try {
    const thirtyDaysAgo = subDays(new Date(), 30);

    const [
      totalLeads,
      newLeads30Days,
      interestedLeads,
      totalSalesReps
    ] = await prisma.$transaction([
      prisma.companyLead.count(),
      prisma.companyLead.count({
        where: { createdAt: { gte: thirtyDaysAgo } }
      }),
      prisma.companyLead.count({
        where: { status: 'interested' }
      }),
      prisma.user.count({
        where: {
          designation: { in: ['BD Head', 'BD Manager', 'Sales Executive'] },
          isActive: true
        }
      })
    ]);

    // Calculate a simple conversion rate
    const conversionRate = totalLeads > 0 ? ((interestedLeads / totalLeads) * 100).toFixed(1) : "0.0";

    return NextResponse.json({
      metrics: {
        totalLeads,
        newLeads30Days,
        interestedLeads,
        conversionRate,
        totalSalesReps
      }
    });
  } catch (error) {
    console.error('Sales Dashboard API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard metrics' }, { status: 500 });
  }
}
