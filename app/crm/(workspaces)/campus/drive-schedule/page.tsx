export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import ScheduleClient from "./ScheduleClient";



export default async function DriveSchedulePage() {
  // @ts-ignore
  const drives = await prisma.campusDrive.findMany({
    include: {
      college: true
    }
  });

  return <ScheduleClient drives={drives} />;
}

