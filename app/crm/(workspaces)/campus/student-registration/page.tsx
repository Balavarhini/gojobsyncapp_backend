export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import StudentClient from "./StudentClient";



export default async function StudentRegistrationPage() {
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
    orderBy: { date: 'asc' },
    include: {
      college: true
    }
  });

  return <StudentClient students={students} drives={drives} />;
}

