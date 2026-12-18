const { PrismaClient } = require('@prisma/client'); 
const prisma = new PrismaClient(); 

async function main() { 
  const c = await prisma.candidateAccount.findUnique({ 
    where: { email: 'wviyan37@gmail.com' } 
  });
  
  const subs = await prisma.candidateSubscription.findMany({
    where: { candidateAccountId: c.id }
  });
  
  console.log(JSON.stringify({ ...c, subscriptions: subs }, null, 2)); 
} 

main().finally(() => prisma.$disconnect());
