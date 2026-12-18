export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import CollegeClient from "./CollegeClient";



export default async function CollegeDatabasePage() {
  const colleges = await prisma.college.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return <CollegeClient colleges={colleges} />;
}

