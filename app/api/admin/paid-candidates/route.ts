import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');
    const search = searchParams.get('search')?.trim() || '';
    
    const isExport = limitParam === 'all';
    
    const page = parseInt(pageParam || '1');
    const limit = isExport ? undefined : parseInt(limitParam || '50');
    const skip = isExport ? undefined : (page - 1) * limit!;

    const where: any = {
      status: 'active',
      expiresAt: {
        gt: new Date()
      }
    };

    if (search) {
      where.OR = [
        { planName: { contains: search, mode: 'insensitive' } },
        { razorpayPaymentId: { contains: search, mode: 'insensitive' } },
        {
          candidateAccount: {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              { location: { contains: search, mode: 'insensitive' } },
              { currentRole: { contains: search, mode: 'insensitive' } },
              { skills: { contains: search, mode: 'insensitive' } }
            ]
          }
        }
      ];
    }

    // Fetch candidate subscriptions that are active and not expired
    const [subscriptions, total] = await Promise.all([
      prisma.candidateSubscription.findMany({
        where,
        include: {
          candidateAccount: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              headline: true,
              summary: true,
              skills: true,
              experience: true,
              education: true,
              languages: true,
              location: true,
              resumeUrl: true,
              photoUrl: true,
              portfolioUrl: true,
              githubUrl: true,
              linkedinUrl: true,
              leetcodeUrl: true,
              hackerrankUrl: true,
              currentCompany: true,
              currentRole: true,
              expectedSalary: true,
              currentSalary: true,
              noticePeriod: true,
              gender: true,
              willingToRelocate: true,
              isVerified: true,
              hasResumePackage: true,
              hasPortfolioPackage: true,
              hasHrContactPackage: true,
              portfolioSlug: true,
              atsScore: true,
              createdAt: true,
              applications: {
                include: {
                  requirement: {
                    include: {
                      client: true
                    }
                  }
                },
                orderBy: {
                  appliedAt: 'desc'
                }
              },
              invoices: {
                orderBy: {
                  createdAt: 'desc'
                }
              }
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip,
        take: limit,
      }),
      prisma.candidateSubscription.count({
        where
      })
    ]);

    return NextResponse.json({
      data: subscriptions,
      pagination: {
        page,
        limit: isExport ? total : limit,
        total,
        totalPages: isExport ? 1 : Math.ceil(total / limit!)
      }
    });

  } catch (error: any) {
    console.error('Error fetching paid candidates:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
