import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function sync() {
  console.log('Fetching all candidate accounts...');
  const accounts = await (prisma as any).candidateAccount.findMany();
  
  let synced = 0;
  for (const acc of accounts) {
    // Check if they already exist in the Candidate table by email
    const exists = await prisma.candidate.findFirst({ where: { email: acc.email } });
    if (!exists) {
      await prisma.candidate.create({
        data: {
          name: acc.name,
          email: acc.email,
          phone: acc.phone,
          skills: acc.skills || '[]',
          experience: acc.experience || '',
          education: acc.education || '',
          location: acc.location || 'Not specified',
          source: 'portal_registration',
          status: 'new'
        }
      });
      synced++;
    }
  }
  
  console.log(`Successfully synced ${synced} missing candidates to the CRM.`);
}

sync().catch(console.error).finally(() => prisma.$disconnect());
