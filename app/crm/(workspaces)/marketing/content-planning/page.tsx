export const dynamic = 'force-dynamic';
import { PrismaClient } from "@prisma/client";
import PlanningClient from "./PlanningClient";

const prisma = new PrismaClient();

export default async function ContentPlanningPage() {
  const plans = await prisma.marketingPlan.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return <PlanningClient plans={plans} />;
}

