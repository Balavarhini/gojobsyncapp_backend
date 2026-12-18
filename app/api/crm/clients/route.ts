import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const includeRequirements = searchParams.get("includeRequirements") === "true";

    const clients = await prisma.client.findMany({
      where: search ? {
        OR: [
          { companyName: { contains: search, mode: "insensitive" } },
          { industry: { contains: search, mode: "insensitive" } },
          { contactPerson: { contains: search, mode: "insensitive" } },
        ]
      } : undefined,
      orderBy: { createdAt: "desc" },
      include: includeRequirements
        ? { requirements: { select: { id: true, status: true } } }
        : undefined,
    });

    return NextResponse.json(clients);
  } catch (error) {
    console.error("Error fetching clients:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { companyName, contactPerson, email, phone, address, industry, website } = body;

    if (!companyName || !contactPerson || !email || !phone || !address || !industry) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const client = await prisma.client.create({
      data: {
        companyName,
        contactPerson,
        email,
        phone,
        address,
        industry,
        website: website || null,
        status: "active",
        source: "crm",
      }
    });

    return NextResponse.json(client);
  } catch (error) {
    console.error("Error creating client:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
