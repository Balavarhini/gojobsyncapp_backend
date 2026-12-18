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
    const { healthStatus, lastContacted } = body;

    const client = await prisma.client.findUnique({
      where: { id }
    });

    if (!client) {
      return new NextResponse("Client not found", { status: 404 });
    }

    const dataToUpdate: any = {};
    if (healthStatus) dataToUpdate.healthStatus = healthStatus;
    if (lastContacted) dataToUpdate.lastContacted = new Date(lastContacted);

    const updatedClient = await prisma.client.update({
      where: { id },
      data: dataToUpdate,
    });

    // If health status changed, record it
    if (healthStatus && client.healthStatus !== healthStatus) {
      await (prisma as any).clientInteraction.create({
        data: {
          clientId: id,
          userId: user.userId,
          type: 'note',
          notes: `Health status changed from ${client.healthStatus} to ${healthStatus}`,
        }
      });
    }

    return NextResponse.json(updatedClient);
  } catch (error) {
    console.error("Error updating client health:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
