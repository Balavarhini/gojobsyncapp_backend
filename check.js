const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function run() {
  const subs = await prisma.candidateSubscription.findMany({ 
    where: { candidateAccount: { email: 'mrkamesh24@gmail.com' } }, 
    orderBy: { createdAt: 'desc' } 
  }); 
  console.log(subs[0]);
}
run().finally(() => prisma.$disconnect());
