export const dynamic = 'force-dynamic';
import { PrismaClient } from "@prisma/client";
import ArticlesClient from "./ArticlesClient";

const prisma = new PrismaClient();

export default async function ArticlesPage() {
  // @ts-ignore
  const articles = await prisma.marketingArticle.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return <ArticlesClient articles={articles} />;
}

