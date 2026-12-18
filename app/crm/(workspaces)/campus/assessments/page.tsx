export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import AssessmentClient from "./AssessmentClient";



export default async function AssessmentsPage() {
  // @ts-ignore
  const assessments = await prisma.campusAssessment.findMany({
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

  return <AssessmentClient assessments={assessments} drives={drives} />;
}

