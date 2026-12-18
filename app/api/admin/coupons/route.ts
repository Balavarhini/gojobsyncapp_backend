import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';

const ADMIN_ROLES = ['super_admin', 'super_admin_erp', 'admin', 'admin_erp'];

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const coupons = await (prisma as any).coupon.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(coupons);
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const data = await request.json();
    const coupon = await (prisma as any).coupon.create({ data });
    return NextResponse.json(coupon, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const { id, ...data } = await request.json();
    const coupon = await (prisma as any).coupon.update({ where: { id }, data });
    return NextResponse.json(coupon);
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const { id } = await request.json();
    await (prisma as any).coupon.delete({ where: { id } });
    return NextResponse.json({ message: 'Coupon deleted' });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
