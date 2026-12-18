import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const limitParam = searchParams.get('limit');
    const isAll = limitParam === 'all';
    const page = isAll ? 1 : Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = isAll ? 0 : Math.max(1, parseInt(limitParam || '50') || 50);
    const search = searchParams.get('search')?.trim() || '';
    const skip = isAll ? undefined : (page - 1) * limit;

    const whereClause: any = {
      status: 'active',
      expiresAt: {
        gt: new Date()
      }
    };

    if (search) {
      whereClause.employer = {
        OR: [
          { companyName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { contactPerson: { contains: search, mode: 'insensitive' } },
          { contactPhone: { contains: search } }
        ]
      };
    }

    // Fetch employer subscriptions that are active and not expired with full company & jobs details
    const [subscriptions, total] = await Promise.all([
      prisma.employerSubscription.findMany({
        where: whereClause,
        include: {
          employer: {
            include: {
              jobs: {
                orderBy: {
                  createdAt: 'desc'
                }
              },
              subscriptions: {
                orderBy: {
                  createdAt: 'desc'
                },
                take: 5
              }
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        ...(isAll ? {} : { skip, take: limit }),
      }),
      prisma.employerSubscription.count({
        where: whereClause
      })
    ]);

    return NextResponse.json({
      data: subscriptions,
      pagination: {
        page,
        limit: isAll ? total : limit,
        total,
        totalPages: isAll ? 1 : Math.ceil(total / limit)
      }
    });

  } catch (error: any) {
    console.error('Error fetching paid companies:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
