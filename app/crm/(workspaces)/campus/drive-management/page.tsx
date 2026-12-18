export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import DriveClient from "./DriveClient";



export default async function DriveManagementPage() {
  const drives = await prisma.campusDrive.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      college: true
    }
  });

  const colleges = await prisma.college.findMany({
    orderBy: { name: 'asc' },
    where: { status: 'active' }
  });

  return <DriveClient drives={drives} colleges={colleges} />;
}

