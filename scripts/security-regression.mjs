import 'dotenv/config';
import { SignJWT } from 'jose';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const BASE = process.env.SEC_TEST_BASE_URL || 'http://localhost:3001';

async function main() {
  const candSecret = new TextEncoder().encode(process.env.CANDIDATE_JWT_SECRET || process.env.JWT_SECRET || 'candidate_jwt_secret_gojobsync_2024');
  const empSecret = new TextEncoder().encode(process.env.EMPLOYER_JWT_SECRET || 'employer_jwt_secret_gojobsync_2024');

  const candA = await prisma.candidateAccount.findUnique({ where: { email: 'reviewer.candidate@gojobsync.com' }, select: { id: true, email: true } });
  const candB = await prisma.candidateAccount.findFirst({ where: { id: { not: candA?.id || '' }, emailVerified: true }, select: { id: true, email: true } });
  const emp = await prisma.employer.findUnique({ where: { email: 'reviewer.company@gojobsync.com' }, select: { id: true, email: true } });

  if (!candA || !candB || !emp) {
    console.error('Missing test accounts (reviewer.candidate, extra candidate, or reviewer.company).');
    process.exit(1);
  }

  const candAToken = await new SignJWT({ candidateId: candA.id, email: candA.email, role: 'candidate' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('15m').sign(candSecret);
  const candBToken = await new SignJWT({ candidateId: candB.id, email: candB.email, role: 'candidate' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('15m').sign(candSecret);
  const empToken = await new SignJWT({ employerId: emp.id, email: emp.email, role: 'company' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('15m').sign(empSecret);
  const expiredToken = await new SignJWT({ candidateId: candA.id, email: candA.email, role: 'candidate' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt(Math.floor(Date.now()/1000)-3600).setExpirationTime(Math.floor(Date.now()/1000)-1800).sign(candSecret);

  let passed = 0;
  let failed = 0;
  const assertStatus = async (name, expected, fn) => {
    const actual = await fn();
    const ok = Array.isArray(expected) ? expected.includes(actual) : actual === expected;
    if (ok) {
      passed++;
      console.log(`PASS: ${name} (${actual})`);
    } else {
      failed++;
      console.error(`FAIL: ${name} (expected ${expected}, got ${actual})`);
    }
  };

  await assertStatus('No token -> /api/mobile/me', 401, async () => (await fetch(`${BASE}/api/mobile/me`)).status);
  await assertStatus('Expired token -> /api/mobile/me', 401, async () => (await fetch(`${BASE}/api/mobile/me`, { headers: { Authorization: `Bearer ${expiredToken}` } })).status);
  await assertStatus('Fake token -> /api/mobile/me', 401, async () => (await fetch(`${BASE}/api/mobile/me`, { headers: { Authorization: 'Bearer fake.jwt.sig' } })).status);
  await assertStatus('Candidate -> POST /api/employer/jobs', 401, async () => (await fetch(`${BASE}/api/employer/jobs`, { method: 'POST', headers: { Authorization: `Bearer ${candAToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Test' }) })).status);
  await assertStatus('Company -> GET /api/mobile/me', 401, async () => (await fetch(`${BASE}/api/mobile/me`, { headers: { Authorization: `Bearer ${empToken}` } })).status);

  // IDOR checks
  await assertStatus('Candidate B -> Candidate A applications', 403, async () => (await fetch(`${BASE}/api/candidate-auth/applications?candidateAccountId=${candA.id}`, { headers: { Authorization: `Bearer ${candBToken}` } })).status);
  await assertStatus('No token -> candidate-auth/profile', 401, async () => (await fetch(`${BASE}/api/candidate-auth/profile?id=${candA.id}`)).status);
  await assertStatus('Candidate B -> Candidate A profile', 403, async () => (await fetch(`${BASE}/api/candidate-auth/profile?id=${candA.id}`, { headers: { Authorization: `Bearer ${candBToken}` } })).status);
  await assertStatus('No token -> candidate-auth/messages', 401, async () => (await fetch(`${BASE}/api/candidate-auth/messages?candidateAccountId=${candA.id}`)).status);
  await assertStatus('Candidate B -> Candidate A messages', 403, async () => (await fetch(`${BASE}/api/candidate-auth/messages?candidateAccountId=${candA.id}`, { headers: { Authorization: `Bearer ${candBToken}` } })).status);
  await assertStatus('Candidate B -> Candidate A resume URL', 403, async () => (await fetch(`${BASE}/api/mobile/resumes/${candA.id}/url`, { headers: { Authorization: `Bearer ${candBToken}` } })).status);

  // Mass assignment & input validation
  await assertStatus('Mass assignment strict reject on PUT /api/mobile/me', 400, async () => (await fetch(`${BASE}/api/mobile/me`, { method: 'PUT', headers: { Authorization: `Bearer ${candAToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'admin', emailVerified: true }) })).status);
  await assertStatus('Message >2000 chars rejected', 400, async () => (await fetch(`${BASE}/api/mobile/messages`, { method: 'POST', headers: { Authorization: `Bearer ${candAToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'a'.repeat(5001) }) })).status);
  await assertStatus('Message whitespace rejected', 400, async () => (await fetch(`${BASE}/api/mobile/messages`, { method: 'POST', headers: { Authorization: `Bearer ${candAToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: '   ' }) })).status);

  // File upload validation
  await assertStatus('Resume fake .pdf (MZ exe) rejected', 400, async () => {
    const fd = new FormData();
    fd.append('file', new Blob([Buffer.from('MZ\x90\x00')], { type: 'application/pdf' }), 'e.pdf');
    return (await fetch(`${BASE}/api/mobile/me/resume`, { method: 'POST', headers: { Authorization: `Bearer ${candAToken}` }, body: fd })).status;
  });
  await assertStatus('Photo .txt rejected', 400, async () => {
    const fd = new FormData();
    fd.append('file', new Blob([Buffer.from('abc')], { type: 'text/plain' }), 'a.txt');
    return (await fetch(`${BASE}/api/mobile/me/photo`, { method: 'POST', headers: { Authorization: `Bearer ${candAToken}` }, body: fd })).status;
  });

  // Rate limit on v1 login
  await assertStatus('v1/auth/login rate limit on 6th try', 429, async () => {
    const em = `reg_${Date.now()}@example.com`;
    let last = 0;
    for (let i = 0; i < 6; i++) {
      last = (await fetch(`${BASE}/api/mobile/v1/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em, password: 'WrongPassword1' }) })).status;
    }
    return last;
  });

  console.log(`\nSecurity Regression Summary: ${passed} passed, ${failed} failed`);
  await prisma.$disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main();

