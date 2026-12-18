export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import EmployerClient from "./EmployerClient";



export default async function EmployerVerificationPage() {
  // @ts-ignore
  const employers = await prisma.portalEmployer.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return <EmployerClient employers={employers} />;
}

