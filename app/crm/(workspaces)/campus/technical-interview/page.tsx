export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import InterviewClient from "./InterviewClient";



export default async function TechnicalInterviewPage() {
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

  return <InterviewClient students={students} drives={drives} />;
}

