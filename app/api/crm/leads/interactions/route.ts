import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'gojobsync_jwt_secret_2024_secure'
);

async function getUserFromToken(req: NextRequest) {
  try {
    const token = req.cookies.get('token')?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as { userId: string; role: string; email: string };
  } catch (error) {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromToken(req);
    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    let whereClause: any = {
      lead: {
        OR: [
          { coordinatorId: user.userId },
          { dmsId: user.userId }
        ]
      }
    };

    if (user.role === 'super_admin' || user.role === 'admin') {
      whereClause = {};
    }

    const interactions = await (prisma as any).leadInteraction.findMany({
      where: whereClause,
      include: {
        lead: {
          select: {
            companyName: true,
            status: true
          }
        },
        user: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        date: 'desc'
      },
      take: 200
    });

    return NextResponse.json(interactions);
  } catch (error) {
    console.error("Error fetching interactions:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
