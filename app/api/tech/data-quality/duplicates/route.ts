import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    // Get duplicate candidate emails
    const candidateEmails = await prisma.candidate.groupBy({
      by: ['email'],
      having: { email: { _count: { gt: 1 } } }
    });

    const duplicateCandidates: any[] = [];
    for (const group of candidateEmails) {
      const candidates = await prisma.candidate.findMany({
        where: { email: group.email }
      });
      duplicateCandidates.push({ type: 'email', value: group.email, records: candidates });
    }

    // Get duplicate candidate phones
    const candidatePhones = await prisma.candidate.groupBy({
      by: ['phone'],
      having: { phone: { _count: { gt: 1 } } }
    });

    for (const group of candidatePhones) {
      // Avoid adding same candidates if they share both email and phone
      if (duplicateCandidates.some(d => d.records.some((r: any) => r.phone === group.phone))) continue;

      const candidates = await prisma.candidate.findMany({
        where: { phone: group.phone }
      });
      duplicateCandidates.push({ type: 'phone', value: group.phone, records: candidates });
    }

    return NextResponse.json({
      candidates: duplicateCandidates
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch duplicates' }, { status: 500 });
  }
}
