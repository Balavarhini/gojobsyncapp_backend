const { PrismaClient } = require('@prisma/client'); 
const prisma = new PrismaClient(); 
async function run() { 
  try {
    console.log('CandidateRegistration:', await prisma.candidateRegistration.count().catch(()=>0)); 
  } catch (e) {}
  try {
    console.log('Applications:', await prisma.application.count().catch(()=>0)); 
  } catch(e) {}
} 
run().finally(() => prisma.$disconnect());
