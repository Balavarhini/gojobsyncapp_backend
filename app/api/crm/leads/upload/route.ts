import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jwtVerify } from "jose";
import * as xlsx from 'xlsx';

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

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromToken(req);
    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    const data = xlsx.utils.sheet_to_json(worksheet) as any[];

    if (!data || data.length === 0) {
      return NextResponse.json({ error: "The Excel file is empty" }, { status: 400 });
    }

    const leadsToCreate = data.map((row) => ({
      companyName: row.companyName || row['Company Name'] || row.Company || 'Unknown Company',
      contactPerson: row.contactPerson || row['Contact Person'] || null,
      email: row.email || row.Email || null,
      phone: row.phone || row.Phone || row['Phone Number'] || null,
      status: 'fresh',
      website: row.website || row.Website || null,
      address: row.address || row.Address || null,
      requirementDetails: row.requirementDetails || row['Requirement'] || row.Details || null,
      remark: row.remark || row.Remark || 'Imported via Excel',
      dmsId: user.userId,
      coordinatorId: user.userId,
    }));

    const result = await prisma.companyLead.createMany({
      data: leadsToCreate,
      skipDuplicates: true, 
    });

    return NextResponse.json({ 
      success: true, 
      message: `Successfully imported ${result.count} leads.` 
    });
  } catch (error) {
    console.error("Error importing leads:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
