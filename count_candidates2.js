const { PrismaClient } = require('@prisma/client'); 
const prisma = new PrismaClient(); 

async function run() { 
  const totalCount = await prisma.candidate.count();
  const appliedSourceCount = await prisma.candidate.count({ where: { source: 'applied' } }); 
  const registeredSourceCount = await prisma.candidate.count({ where: { source: 'registered' } }); 
  const appliedForCount = await prisma.candidate.count({ where: { appliedFor: { not: null } } }); 
  const excelCount = await prisma.candidate.count({ where: { source: 'excel_upload' } }); 
  const otherSourceCount = await prisma.candidate.count({ where: { source: { notIn: ['applied', 'registered', 'excel_upload'] } } });
  
  const sources = await prisma.candidate.groupBy({
    by: ['source'],
    _count: true
  });
  
  console.log({ totalCount, appliedSourceCount, registeredSourceCount, appliedForCount, excelCount, otherSourceCount }); 
  console.log('Group by source:', sources);
} 
run().finally(() => prisma.$disconnect());
