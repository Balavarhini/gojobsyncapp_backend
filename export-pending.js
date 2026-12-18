const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const prisma = new PrismaClient();

async function main() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const allToday = await prisma.candidateSubscription.findMany({
    where: { createdAt: { gte: today } },
    include: { candidateAccount: true }
  });

  const activeToday = allToday.filter(s => s.status === 'active');
  const activeUserIds = new Set(activeToday.map(s => s.candidateAccountId));

  const pendingToday = allToday.filter(s => s.status === 'pending');
  
  // Filter out pending users who also have an active sub
  const strictlyPending = pendingToday.filter(s => !activeUserIds.has(s.candidateAccountId));

  // Deduplicate by user ID to get unique users
  const uniquePendingUsers = [];
  const seen = new Set();
  for (let s of strictlyPending) {
    if (!seen.has(s.candidateAccountId)) {
      seen.add(s.candidateAccountId);
      uniquePendingUsers.push(s);
    }
  }

  // Generate CSV
  let csvContent = 'Name,Email,Phone,Plan Name,Amount,Created At,Status\n';
  for (let s of uniquePendingUsers) {
    const acc = s.candidateAccount;
    const name = acc?.name?.replace(/,/g, '') || 'Unknown';
    const email = acc?.email || 'N/A';
    const phone = acc?.phone || 'N/A';
    const plan = s.planName?.replace(/,/g, '') || 'N/A';
    const amount = s.amount || 0;
    const date = s.createdAt.toLocaleString();
    
    csvContent += `${name},${email},${phone},${plan},${amount},"${date}",${s.status}\n`;
  }

  const outPath = 'C:\\Users\\KAMESH M R\\.gemini\\antigravity-ide\\brain\\aea729c5-776e-4531-9703-3b37382cb027\\pending_candidates_today.csv';
  fs.writeFileSync(outPath, csvContent, 'utf8');
  console.log(`Saved ${uniquePendingUsers.length} records to ${outPath}`);
}

main().finally(() => prisma.$disconnect());
