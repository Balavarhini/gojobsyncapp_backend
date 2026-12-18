export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import OnboardingClient from "./OnboardingClient";

export default async function OnboardingPage() {
  const employees = await prisma.user.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
    include: {
      // @ts-ignore
      onboardingTasks: {
        orderBy: { createdAt: 'asc' }
      }
    } as any
  });

  return <OnboardingClient employees={employees} />;
}

