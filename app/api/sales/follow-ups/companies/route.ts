import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('q') || '';
    
    const whereCondition: any = {
      status: { in: ['call_back', 'rnr', 'switch_off'] }
    };
    
    if (search) {
      whereCondition.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { contactPerson: { contains: search, mode: 'insensitive' } },
      ];
    }

    const leads = await prisma.companyLead.findMany({
      where: whereCondition,
      orderBy: { updatedAt: 'desc' },
      include: {
        dms: { select: { name: true } }
      }
    });

    return NextResponse.json({ data: leads });
  } catch (error) {
    console.error('Follow-ups Companies API GET Error:', error);
    return NextResponse.json({ error: 'Failed to fetch company follow-ups' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, status, remark } = await req.json();

    if (!id || (!status && !remark)) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const dataToUpdate: any = {};
    if (status) dataToUpdate.status = status;
    if (remark) dataToUpdate.remark = remark;

    const updatedLead = await prisma.companyLead.update({
      where: { id },
      data: dataToUpdate
    });

    return NextResponse.json({ data: updatedLead, message: 'Status updated successfully' });
  } catch (error) {
    console.error('Follow-ups Companies API PATCH Error:', error);
    return NextResponse.json({ error: 'Failed to update company lead' }, { status: 500 });
  }
}
