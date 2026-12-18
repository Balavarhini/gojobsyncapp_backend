import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { jsPDF } from 'jspdf';
import nodemailer from 'nodemailer';

// ─── Clean URL Helper ────────────────────────────────────────────────────────
function cleanDisplayUrl(raw: string, type: 'linkedin' | 'github' | 'url' = 'url'): string {
  if (!raw) return '';
  let s = raw.trim();
  // Strip tracking queries e.g. ?utm_source=... or &utm_content=...
  s = s.replace(/(\?|&)(utm_[^&]+|tracking[^&]+|tab=[^&]+)/gi, '');
  s = s.replace(/[?&]$/, '');
  // Remove protocol and trailing slashes
  s = s.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');

  if (type === 'linkedin') {
    if (!s.toLowerCase().includes('linkedin.com')) {
      s = `linkedin.com/in/${s.replace(/^\/+/, '')}`;
    }
  } else if (type === 'github') {
    if (!s.toLowerCase().includes('github.com')) {
      s = `github.com/${s.replace(/^\/+/, '')}`;
    }
  }
  return s;
}

// ─── Smart Bullet Point Parser ────────────────────────────────────────────────
function parseBulletPoints(rawText: string): string[] {
  if (!rawText) return [];
  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const bullets: string[] = [];
  let current = '';

  for (const line of lines) {
    const isBullet = /^([•\-\*\–\—]|(\d+\.))\s+/.test(line);
    const textOnly = line.replace(/^([•\-\*\–\—]|(\d+\.))\s+/, '').trim();

    if (isBullet) {
      if (current) bullets.push(current);
      current = textOnly;
    } else {
      if (current && !/[.;:!?]$/.test(current)) {
        current += ' ' + textOnly;
      } else {
        if (current) bullets.push(current);
        current = textOnly;
      }
    }
  }
  if (current) bullets.push(current);
  return bullets.filter(b => b.length > 0);
}

// ─── ATS-Optimised Executive Resume PDF Generator ─────────────────────────────
// Engineered for 90+ score on Taleo / Workday / Greenhouse / iCIMS ATS parsers.
function generateATSResumePDF(d: any): Buffer {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const W = 210, M = 16, LW = W - M * 2;
  let y = 18;

  const divider = () => {
    y += 2;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(M, y, W - M, y);
    y += 4;
  };

  const section = (title: string) => {
    checkPage(18);
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(2, 132, 199); // #0284C7 Modern Slate Blue
    doc.text(title.toUpperCase(), M, y);
    y += 1.6;
    doc.setDrawColor(2, 132, 199);
    doc.setLineWidth(0.4);
    doc.line(M, y, W - M, y);
    y += 4.5;
  };

  const checkPage = (needed = 16) => {
    if (y + needed > 280) {
      doc.addPage();
      y = 18;
    }
  };

  // ── 1. HEADER (NAME & HEADLINE) ───────────────────────────────────────────
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42); // #0F172A Slate 900
  doc.text((d.name || 'Full Name').trim(), W / 2, y, { align: 'center' });
  y += 6;

  const headline = d.headline || d.experience?.[0]?.role || '';
  if (headline) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(2, 132, 199); // #0284C7
    doc.text(headline.trim().toUpperCase(), W / 2, y, { align: 'center' });
    y += 5;
  }

  // ── 2. CONTACT INFORMATION BAR (WRAP-PROTECTED) ───────────────────────────
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);

  const primaryContacts = [d.email, d.phone, d.location].filter(Boolean);
  const linkContacts = [
    d.linkedin ? cleanDisplayUrl(d.linkedin, 'linkedin') : '',
    d.github ? cleanDisplayUrl(d.github, 'github') : ''
  ].filter(Boolean);

  const fullCombined = [...primaryContacts, ...linkContacts].join('   |   ');
  if (doc.getTextWidth(fullCombined) <= LW) {
    doc.text(fullCombined, W / 2, y, { align: 'center' });
    y += 4;
  } else {
    // Row 1: Primary (Email, Phone, Location)
    const r1 = primaryContacts.join('   |   ');
    if (r1) {
      doc.text(r1, W / 2, y, { align: 'center' });
      y += 4;
    }
    // Row 2: Professional Links (Cleaned URLs)
    const r2 = linkContacts.join('   |   ');
    if (r2) {
      doc.text(r2, W / 2, y, { align: 'center' });
      y += 4;
    }
  }
  divider();

  // ── 3. PROFESSIONAL SUMMARY ───────────────────────────────────────────────
  if (d.summary) {
    section('Professional Summary');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(51, 65, 85);
    const wrappedSummary = doc.splitTextToSize(d.summary.trim(), LW);
    wrappedSummary.forEach((lineText: string) => {
      checkPage(5);
      doc.text(lineText, M, y);
      y += 4.6;
    });
    y += 2;
  }

  // ── 4. WORK EXPERIENCE ────────────────────────────────────────────────────
  const validExp = d.experience?.filter((e: any) => e.company);
  if (validExp?.length) {
    section('Work Experience');
    validExp.forEach((exp: any) => {
      checkPage(20);
      // Company Name & Duration
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(exp.company.trim(), M, y);

      if (exp.duration) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(exp.duration.trim(), W - M, y, { align: 'right' });
      }
      y += 4.5;

      // Role
      if (exp.role) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(2, 132, 199);
        doc.text(exp.role.trim(), M, y);
        y += 4.5;
      }

      // Responsibilities as clean bullets
      if (exp.description) {
        const bullets = parseBulletPoints(exp.description);
        bullets.forEach(b => {
          checkPage(8);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(2, 132, 199);
          doc.text('•', M + 1, y);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.8);
          doc.setTextColor(51, 65, 85);
          const wrapped = doc.splitTextToSize(b, LW - 6);
          wrapped.forEach((lineText: string, idx: number) => {
            if (idx > 0) checkPage(5);
            doc.text(lineText, M + 6, y);
            y += 4.3;
          });
          y += 0.8;
        });
      }
      y += 2.5;
    });
  }

  // ── 5. EDUCATION ──────────────────────────────────────────────────────────
  const validEdu = d.education?.filter((e: any) => e.degree);
  if (validEdu?.length) {
    section('Education');
    validEdu.forEach((edu: any) => {
      checkPage(14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(edu.degree.trim(), M, y);

      if (edu.year) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(String(edu.year).trim(), W - M, y, { align: 'right' });
      }
      y += 4.5;

      const inst = edu.institution?.trim() || '';
      const rawGrade = (edu.grade || '').trim();
      const gradeStr = rawGrade
        ? (/cgpa|grade|percentage|%/i.test(rawGrade) ? rawGrade : `CGPA: ${rawGrade}`)
        : '';
      const eduLine = [inst, gradeStr].filter(Boolean).join('   ·   ');
      if (eduLine) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        doc.text(eduLine, M, y);
        y += 5.5;
      }
    });
  }

  // ── 6. PROJECTS ───────────────────────────────────────────────────────────
  const validProj = d.projects?.filter((p: any) => p.name);
  if (validProj?.length) {
    section('Projects');
    validProj.forEach((proj: any) => {
      checkPage(16);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(proj.name.trim(), M, y);

      if (proj.url) {
        const displayUrl = cleanDisplayUrl(proj.url, 'url');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(2, 132, 199);
        const shortUrl = displayUrl.length > 38 ? displayUrl.substring(0, 35) + '...' : displayUrl;
        doc.text(shortUrl, W - M, y, { align: 'right' });
      }
      y += 4.5;

      // Wrapped Tech Stack (never cuts off)
      if (proj.techStack) {
        checkPage(8);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(2, 132, 199);
        doc.text('Tech Stack: ', M, y);
        const labelW = doc.getTextWidth('Tech Stack: ');

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        const wrappedTech = doc.splitTextToSize(proj.techStack.trim(), LW - labelW);
        wrappedTech.forEach((tLine: string, tIdx: number) => {
          if (tIdx === 0) {
            doc.text(tLine, M + labelW, y);
          } else {
            y += 4;
            doc.text(tLine, M + labelW, y);
          }
        });
        y += 4.5;
      }

      // Project description with bullets
      if (proj.description) {
        const pBullets = parseBulletPoints(proj.description);
        if (pBullets.length > 1) {
          pBullets.forEach(b => {
            checkPage(8);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(2, 132, 199);
            doc.text('•', M + 1, y);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.8);
            doc.setTextColor(51, 65, 85);
            const wrapped = doc.splitTextToSize(b, LW - 6);
            wrapped.forEach((lineText: string, idx: number) => {
              if (idx > 0) checkPage(5);
              doc.text(lineText, M + 6, y);
              y += 4.3;
            });
            y += 0.8;
          });
        } else if (pBullets.length === 1) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.8);
          doc.setTextColor(51, 65, 85);
          const wrapped = doc.splitTextToSize(pBullets[0], LW);
          wrapped.forEach((lText: string) => {
            checkPage(5);
            doc.text(lText, M, y);
            y += 4.3;
          });
          y += 1;
        }
      }
      y += 2.5;
    });
  }

  // ── 7. TECHNICAL SKILLS ───────────────────────────────────────────────────
  if (d.skills?.length) {
    section('Technical Skills');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const skillsText = d.skills.join('   •   ');
    const wrappedSkills = doc.splitTextToSize(skillsText, LW);
    wrappedSkills.forEach((sLine: string) => {
      checkPage(5);
      doc.text(sLine, M, y);
      y += 4.6;
    });
    y += 2;
  }

  // ── 8. CERTIFICATIONS ─────────────────────────────────────────────────────
  const validCerts = d.certifications?.filter((c: any) => c.name);
  if (validCerts?.length) {
    section('Certifications');
    validCerts.forEach((cert: any) => {
      checkPage(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(2, 132, 199);
      doc.text('•', M + 1, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      const cName = cert.name.trim();
      const cIssuer = cert.issuer ? ` — ${cert.issuer.trim()}` : '';
      const cYear = cert.year ? ` (${cert.year.trim()})` : '';
      const certLine = `${cName}${cIssuer}${cYear}`;
      const wrapped = doc.splitTextToSize(certLine, LW - 6);
      wrapped.forEach((lineText: string, idx: number) => {
        if (idx > 0) y += 4.4;
        doc.text(lineText, M + 6, y);
      });
      y += 4.8;
    });
    y += 2;
  }

  // ── 9. LANGUAGES ──────────────────────────────────────────────────────────
  const validLangs = d.languages?.filter((l: any) => l.language);
  if (validLangs?.length) {
    section('Languages');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const langStr = validLangs.map((l: any) => `${l.language} (${l.proficiency || 'Fluent'})`).join('   |   ');
    const wrappedLangs = doc.splitTextToSize(langStr, LW);
    wrappedLangs.forEach((lLine: string) => {
      checkPage(5);
      doc.text(lLine, M, y);
      y += 4.6;
    });
    y += 2;
  }

  // ── 10. FOOTER ────────────────────────────────────────────────────────────
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Generated by GoJobSync ATS Resume Builder — gojobsync.com', W / 2, pageH - 8, { align: 'center' });

  return Buffer.from(doc.output('arraybuffer'));
}

// ─── Route Handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { candidateId, formData: d } = await req.json();

    if (!candidateId) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    // ── Profile auto-sync & auto portfolio generation ────────────────────────
    const updatedAccount = await (prisma as any).candidateAccount.update({
      where: { id: candidateId },
      data: {
        name:       d.name       || undefined,
        phone:      d.phone      || undefined,
        location:   d.location   || undefined,
        linkedinUrl: d.linkedin  || undefined,
        githubUrl:  d.github     || undefined,
        summary:    d.summary    || undefined,
        skills:     JSON.stringify(d.skills    || []),
        experience: JSON.stringify(d.experience|| []),
        education:  JSON.stringify(d.education || []),
        languages:  JSON.stringify((d.languages||[]).map((l: any) => `${l.language} (${l.proficiency})`)),
      },
      select: { email: true, name: true, portfolioSlug: true },
    });

    // Auto-generate portfolio website slug if not already created
    let portfolioSlug = updatedAccount.portfolioSlug;
    if (!portfolioSlug) {
      const baseSlug = (d.name || updatedAccount.name || 'candidate')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'candidate';
      const randomStr = Math.random().toString(36).substring(2, 6);
      portfolioSlug = `${baseSlug}-${randomStr}`;

      try {
        await (prisma as any).candidateAccount.update({
          where: { id: candidateId },
          data: { portfolioSlug }
        });
      } catch (slugErr) {
        console.error('[resume/generate] Failed to auto-generate portfolio slug:', slugErr);
      }
    }

    // ── Generate ATS PDF ─────────────────────────────────────────────────────
    const pdfBuffer = generateATSResumePDF(d);

    // ── Email PDF ────────────────────────────────────────────────────
    try {
      const transporter = nodemailer.createTransport({
        host:   process.env.SMTP_HOST  || 'smtp.gmail.com',
        port:   parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_PORT === '465',
        auth:   { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD || process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from:    `"GoJobSync" <${process.env.SES_FROM_EMAIL || 'hr@gojobsync.com'}>`,
        to:      updatedAccount.email,
        subject: '🎉 Your ATS-Optimised Resume is Ready!',
        html: `<div style="font-family:sans-serif;max-width:600px;background:#0B0B14;color:white;padding:32px;border-radius:16px;">
          <h1 style="color:white;font-size:1.4rem;margin-bottom:8px;">Hi ${updatedAccount.name}, your ATS resume is ready! 🚀</h1>
          <p style="color:rgba(255,255,255,0.6);line-height:1.6;">Your ATS-optimised resume has been generated and is attached. It is engineered to score <strong style="color:#00B4D8;">90+ on Taleo, Workday & Greenhouse</strong> ATS systems.</p>
          <p style="color:rgba(255,255,255,0.4);font-size:0.85rem;">— Team GoJobSync | <a href="https://gojobsync.com" style="color:#00B4D8;">gojobsync.com</a></p>
        </div>`,
        attachments: [{
          filename:    `ATS_Resume_${(updatedAccount.name||'').replace(/\s+/g,'_')}.pdf`,
          content:     pdfBuffer,
          contentType: 'application/pdf',
        }],
      });
    } catch (emailErr) {
      console.error('[resume/generate] email failed:', emailErr);
    }

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type':        'application/pdf',
        'Content-Disposition': `attachment; filename="ATS_Resume_GoJobSync.pdf"`,
        'Content-Length':      String(pdfBuffer.length),
      },
    });
  } catch (error: any) {
    console.error('[resume/generate]', error);
    return NextResponse.json({ error: 'Generation failed: ' + error.message }, { status: 500 });
  }
}
