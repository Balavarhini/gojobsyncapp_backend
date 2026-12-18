export const dynamic = 'force-dynamic';
import { PrismaClient } from "@prisma/client";
import BlogsClient from "./BlogsClient";

const prisma = new PrismaClient();

export default async function BlogsPage() {
  // @ts-ignore
  const blogs = await prisma.marketingBlog.findMany({
    orderBy: { createdAt: 'desc' }
  });

  return <BlogsClient blogs={blogs} />;
}

