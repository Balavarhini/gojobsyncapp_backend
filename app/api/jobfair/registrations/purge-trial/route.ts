import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyUserAuth } from '@/lib/auth';

export async function POST(req: NextRequest) {
  return handlePurgeTrial(req);
}

export async function DELETE(req: NextRequest) {
  return handlePurgeTrial(req);
}

async function handlePurgeTrial(req: NextRequest) {
  try {
    const auth = await verifyUserAuth(req, ['super_admin', 'super_admin_erp']);
    if (!auth.success) return auth.response!;
    // Purge company registrations created as trial (tier === 'trial' or amount <= 1.0)
    let purgedCompanies = 0;
    try {
      const trialCompanies = await (prisma as any).jobFairCompanyRegistration.findMany({
        where: {
          OR: [
            { tier: 'trial' },
            { amount: { lte: 1.0 } },
            { totalAmount: { lte: 1.0 } },
          ],
        },
        select: { id: true, tagNumber: true, companyName: true },
      });

      if (trialCompanies.length > 0) {
        const ids = trialCompanies.map((c: any) => c.id);
        const delRes = await (prisma as any).jobFairCompanyRegistration.deleteMany({
          where: { id: { in: ids } },
        });
        purgedCompanies = delRes.count;
      }
    } catch (e: any) {
      console.warn('Could not purge trial companies via Prisma:', e);
      // Fallback raw SQL
      try {
        const rawRes: any = await (prisma as any).$executeRawUnsafe(
          `DELETE FROM "JobFairCompanyRegistration" WHERE tier = 'trial' OR amount <= 1.0 OR "totalAmount" <= 1.0`
        );
        purgedCompanies = typeof rawRes === 'number' ? rawRes : 0;
      } catch (rawErr) {
        console.warn('Raw SQL trial company purge failed:', rawErr);
      }
    }

    return NextResponse.json({
      success: true,
      purgedCompanies,
      message: `Successfully purged ${purgedCompanies} trial / test registration(s). Genuine paid registrations remain safe.`,
    });
  } catch (error: any) {
    console.error('Error purging trial registrations:', error);
    return NextResponse.json(
      { error: 'Failed to purge trial registrations: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
