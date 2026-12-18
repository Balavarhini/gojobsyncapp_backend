export const dynamic = 'force-dynamic';
import { PrismaClient } from "@prisma/client";
import CreationClient from "./CreationClient";

const prisma = new PrismaClient();

export default async function ContentCreationPage() {
  // @ts-ignore
  const items = await prisma.marketingContentItem.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return <CreationClient items={items} />;
}

