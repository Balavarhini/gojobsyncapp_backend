export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import VenueClient from "./VenueClient";



export default async function VenueManagementPage() {
  // @ts-ignore
  const venues = await prisma.campusVenue.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      college: true
    }
  });

  const colleges = await prisma.college.findMany({
    orderBy: { name: 'asc' },
    where: { status: 'active' }
  });

  return <VenueClient venues={venues} colleges={colleges} />;
}

