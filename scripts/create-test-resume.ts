// Script to generate a test resume PDF for ATS upload testing
// Run: npx tsx scripts/create-test-resume.ts
import { jsPDF } from 'jspdf';
import fs from 'fs';
import path from 'path';

const doc = new jsPDF({ unit: 'mm', format: 'a4' });
let y = 20;
const M = 18;

const line = (text: string, size = 10, bold = false) => {
  doc.setFontSize(size);
  doc.setFont('helvetica', bold ? 'bold' : 'normal');
  doc.text(text, M, y);
  y += size * 0.4 + 2;
};

const gap = (n = 4) => { y += n; };

// ── Header ──────────────────────────────────────────────────────────────────
line('Arjun Krishnamurthy', 18, true);
gap(2);
line('arjun.krishna@gmail.com   |   +91 9876543210   |   Chennai, Tamil Nadu', 9);
line('linkedin.com/in/arjunkrishna   |   github.com/arjunkrishna', 9);
gap(4);

// ── Summary ─────────────────────────────────────────────────────────────────
line('Professional Summary', 11, true);
line('─────────────────────────────────────────────────────────────────────────', 8);
line('Full-Stack Software Engineer with 4+ years of experience building scalable web', 9);
line('applications using React, Node.js, and AWS. Passionate about clean code,', 9);
line('performance optimisation, and delivering measurable business outcomes.', 9);
gap(4);

// ── Experience ───────────────────────────────────────────────────────────────
line('Work Experience', 11, true);
line('─────────────────────────────────────────────────────────────────────────', 8);
gap(2);
line('Zoho Corporation', 10, true);
line('Senior Software Engineer   |   Jan 2022 – Present', 9);
line('• Built and maintained 3 microservices handling 500K+ daily API requests using Node.js', 9);
line('• Reduced page load time by 40% via code splitting and lazy loading in React', 9);
line('• Led migration from REST to GraphQL, improving query efficiency by 35%', 9);
line('• Mentored 3 junior developers and conducted weekly code reviews', 9);
gap(3);
line('TCS (Tata Consultancy Services)', 10, true);
line('Software Engineer   |   Jun 2020 – Dec 2021', 9);
line('• Developed RESTful APIs for a banking client serving 200K+ users', 9);
line('• Implemented CI/CD pipeline using Jenkins and Docker reducing deployment time by 60%', 9);
line('• Collaborated with cross-functional teams using Agile/Scrum methodology', 9);
gap(4);

// ── Education ─────────────────────────────────────────────────────────────────
line('Education', 11, true);
line('─────────────────────────────────────────────────────────────────────────', 8);
gap(2);
line('B.Tech - Computer Science Engineering', 10, true);
line('Anna University, Chennai   |   2020   |   8.7 CGPA', 9);
gap(4);

// ── Certifications ────────────────────────────────────────────────────────────
line('Certifications', 11, true);
line('─────────────────────────────────────────────────────────────────────────', 8);
gap(2);
line('AWS Certified Solutions Architect – Associate — Amazon Web Services — 2023', 9);
line('Google Cloud Professional Data Engineer — Google — 2022', 9);
line('Meta Front-End Developer Professional Certificate — Meta — 2021', 9);
gap(4);

// ── Projects ─────────────────────────────────────────────────────────────────
line('Projects', 11, true);
line('─────────────────────────────────────────────────────────────────────────', 8);
gap(2);
line('JobSync AI Matcher', 10, true);
line('Tech: React, Node.js, PostgreSQL, Google Gemini API', 9);
line('github.com/arjunkrishna/jobsync-ai', 9);
line('AI-powered job matching platform that scores candidate profiles against job descriptions', 9);
line('achieving 87% match accuracy using NLP and vector embeddings.', 9);
gap(3);
line('E-commerce Microservices Platform', 10, true);
line('Tech: Next.js, Express.js, MongoDB, Redis, Docker, Kubernetes', 9);
line('Built a scalable e-commerce backend processing 10K+ orders/day with 99.9% uptime.', 9);
gap(4);

// ── Skills ────────────────────────────────────────────────────────────────────
line('Technical Skills', 11, true);
line('─────────────────────────────────────────────────────────────────────────', 8);
gap(2);
line('React, Next.js, TypeScript, JavaScript, Node.js, Express.js, Python, PostgreSQL', 9);
line('MongoDB, Redis, GraphQL, REST APIs, Docker, Kubernetes, AWS, GCP, Git, Agile', 9);
gap(4);

// ── Languages ─────────────────────────────────────────────────────────────────
line('Languages', 11, true);
line('─────────────────────────────────────────────────────────────────────────', 8);
gap(2);
line('English (Fluent)   |   Tamil (Native)   |   Hindi (Professional)', 9);

// ── Save ──────────────────────────────────────────────────────────────────────
const outputPath = path.join(process.cwd(), 'public', 'test-resume-arjun.pdf');
const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
fs.writeFileSync(outputPath, pdfBuffer);
console.log(`✅ Test resume saved to: ${outputPath}`);
console.log(`   File size: ${Math.round(pdfBuffer.length / 1024)} KB`);
