export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import ProfilesClient from "./ProfilesClient";



export default async function StudentProfilesPage() {
  // @ts-ignore
  const students = await prisma.campusStudent.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      drive: {
        include: {
          college: true
        }
      }
    }
  });

  const drives = await prisma.campusDrive.findMany({
    orderBy: { date: 'desc' },
    include: {
      college: true
    }
  });

  return <ProfilesClient students={students} drives={drives} />;
}

