export const dynamic = 'force-dynamic';
import { PrismaClient } from "@prisma/client";
import PerformanceClient from "./PerformanceClient";

const prisma = new PrismaClient();

export default async function PerformanceTrackingPage() {
  // @ts-ignore - Prisma types may be cached by the IDE
  const content = await prisma.marketingPerformance.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return <PerformanceClient content={content} />;
}

