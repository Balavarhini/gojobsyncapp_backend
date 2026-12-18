export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import PipelineClient from "./PipelineClient";



export default async function PipelinePage() {
  // @ts-ignore
  const students = await prisma.campusStudent.findMany({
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

  return <PipelineClient students={students} drives={drives} />;
}

