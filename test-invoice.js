const { PrismaClient } = require('@prisma/client'); 
const prisma = new PrismaClient(); 

async function main() { 
  const candidateId = "cmu2ic00y0000kz04itmhck8f";
  
  const subscription = await prisma.candidateSubscription.findFirst({
    where: { candidateAccountId: candidateId, planName: 'Career Pro Bundle' }
  });

  const candidate = await prisma.candidateAccount.findUnique({
    where: { id: candidateId }
  });

  if (!subscription || !candidate) return console.log("Not found");

  const existingInvoice = await prisma.candidateInvoice.findFirst({
    where: { candidateAccountId: candidateId, planName: 'Career Pro Bundle' }
  });

  if (existingInvoice) {
    return console.log("Invoice already exists", existingInvoice);
  }

  const inv = await prisma.candidateInvoice.create({
    data: {
      invoiceNumber: `CINV-${Date.now()}`,
      candidateAccountId: candidateId,
      candidateName: candidate.name || "Candidate",
      email: candidate.email || "",
      planName: subscription.planName,
      amount: subscription.amount,
      gstAmount: subscription.gstAmount,
      totalAmount: subscription.totalAmount,
      status: 'paid',
      paidAt: new Date()
    }
  });

  console.log("Invoice generated successfully:", inv);
} 

main().finally(() => prisma.$disconnect());
