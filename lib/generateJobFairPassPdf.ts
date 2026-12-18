import jsPDF from 'jspdf';

interface PassPdfOptions {
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string;
  tagNumber: string;
  collegeName: string;
  degree?: string;
  department?: string;
  cgpa?: string;
  passingYear?: string;
  eventTitle: string;
  eventDate: string;
  eventTime?: string;
  venue: string;
  city?: string;
  invoiceNumber?: string;
  amount?: number | string;
  isFreeRegistration?: boolean;
  paymentStatus?: string;
  registeredAt?: string | Date;
  helpline?: string;
  isExpired?: boolean;
}

export function generateJobFairPassPdf(data: PassPdfOptions): void {
  const isFree = Boolean(
    data.isFreeRegistration ||
    (data.paymentStatus && data.paymentStatus.toLowerCase() === 'free') ||
    (data.amount !== undefined && (Number(data.amount) === 0 || String(data.amount).trim() === '0' || String(data.amount).trim() === '0.00')) ||
    (typeof data.invoiceNumber === 'string' && data.invoiceNumber.toUpperCase().includes('FREE'))
  );
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 12;
  const contentWidth = pageWidth - margin * 2; // 186mm

  // Outer Decorative Frame (Brand Blue)
  doc.setDrawColor(0, 119, 182); // #0077B6
  doc.setLineWidth(1.2);
  doc.roundedRect(margin, margin, contentWidth, pageHeight - margin * 2, 4, 4);

  // Inner subtle border
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin + 2, margin + 2, contentWidth - 4, pageHeight - margin * 2 - 4, 3, 3);

  // Top Header Banner
  doc.setFillColor(3, 4, 94); // Navy #03045E
  doc.rect(margin + 2, margin + 2, contentWidth - 4, 28, 'F');

  // GoJobSync Logo Text
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  doc.setTextColor(255, 255, 255);
  doc.text('GoJobSync', margin + 8, margin + 12);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(144, 224, 239); // Sky blue
  doc.text('OFFICIAL CANDIDATE ENTRY PASS & HALL TICKET', margin + 8, margin + 18);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text('India & UAE Job Fair Network  •  www.gojobsync.com', margin + 8, margin + 23.5);

  // Status Badge on Header Right
  const badgeWidth = 46;
  const badgeHeight = 11;
  const badgeX = pageWidth - margin - 2 - badgeWidth - 4;
  const badgeY = margin + 10;

  if (data.isExpired) {
    doc.setFillColor(225, 29, 72); // Rose
    doc.roundedRect(badgeX, badgeY, badgeWidth, badgeHeight, 2, 2, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('PASS EXPIRED', badgeX + badgeWidth / 2, badgeY + 7.5, { align: 'center' });
  } else {
    doc.setFillColor(16, 185, 129); // Emerald
    doc.roundedRect(badgeX, badgeY, badgeWidth, badgeHeight, 2, 2, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('ENTRY CONFIRMED', badgeX + badgeWidth / 2, badgeY + 7.5, { align: 'center' });
  }

  let y = margin + 34; // 12 + 34 = 46mm

  // Event Headline Box
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin + 5, y, contentWidth - 10, 14, 2, 2, 'FD');

  doc.setFontSize(11.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(3, 4, 94);
  doc.text(data.eventTitle || 'MEGA JOB FAIR 2026', margin + 10, y + 6);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('500+ Top Tech & Non-Tech Hiring Companies  •  Direct Walk-in Recruitment Drive', margin + 10, y + 10.5);

  y += 18; // y = 64mm

  // Tag Number Showcase Box (Center Stage)
  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(0, 119, 182);
  doc.setLineWidth(0.8);
  doc.roundedRect(margin + 5, y, contentWidth - 10, 28, 2.5, 2.5, 'FD');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 119, 182);
  doc.text('OFFICIAL CANDIDATE EVENT TAG NUMBER (GATE PASS CODE)', pageWidth / 2, y + 6, { align: 'center' });

  // Big Tag ID
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(3, 4, 94);
  doc.text(data.tagNumber || 'PASS-NOT-ISSUED', pageWidth / 2, y + 15, { align: 'center' });

  // Barcode imitation lines
  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.8);
  const barcodeX = pageWidth / 2 - 34;
  const barcodeWidths = [1, 2, 0.8, 2.2, 1, 1.5, 0.8, 2, 1, 1.5, 2, 0.8, 1.5, 2, 1, 0.8, 2, 1.2, 0.8, 2];
  let bx = barcodeX;
  barcodeWidths.forEach((w) => {
    doc.line(bx, y + 17.5, bx, y + 21.5);
    bx += w + 2.2;
  });

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Present this pass code & barcode at security check-in & company interview desks', pageWidth / 2, y + 25, { align: 'center' });

  y += 33; // y = 97mm

  // Candidate Details Section
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(3, 4, 94);
  doc.text('1. CANDIDATE CREDENTIALS', margin + 6, y);
  doc.setDrawColor(0, 119, 182);
  doc.setLineWidth(0.4);
  doc.line(margin + 6, y + 1.8, margin + 65, y + 1.8);

  y += 4; // y = 101mm

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin + 5, y, contentWidth - 10, 36, 2, 2, 'FD');

  const cLeftX = margin + 10;
  const cRightX = margin + 100;

  // Row 1
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Candidate Name:', cLeftX, y + 7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(data.candidateName || 'N/A', cLeftX + 32, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Contact Phone:', cRightX, y + 7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(data.candidatePhone || 'N/A', cRightX + 28, y + 7);

  // Row 2
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Registered Email:', cLeftX, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(data.candidateEmail || 'N/A', cLeftX + 32, y + 15);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('CGPA / Passing:', cRightX, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const cgpaYearText = data.cgpa && data.cgpa !== 'N/A'
    ? `${data.cgpa} (${data.passingYear || '2026/2027'})`
    : (data.passingYear || '2026/2027 Batch');
  doc.text(cgpaYearText, cRightX + 28, y + 15);

  // Row 3 - College across full width to avoid wrapping collision
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('College / Institute:', cLeftX, y + 23);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const collegeLines = doc.splitTextToSize(data.collegeName || 'Dr. M.G.R. Educational and Research Institute', contentWidth - 48);
  doc.text(collegeLines, cLeftX + 32, y + 23);

  // Row 4 - Degree & Department
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Degree & Branch:', cLeftX, y + 31);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(`${data.degree || 'B.E / B.Tech'} • ${data.department || 'Engineering'}`, cLeftX + 32, y + 31);

  y += 41; // y = 142mm

  // Venue & Timing Section
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(3, 4, 94);
  doc.text('2. EVENT VENUE & TIMING', margin + 6, y);
  doc.setDrawColor(0, 119, 182);
  doc.setLineWidth(0.4);
  doc.line(margin + 6, y + 1.8, margin + 65, y + 1.8);

  y += 4; // y = 146mm

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin + 5, y, contentWidth - 10, 28, 2, 2, 'FD');

  const vLeftX = margin + 10;
  const vRightX = margin + 100;

  // Row 1: Date of Event & Reporting Time
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Date of Event:', vLeftX, y + 7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(data.eventDate || '12 December 2026', vLeftX + 28, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Reporting Time:', vRightX, y + 7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 185, 129); // Emerald
  doc.text('08:30 AM (Gates open)', vRightX + 28, y + 7);

  // Row 2: Event Hours & Helpline Desk
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Event Hours:', vLeftX, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(data.eventTime || '09:00 AM - 05:00 PM', vLeftX + 28, y + 14);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Helpline Desk:', vRightX, y + 14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(2, 132, 199);
  doc.text(data.helpline || '+91 90030 96078', vRightX + 28, y + 14);

  // Row 3: Official Venue - FULL WIDTH ACROSS THE BOX! (Prevents any horizontal collision)
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Official Venue:', vLeftX, y + 22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  const fullVenue = `${data.venue || 'Dr. M.G.R. Educational and Research Institute'}${data.city ? ` (${data.city})` : ''}`;
  const venueLines = doc.splitTextToSize(fullVenue, contentWidth - 45);
  doc.text(venueLines, vLeftX + 28, y + 22);

  y += 33; // y = 179mm

  // Instructions Section
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(3, 4, 94);
  doc.text('3. IMPORTANT INSTRUCTIONS FOR CANDIDATES', margin + 6, y);
  doc.setDrawColor(0, 119, 182);
  doc.setLineWidth(0.4);
  doc.line(margin + 6, y + 1.8, margin + 95, y + 1.8);

  y += 4; // y = 183mm

  doc.setFillColor(254, 252, 232); // Amber light #FEFCE8
  doc.setDrawColor(254, 240, 138); // #FEF08A
  doc.setLineWidth(0.4);
  doc.roundedRect(margin + 5, y, contentWidth - 10, 38, 2, 2, 'FD');

  const instructions = [
    '1. Mandatory Gate Entry: Present this printed pass along with your original College ID card / Govt ID (Aadhaar / Driving License).',
    '2. Resume Copies: Carry at least 5 to 10 hard copies of your printed resume and recent passport-size photographs.',
    '3. Professional Attire: Strict formal dress code (Western formal or formal Indian attire) is required for company interviews.',
    '4. Security Note: Do not share your Tag Number with unverified third parties. Zero fee policy — no company may charge you fees.',
    `5. Emergency Helpline: For venue direction assistance or gate issues, call ${data.helpline || '+91 90030 96078'}.`,
  ];

  doc.setFontSize(7.6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(113, 63, 18); // Dark amber

  let iy = y + 6.5;
  instructions.forEach((ins) => {
    doc.text(ins, margin + 9, iy);
    iy += 6.5;
  });

  y += 43; // y = 226mm

  // Verification & Payment Audit Box (Cleanly separated 2-column card)
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin + 5, y, contentWidth - 10, 24, 2, 2, 'FD');

  const fLeftX = margin + 10;
  const fRightX = margin + 100;

  // Left side: Invoice & Payment
  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(100, 116, 139);
  doc.text(isFree ? 'REGISTRATION & AUDIT DETAILS' : 'PAYMENT & INVOICE AUDIT', fLeftX, y + 5.5);

  const valX = isFree ? fLeftX + 26 : fLeftX + 22;

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text(isFree ? 'Pass Ref / Inv:' : 'Tax Invoice:', fLeftX, y + 11.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(data.invoiceNumber || (isFree ? 'CINV-MJF-FREE' : 'CINV-MJF-ONLINE'), valX, y + 11.5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text(isFree ? 'Pass Fee / Type:' : 'Amount Paid:', fLeftX, y + 18);
  doc.setFont('helvetica', isFree ? 'bold' : 'normal');
  doc.setTextColor(5, 150, 105); // Green
  if (isFree) {
    doc.text('FREE Pass (Rs. 0.00 • Complimentary Pass)', valX, y + 18);
  } else {
    const paidVal = Number(data.amount || 116.82).toFixed(2);
    doc.text(`Rs. ${paidVal} (Incl. 18% GST • Verified)`, valX, y + 18);
  }

  // Right side: Desk & Registration
  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(100, 116, 139);
  doc.text('VERIFICATION & ISSUING AUTHORITY', fRightX, y + 5.5);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Issuing Desk:', fRightX, y + 11.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(3, 4, 94);
  doc.text('GoJobSync Recruitment Events Desk', fRightX + 24, y + 11.5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Registered On:', fRightX, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const regDateText = data.registeredAt
    ? new Date(data.registeredAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Online Verified Pass';
  doc.text(regDateText, fRightX + 24, y + 18);

  // Bottom Security & Compliance Footer
  const footY = y + 29; // 226 + 29 = 255mm
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(margin + 5, footY, pageWidth - margin - 5, footY);

  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(100, 116, 139);
  doc.text(
    'This is an authorized digital credential issued by TheJobSync / GoJobSync. Valid for entry on the specified event date only.',
    pageWidth / 2,
    footY + 5.5,
    { align: 'center' }
  );

  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(
    'GoJobSync Portal • Support: support@gojobsync.com • Official Candidate Verification Portal',
    pageWidth / 2,
    footY + 10,
    { align: 'center' }
  );

  // Trigger browser download
  const cleanTag = (data.tagNumber || 'PASS').replace(/[^a-zA-Z0-9]/g, '-');
  doc.save(`GoJobSync-JobFair-EntryPass-${cleanTag}.pdf`);
}
