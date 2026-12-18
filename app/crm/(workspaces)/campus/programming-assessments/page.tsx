export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import ProgrammingClient from "./ProgrammingClient";



export default async function ProgrammingAssessmentsPage() {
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

  return <ProgrammingClient students={students} drives={drives} />;
}

