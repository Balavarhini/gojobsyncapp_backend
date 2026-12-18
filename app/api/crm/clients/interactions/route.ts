import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { clientId, type, notes } = body;

    if (!clientId || !type || !notes) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const interaction = await prisma.clientInteraction.create({
      data: {
        clientId,
        userId: "current_user", // Ideally from session
        type,
        notes,
      },
    });

    // Update the client's lastContacted date
    await prisma.client.update({
      where: { id: clientId },
      data: { lastContacted: new Date() }
    });

    return NextResponse.json(interaction);
  } catch (error) {
    console.error("Error creating interaction:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
