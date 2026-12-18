import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedDemoUsers() {
  const users = [
    { role: 'founder', email: 'founder@crm.com', name: 'Demo Founder' },
    { role: 'hr', email: 'hr_new@crm.com', name: 'Demo HR' },
    { role: 'recruitment', email: 'recruitment@crm.com', name: 'Demo Recruitment' },
    { role: 'sales', email: 'sales@crm.com', name: 'Demo Sales' },
    { role: 'tech', email: 'tech@crm.com', name: 'Demo Tech' },
    { role: 'marketing', email: 'marketing@crm.com', name: 'Demo Marketing' },
    { role: 'campus', email: 'campus@crm.com', name: 'Demo Campus' },
    { role: 'support', email: 'support_agent@crm.com', name: 'Demo Support' },
  ];

  for (const u of users) {
    const existing = await prisma.user.findFirst({ where: { email: u.email } });
    if (!existing) {
      await prisma.user.create({
        data: {
          email: u.email,
          name: u.name,
          role: u.role,
          password: 'admin123',
          isActive: true,
          phone: '1234567890'
        }
      });
      console.log(`Created ${u.email}`);
    } else {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: u.role, password: 'admin123' }
      });
      console.log(`Updated ${u.email}`);
    }
  }
}

seedDemoUsers().catch(console.error).finally(() => prisma.$disconnect());
