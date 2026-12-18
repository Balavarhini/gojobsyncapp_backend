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

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromToken(req);
    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    if (!body.status) {
      return new NextResponse("Status is required", { status: 400 });
    }

    const lead = await prisma.companyLead.findUnique({
      where: { id }
    });

    if (!lead) {
      return new NextResponse("Lead not found", { status: 404 });
    }

    const updatedLead = await prisma.companyLead.update({
      where: { id },
      data: { status: body.status },
    });

    if (lead.status !== body.status) {
      await (prisma as any).leadInteraction.create({
        data: {
          leadId: id,
          userId: user.userId,
          type: 'note',
          notes: `Status changed from ${lead.status} to ${body.status}`,
        }
      });
    }

    return NextResponse.json(updatedLead);
  } catch (error) {
    console.error("Error updating lead status:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
