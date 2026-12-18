import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';

const ALLOWED_ROLES = ['super_admin', 'super_admin_erp'];

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ALLOWED_ROLES);
    if (!auth.success) return auth.response!;

    const settings = await (prisma as any).paymentSetting.findFirst();
    if (!settings) {
      return NextResponse.json({
        gatewayName: 'razorpay',
        apiKey: '',
        apiSecret: '',
        gstRate: 18,
        invoicePrefix: 'INV',
        isActive: true,
      });
    }

    // Mask secret so it is never exposed in plaintext over the wire
    const maskedSecret = settings.apiSecret ? '••••••••••••••••' : '';

    return NextResponse.json({
      ...settings,
      apiSecret: maskedSecret,
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ALLOWED_ROLES);
    if (!auth.success) return auth.response!;

    const data = await request.json();
    const existing = await (prisma as any).paymentSetting.findFirst();

    // If apiSecret is masked (user didn't change it), preserve existing secret
    if (data.apiSecret && data.apiSecret.includes('••••')) {
      if (existing) {
        data.apiSecret = existing.apiSecret;
      } else {
        data.apiSecret = '';
      }
    }

    let settings;
    if (existing) {
      settings = await (prisma as any).paymentSetting.update({ where: { id: existing.id }, data });
    } else {
      settings = await (prisma as any).paymentSetting.create({ data });
    }

    return NextResponse.json({
      ...settings,
      apiSecret: settings.apiSecret ? '••••••••••••••••' : '',
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
