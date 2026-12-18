const { PrismaClient } = require('@prisma/client'); 
const prisma = new PrismaClient(); 
async function run() { 
  await prisma.candidateSubscription.deleteMany({ 
    where: { candidateAccount: { email: 'mrkamesh24@gmail.com' } } 
  }); 
  console.log('Deleted subscriptions'); 
} 
run().finally(() => prisma.$disconnect());
