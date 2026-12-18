const { PrismaClient } = require('@prisma/client'); 
const prisma = new PrismaClient(); 

async function main() { 
  const candidateId = "cmu2ic00y0000kz04itmhck8f";
  const subscription = await prisma.candidateSubscription.findFirst({
    where: { candidateAccountId: candidateId, status: 'pending' }
  });
  
  if (!subscription) return console.log("No pending sub");

  const candidate = await prisma.candidateAccount.findUnique({
    where: { id: candidateId }
  });

  const updateData = {};
  const featsStr = subscription.features || '[]';
  const isBundle = featsStr.includes('__FOCUS__:all');

  if (featsStr.includes('__FEAT__:resume') || featsStr.includes('__FOCUS__:resume') || isBundle) {
    updateData.hasResumePackage = true;
  }
  if (featsStr.includes('__FOCUS__:portfolio') || featsStr.includes('__FEAT__:portfolio') || isBundle) {
    updateData.hasPortfolioPackage = true;
    if (!candidate?.portfolioSlug) {
      const baseSlug = (candidate?.name || 'user').toLowerCase().replace(/[^a-z0-9]/g, '-');
      const randomStr = Math.random().toString(36).substring(2, 6);
      updateData.portfolioSlug = `${baseSlug}-${randomStr}`;
    }
  }
  if (featsStr.includes('__FEAT__:hrcontact') || featsStr.includes('__FOCUS__:hrcontact') || isBundle || subscription.planName.toLowerCase().includes('hr contact') || subscription.planName.toLowerCase().includes('premium')) {
    updateData.hasHrContactPackage = true;
  }
  
  console.log("updateData:", updateData);

  if (Object.keys(updateData).length > 0) {
    try {
      await prisma.candidateAccount.update({
        where: { id: candidateId },
        data: updateData
      });
      console.log("Candidate updated successfully.");
    } catch (e) {
      console.error("Error updating candidate:", e);
    }
  }
} 

main().finally(() => prisma.$disconnect());
