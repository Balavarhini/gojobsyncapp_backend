import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';

const ADMIN_ROLES = ['super_admin', 'super_admin_erp', 'admin', 'admin_erp'];

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const locations = await (prisma as any).location.findMany({ orderBy: { name: 'asc' } });
    return NextResponse.json(locations);
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const data = await request.json();
    const location = await (prisma as any).location.create({ data });
    return NextResponse.json(location, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request, ADMIN_ROLES);
    if (!auth.success) return auth.response!;

    const { id } = await request.json();
    await (prisma as any).location.delete({ where: { id } });
    return NextResponse.json({ message: 'Location deleted' });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
