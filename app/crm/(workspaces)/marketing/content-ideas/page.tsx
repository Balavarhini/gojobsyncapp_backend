export const dynamic = 'force-dynamic';
import { PrismaClient } from "@prisma/client";
import IdeasClient from "./IdeasClient";

const prisma = new PrismaClient();

export default async function ContentIdeasPage() {
  const ideas = await prisma.marketingIdea.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return <IdeasClient ideas={ideas} />;
}

