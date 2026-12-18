const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const accounts = await prisma.candidateAccount.findMany({ select: { email: true } });
  const emails = accounts.map(a => a.email);
  const candidates = await prisma.candidate.findMany({
    where: { email: { in: emails } },
    select: { source: true, status: true, email: true }
  });
  
  const sourceCount = {};
  for(const c of candidates) {
    sourceCount[c.source] = (sourceCount[c.source] || 0) + 1;
  }
  console.log("Found matching candidates:", candidates.length);
  console.log("Sources of matching candidates:", sourceCount);
}
main().catch(console.error).finally(() => prisma.$disconnect());
