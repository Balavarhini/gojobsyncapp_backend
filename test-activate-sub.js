const { PrismaClient } = require('@prisma/client'); 
const prisma = new PrismaClient(); 

async function main() { 
  const candidateId = "cmu2ic00y0000kz04itmhck8f";
  
  const activeSubscription = await prisma.candidateSubscription.updateMany({
    where: { 
      candidateAccountId: candidateId, 
      status: 'pending' 
    },
    data: {
      status: 'active',
      razorpayPaymentId: 'pay_manual_script',
      razorpaySignature: 'manual_script_sig'
    }
  });

  console.log("Subscription activated:", activeSubscription);
} 

main().finally(() => prisma.$disconnect());
