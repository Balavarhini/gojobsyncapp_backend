import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { candidateAccountId } = await request.json();
    
    if (!candidateAccountId) {
      return NextResponse.json({ error: 'candidateAccountId is required' }, { status: 400 });
    }
    
    // Log the view in AuditLog
    await prisma.auditLog.create({
      data: {
        userId: 'admin-system', // Placeholder for admin user ID if not using sessions properly here
        userName: 'Admin User',
        action: 'VIEW_RESUME',
        module: 'CANDIDATE_RESUME',
        details: candidateAccountId,
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
