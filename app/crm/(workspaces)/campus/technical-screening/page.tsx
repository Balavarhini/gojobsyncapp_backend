export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import ScreeningClient from "./ScreeningClient";



export default async function TechnicalScreeningPage() {
  // @ts-ignore
  const students = await prisma.campusStudent.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      technicalRecord: true,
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

  return <ScreeningClient students={students} drives={drives} />;
}

