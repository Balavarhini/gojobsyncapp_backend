import fs from 'fs';
import path from 'path';
import jsPDF from 'jspdf';

export interface CandidateInvoicePdfInput {
  invoiceNumber: string;
  invoiceDate: Date | string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string | null;
  candidateLocation?: string | null;
  packageName: string;
  packageDescription?: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  amount: number;
  gstRate?: number;
  gstAmount: number;
  totalAmount: number;
  status?: string;
}

const PACKAGE_DESCRIPTIONS: Record<string, string> = {
  'ats resume score': 'AI-powered ATS Resume Score (0-100), keyword gap analysis & ATS-optimized PDF.',
  'portfolio generator': 'Personal career portfolio builder, SEO optimization & live public portfolio URL.',
  'career pro bundle': 'Complete bundle: AI Mock Interview, Portfolio Generator & ATS Resume Score.',
  'enrollment package': 'GoJobSync Premium Profile & access to 5 verified HR/Recruiter contacts.',
};

function getPackageDescription(planName: string, fallback?: string): string {
  if (fallback) return fallback;
  const key = planName.toLowerCase().trim();
  for (const [k, desc] of Object.entries(PACKAGE_DESCRIPTIONS)) {
    if (key.includes(k)) return desc;
  }
  return 'GoJobSync Career Service Package';
}

function getLogoDataUri(): string | null {
  try {
    const logoPath = path.join(process.cwd(), 'public', 'gojobsync-logo.png');
    if (fs.existsSync(logoPath)) {
      const buf = fs.readFileSync(logoPath);
      return `data:image/png;base64,${buf.toString('base64')}`;
    }
  } catch {
    // ignore missing logo
  }
  return null;
}

export function generateCandidateInvoicePdfBuffer(input: CandidateInvoicePdfInput): Buffer {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 595.28
  const pageH = doc.internal.pageSize.getHeight(); // 841.89
  const margin = 44;

  // Brand colors (Deep Royal Navy #071F45, Ocean Teal #057B95, Ice Cyan #E0F4F8)
  const NAVY: [number, number, number] = [7, 31, 69];
  const TEAL: [number, number, number] = [5, 123, 149];
  const ICE: [number, number, number] = [224, 244, 248];
  const SLATE: [number, number, number] = [71, 85, 105];
  const MUTED: [number, number, number] = [100, 116, 139];
  const BORDER: [number, number, number] = [226, 232, 240];

  // Top Navy Header Band
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 106, 'F');
  doc.setFillColor(...TEAL);
  doc.rect(0, 106, pageW, 4, 'F');

  // Logo (white rounded badge so transparent/dark edges stay crisp)
  const logoUri = getLogoDataUri();
  if (logoUri) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, 24, 52, 52, 8, 8, 'F');
    doc.addImage(logoUri, 'PNG', margin + 6, 30, 40, 40, undefined, 'FAST');
  }

  const brandX = logoUri ? margin + 66 : margin;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('GoJobSync', brandX, 46);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(224, 244, 248);
  doc.text(process.env.COMPANY_WEBSITE || 'www.gojobsync.com', brandX, 62);
  doc.text(
    process.env.COMPANY_EMAIL || process.env.SES_FROM_EMAIL || 'hr@gojobsync.com',
    brandX,
    76
  );

  // Right side: TAX INVOICE + PAID badge
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('PURCHASE INVOICE', pageW - margin, 44, { align: 'right' });

  const statusText = (input.status || 'PAID').toUpperCase() === 'PAID' ? 'PAID' : String(input.status).toUpperCase();
  doc.setFillColor(...TEAL);
  doc.roundedRect(pageW - margin - 64, 56, 64, 22, 11, 11, 'F');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(statusText, pageW - margin - 32, 70, { align: 'center' });

  let y = 136;

  // Company Details & Customer Details two-column block
  const colW = (pageW - margin * 2 - 20) / 2;

  // Left box: From (Company Details)
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(margin, y, colW, 110, 8, 8, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...TEAL);
  doc.text('BILLED BY', margin + 14, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text(process.env.COMPANY_NAME || 'GoJobSync', margin + 14, y + 37);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...SLATE);
  let cy = y + 52;
  const companyAddress = process.env.COMPANY_ADDRESS?.trim();
  if (companyAddress) {
    const addrLines = doc.splitTextToSize(companyAddress, colW - 28);
    doc.text(addrLines, margin + 14, cy);
    cy += addrLines.length * 12;
  } else {
    doc.text('GoJobSync Career Platform (India)', margin + 14, cy);
    cy += 12;
  }
  const companyPhone = process.env.COMPANY_PHONE?.trim();
  if (companyPhone) {
    doc.text(`Phone: ${companyPhone}`, margin + 14, cy);
    cy += 12;
  }
  const gstin = process.env.COMPANY_GSTIN?.trim();
  if (gstin) {
    doc.setFont('helvetica', 'bold');
    doc.text(`GSTIN: ${gstin}`, margin + 14, cy);
  }

  // Right box: Billed To (Customer Details)
  const rightX = margin + colW + 20;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(rightX, y, colW, 110, 8, 8, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...TEAL);
  doc.text('BILLED TO', rightX + 14, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text(input.candidateName || 'Candidate', rightX + 14, y + 37);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...SLATE);
  let custY = y + 52;
  doc.text(input.candidateEmail || '', rightX + 14, custY);
  custY += 13;
  if (input.candidatePhone) {
    doc.text(`Phone: ${input.candidatePhone}`, rightX + 14, custY);
    custY += 13;
  }
  if (input.candidateLocation) {
    const locLines = doc.splitTextToSize(input.candidateLocation, colW - 28);
    doc.text(locLines, rightX + 14, custY);
  }

  y += 130;

  // Invoice & Transaction Metadata strip
  const formattedDate = new Date(input.invoiceDate).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  doc.setFillColor(...ICE);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(margin, y, pageW - margin * 2, 62, 8, 8, 'FD');

  const metaCols = [
    { label: 'INVOICE NUMBER', value: input.invoiceNumber },
    { label: 'INVOICE DATE', value: formattedDate },
    { label: 'ORDER ID', value: input.razorpayOrderId || '—' },
    { label: 'PAYMENT ID', value: input.razorpayPaymentId || '—' },
  ];
  const metaW = (pageW - margin * 2 - 24) / 4;
  metaCols.forEach((m, idx) => {
    const mx = margin + 12 + idx * metaW;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(0, 109, 125);
    doc.text(m.label, mx, y + 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...NAVY);
    const valLines = doc.splitTextToSize(String(m.value), metaW - 8);
    doc.text(valLines, mx, y + 38);
  });

  y += 84;

  // Line Items Table Header
  doc.setFillColor(...NAVY);
  doc.roundedRect(margin, y, pageW - margin * 2, 30, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('PACKAGE / SERVICE', margin + 14, y + 19);
  doc.text('QTY', pageW - margin - 170, y + 19, { align: 'right' });
  doc.text('AMOUNT', pageW - margin - 14, y + 19, { align: 'right' });

  y += 30;

  // Line Item Row
  const desc = getPackageDescription(input.packageName, input.packageDescription);
  const descLines = doc.splitTextToSize(desc, pageW - margin * 2 - 210);
  const rowH = Math.max(58, 34 + descLines.length * 12);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...BORDER);
  doc.rect(margin, y, pageW - margin * 2, rowH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text(input.packageName, margin + 14, y + 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(descLines, margin + 14, y + 35);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...SLATE);
  doc.text('1', pageW - margin - 170, y + 24, { align: 'right' });
  doc.setTextColor(...NAVY);
  doc.text(`INR ${Number(input.amount).toFixed(2)}`, pageW - margin - 14, y + 24, { align: 'right' });

  y += rowH + 18;

  // Totals Box (right-aligned)
  const totW = 240;
  const totX = pageW - margin - totW;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(totX, y, totW, 98, 8, 8, 'FD');

  const gstRate = input.gstRate ?? (input.amount > 0 ? Math.round((input.gstAmount / input.amount) * 100) : 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE);
  doc.text('Subtotal', totX + 14, y + 24);
  doc.setTextColor(...NAVY);
  doc.text(`INR ${Number(input.amount).toFixed(2)}`, pageW - margin - 14, y + 24, { align: 'right' });

  doc.setTextColor(...SLATE);
  doc.text(`GST (${gstRate}%)`, totX + 14, y + 44);
  doc.setTextColor(...NAVY);
  doc.text(`INR ${Number(input.gstAmount).toFixed(2)}`, pageW - margin - 14, y + 44, { align: 'right' });

  doc.setDrawColor(...BORDER);
  doc.line(totX + 14, y + 56, pageW - margin - 14, y + 56);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('Total Paid', totX + 14, y + 78);
  doc.setTextColor(...TEAL);
  doc.text(`INR ${Number(input.totalAmount).toFixed(2)}`, pageW - margin - 14, y + 78, { align: 'right' });

  // Footer
  doc.setDrawColor(...BORDER);
  doc.line(margin, pageH - 70, pageW - margin, pageH - 70);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text(
    'Thank you for choosing GoJobSync. We appreciate your trust in us.',
    pageW / 2,
    pageH - 48,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(
    'This is a computer-generated invoice and does not require a physical signature.',
    pageW / 2,
    pageH - 32,
    { align: 'center' }
  );

  const arrayBuffer = doc.output('arraybuffer');
  return Buffer.from(arrayBuffer);
}

