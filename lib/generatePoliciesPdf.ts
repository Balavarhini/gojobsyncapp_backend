import jsPDF from 'jspdf';

interface SectionItem {
  heading: string;
  body: string[];
}

interface PolicyDocument {
  title: string;
  tag: string;
  description: string;
  sections: SectionItem[];
}

export const ALL_POLICIES_DATA: PolicyDocument[] = [
  {
    title: '1. Cancellation & Refund Policy',
    tag: 'PAYMENTS & REFUNDS',
    description: 'Official rules regarding instant digital service provisioning, non-cancellable activated plans, duplicate debit reimbursements, and refund timelines.',
    sections: [
      {
        heading: '1.1 Nature of Digital Services',
        body: [
          'GoJobSync (operating as TheJobSync / GoJobSync) provides software-as-a-service (SaaS) recruitment tools, instant job vacancy publishing, candidate database access, AI ATS hiring utilities, and digital entrance credentials for campus mega job fairs.',
          'Upon successful payment through our authorized payment gateway (Razorpay), our system instantly credits your account with vacancy quota credits, resume download permissions, or entry pass barcodes. Therefore, digital services are deemed consumed upon electronic delivery.',
        ],
      },
      {
        heading: '1.2 Cancellation Policy — No Cancellation Once Activated',
        body: [
          'Once a subscription package (including Hot Vacancy, Classified, Standard, Trial Pack, or Job Fair Entry Passes) is purchased and active, it cannot be cancelled, paused, or transferred to another employer or candidate account.',
          'Ineligible Scenarios for Cancellation & Refund: Change of mind after activation; hiring concluded early before exhausting quotas; unused job posts or CV downloads at plan expiry; candidate interview performance dissatisfaction; or account suspension resulting from fraudulent postings.',
        ],
      },
      {
        heading: '1.3 Technical Non-Delivery & Duplicate Debits',
        body: [
          'Technical Non-Delivery: If payment is successfully debited via Razorpay but package features do not appear on your dashboard within 1 hour, our team will manually provision the service within 24 hours of notification. If an irrecoverable technical issue prevents activation within 48 hours, a 100% full refund will be initiated.',
          'Duplicate / Multiple Debits: If a temporary banking timeout, network lag, or double-click results in your card or UPI being debited more than once for a single order, the excess amount will be refunded in full upon transaction verification.',
        ],
      },
      {
        heading: '1.4 Refund Processing Timeline & Reporting',
        body: [
          'Approved refunds are credited directly back to the original source payment method (Credit Card, Debit Card, Net Banking, or UPI) via Razorpay.',
          'Processing Window: Approved refunds are processed within 24–48 hours and typically reflect in your bank account within 5 to 7 business working days.',
          'How to Report: Email hr@gojobsync.com with your Razorpay Payment ID (pay_...), order ID, date, time, and debit confirmation screenshot. Recruiter Helpline: +91 90030 96078 (Mon–Fri, 9:00 AM – 6:00 PM IST).',
        ],
      },
    ],
  },
  {
    title: '2. Privacy Policy & Data Security',
    tag: 'DATA PRIVACY & PROTECTION',
    description: 'How GoJobSync collects, encrypts, uses, and protects candidate career profiles, employer corporate records, and payment credentials.',
    sections: [
      {
        heading: '2.1 Core Privacy Pledge',
        body: [
          'GoJobSync does NOT sell, rent, trade, or broker your resume, phone number, or personal career history to third-party marketing brokers or advertisers. Data submitted is exclusively used to connect verified jobseekers with bona fide employers posting active vacancies.',
        ],
      },
      {
        heading: '2.2 Information We Collect',
        body: [
          'For Employers: Company legal name, trade name, CIN, contact person, business email, mobile number, registered billing address, GSTIN number (for tax invoicing), job descriptions, and domain verification logs.',
          'For Candidates: Full name, primary email address, mobile number, educational credentials, degrees, CGPA, passing year, college name, uploaded resumes/CVs (PDF/DOCX), work experience, skills, certifications, and portfolio links.',
          'Payment Security: All payments are processed via PCI-DSS compliant partner Razorpay. GoJobSync never stores full credit/debit card numbers, CVV codes, bank passwords, or UPI MPINs on our servers.',
        ],
      },
      {
        heading: '2.3 Data Protection & Security Controls',
        body: [
          'Encryption in Transit: All transmissions utilize TLS 1.3 / HTTPS with 256-bit encryption.',
          'Cloud Storage: Encrypted databases with automated backups and role-based internal access control restricted by least privilege.',
          'Strict Disclosure Boundaries: Candidate resumes are disclosed only to authenticated employers holding active recruitment quotas or participating in our physical Mega Job Fairs.',
        ],
      },
      {
        heading: '2.4 User Data Rights & Grievance Contact',
        body: [
          'Users hold the right to access, rectify, or request complete erasure of their stored career profiles and resumes at any time.',
          'Designated Grievance Redressal Officer: Email: hr@gojobsync.com. Dual operating centers in Dubai Creek Tower, UAE and Chennai, Tamil Nadu, India.',
        ],
      },
    ],
  },
  {
    title: '3. Master Terms & Conditions of Service',
    tag: 'LEGAL AGREEMENT',
    description: 'Master terms governing website access, recruitment workflows, digital subscriptions, intellectual property, and dispute resolution.',
    sections: [
      {
        heading: '3.1 Acceptance of Terms',
        body: [
          'By creating an account, browsing vacancies, uploading resumes, purchasing subscriptions, or registering for campus job fairs, you explicitly agree to be bound by these Terms & Conditions. Corporate representatives warrant holding full legal authority to bind their entity.',
        ],
      },
      {
        heading: '3.2 Employer Obligations & Strict Candidate Protection',
        body: [
          'Bona Fide Vacancies: Postings must represent active, genuine employment openings with accurate salary ranges, locations, and educational prerequisites.',
          'Zero Fee Collection from Candidates: Employers, recruiters, and placement agencies are strictly prohibited from demanding or charging any fee (security deposits, interview processing fees, training fees, or document charges) from candidates. Violation results in immediate permanent ban without refund.',
          'Anti-Discrimination: Vacancies must comply with applicable labor laws and be free from discriminatory criteria based on caste, religion, gender, or race.',
        ],
      },
      {
        heading: '3.3 Subscription Pricing & GST Invoicing',
        body: [
          'All employer packages are priced in INR and include 18% GST. GST tax invoices are automatically generated upon successful payment capture.',
          'Trademarks, matching algorithms, UI designs, and brand elements belong exclusively to TheJobSync / GoJobSync. Unauthorized scraping, bulk downloading, or crawling is strictly barred.',
        ],
      },
      {
        heading: '3.4 Governing Law & Exclusive Jurisdiction',
        body: [
          'These Terms shall be governed by and construed in accordance with the laws of the Republic of India. Competent courts in Chennai, Tamil Nadu, India shall have exclusive jurisdiction over all disputes.',
        ],
      },
    ],
  },
  {
    title: '4. Candidate Terms of Use',
    tag: 'JOBSEEKERS & APPLICANTS',
    description: 'Guiding principles, accuracy standards, resume visibility controls, and rights for student candidates and jobseekers.',
    sections: [
      {
        heading: '4.1 Truthful Profiles & Academic Accuracy',
        body: [
          'Jobseekers represent and warrant that all academic credentials, degree specializations, graduating CGPA/percentages, and previous employment histories are 100% accurate. Submitting forged certificates or burner numbers is grounds for immediate profile ban.',
        ],
      },
      {
        heading: '4.2 Profile Visibility & Privacy Controls',
        body: [
          'Verified employers with active subscriptions can view your profile summary, skills, and resume. Candidates retain the right to toggle their profile to "Hidden/Private" at any time to pause recruiter discovery.',
          'Campus Job Fair Passes: Entry passes (e.g. Rs. 99 pass) cover administrative verification and digital tag issuance. Attendance does not guarantee an on-the-spot offer letter; final hiring decisions rest exclusively with participating corporate recruiters.',
        ],
      },
      {
        heading: '4.3 Anti-Scam Reporting Desk',
        body: [
          'If any recruiter contacting you via GoJobSync requests money for "laptop deposits", "training fees", or "medical checkups", DO NOT PAY. Report immediately to hr@gojobsync.com or call +91 90030 96078.',
        ],
      },
    ],
  },
  {
    title: '5. Employer Verification & Job Posting Policy',
    tag: 'RECRUITERS & CORPORATE',
    description: 'Verification standards, job transparency criteria, and prohibited job posting practices for hiring agencies.',
    sections: [
      {
        heading: '5.1 Corporate Verification Standards',
        body: [
          'Employers must register with official business email domains where possible. Free domains undergo enhanced manual audit. GoJobSync reserves the right to request GSTIN Certificates, Certificate of Incorporation (CIN), or Company PAN.',
        ],
      },
      {
        heading: '5.2 Prohibited Postings (Immediate Blacklist)',
        body: [
          'Fee-demanding roles; multi-level marketing (MLM), pyramid schemes, or network selling; commission-only roles advertised as fixed salaries; unregistered overseas recruitment violating the Emigration Act; adult services; or deceptive/misleading vacancy details.',
        ],
      },
      {
        heading: '5.3 Content Moderation & Account Sanctions',
        body: [
          'Automated filters and human compliance officers continuously monitor active listings. Violations trigger immediate vacancy removal, subscription forfeiture without refund, and potential referral to legal authorities.',
        ],
      },
    ],
  },
  {
    title: '6. Subscription, Invoicing & Billing Policy',
    tag: 'INVOICING & PLANS',
    description: 'Pricing, payment methods, GST tax invoicing, plan validity, quota expiration, and billing inquiry guidelines.',
    sections: [
      {
        heading: '6.1 Currency & GST Input Tax Credit Structure',
        body: [
          'All employer recruitment subscriptions, classified packages, and digital services are denominated and invoiced in Indian Rupees (INR).',
          'Applicable GST: All purchases are subject to statutory Goods and Services Tax (GST) at the standard rate of 18% (comprising 9% CGST + 9% SGST for intra-state transactions, or 18% IGST for inter-state transactions).',
          'Input Tax Credit (ITC): Corporate employers who provide a valid 15-digit GSTIN at checkout receive a compliant B2B tax invoice. The credit is filed under GSTR-1, enabling full Input Tax Credit eligibility under the CGST Act, 2017.',
        ],
      },
      {
        heading: '6.2 Quota Allocations, Plan Validity & Expiry Rules',
        body: [
          'Each recruitment subscription package provides explicit quotas: Job Posting Quota, Verified CV Search & Download Credits, and an Active Validity Duration (e.g., 30 days, 90 days, or 365 days).',
          'Quota Consumption: Quotas are debited immediately upon job publishing or candidate resume unlocking. Unused quotas at the end of the subscription term expire automatically and do not roll over to subsequent billing cycles.',
        ],
      },
      {
        heading: '6.3 Prepaid Subscriptions, Instant Invoicing & Payment Gateway',
        body: [
          'Payment Mode: All transactions are processed on a 100% prepaid basis via our secure payment gateway partner, Razorpay Technologies India Pvt. Ltd.',
          'Automated Invoicing: A digital, GST-compliant tax invoice bearing a unique serial invoice number, corporate PAN, SAC code 998311 (Recruitment Services), and transaction reference is automatically generated and emailed to the registered billing contact upon payment capture.',
        ],
      },
    ],
  },
  {
    title: '7. Cookie Policy & Telemetry',
    tag: 'COOKIES & SESSIONS',
    description: 'Details on how GoJobSync uses essential session cookies, security tokens, and telemetry to keep you authenticated.',
    sections: [
      {
        heading: '7.1 Essential Cookies',
        body: [
          'GoJobSync uses strictly essential HTTP-only cookies for user authentication, CSRF security verification, and workspace state persistence. Disabling essential cookies prevents secure login.',
        ],
      },
      {
        heading: '7.2 No Third-Party Ad Trackers',
        body: [
          'We do not deploy intrusive third-party ad retargeting pixels or data-broker trackers. Anonymized performance telemetry is strictly used to optimize page speed and reliability.',
        ],
      },
    ],
  },
  {
    title: '8. Statutory Grievance Redressal Policy',
    tag: 'IT RULES 2021 COMPLIANCE',
    description: 'Designated Grievance Redressal Officer contact coordinates, complaint procedure, and statutory resolution timelines under Indian IT Rules.',
    sections: [
      {
        heading: '8.1 Designated Statutory Grievance Officer',
        body: [
          'In accordance with the Information Technology Act, 2000 and the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, the contact details of the designated Grievance Redressal Officer are as follows:',
          'Officer Name: Ms. Dhivya R.',
          'Designation: Head of HR & Statutory Grievance Redressal Officer',
          'Company Name: GoJobSync Technologies (Operating as TheJobSync / GoJobSync)',
          'Primary Grievance Email: hr@gojobsync.com',
          'Alternative Corporate Email: hr@gojobsync.com',
          'Helpline Phone: +91 90030 96078 (Monday to Friday, 9:00 AM – 6:00 PM IST)',
          'Corporate Operating Address: Crizone Business Center, Ambattur OT, Chennai, Tamil Nadu 600053, India.',
          'Global Office: Dubai Creek Tower, Deira, Dubai, United Arab Emirates.',
        ],
      },
      {
        heading: '8.2 Detailed Grievance Filing Procedure & Required Information',
        body: [
          'To ensure swift and orderly redressal, any aggrieved user (jobseeker, employee, or corporate employer) must submit their complaint following this official 4-step procedure:',
          'Step 1 (Submission): Send an email directly to hr@gojobsync.com with the subject line formatted as: [GRIEVANCE COMPLAINT] - [Brief Summary of Issue] - [Registered Email/Phone].',
          'Step 2 (Mandatory Required Details): Your complaint email must include: (a) Full Legal Name and registered account email/phone; (b) Category of issue (e.g., fraudulent job listing, unauthorized fee demand, payment/refund dispute, data privacy request, or offensive content); (c) Comprehensive description of the incident with dates, times, and recruiter/employer name; and (d) Attached documentary evidence (e.g., payment receipt, Razorpay Payment ID, call logs, chat transcripts, or email screenshots).',
          'Step 3 (Statutory Acknowledgment): Upon receipt, our Grievance Desk generates a unique grievance ticket reference number and transmits an official acknowledgment within twenty-four (24) hours.',
          'Step 4 (Investigation & Hearing): The Grievance Officer conducts an internal inquiry, contacts the involved parties if necessary, and reviews digital audit logs.',
        ],
      },
      {
        heading: '8.3 Statutory Resolution Timelines & Escalation Matrix',
        body: [
          'Acknowledgment Window: Within 24 hours of complaint submission with a tracked ticket reference ID.',
          'Interim Update: Where technical investigation is required, an interim status update is provided within 7 working days.',
          'Final Resolution & Disposal: In accordance with Rule 3(2) of the IT Rules 2021, every grievance is redressed and disposed of within fifteen (15) days from the date of receipt.',
          'Important Security Reminder: GoJobSync compliance personnel will NEVER ask for your account password, SMS OTP, UPI MPIN, or payment card CVV. Never share banking credentials in any grievance correspondence.',
        ],
      },
    ],
  },
  {
    title: '9. Disclaimer & Limitation of Liability',
    tag: 'LEGAL NOTICE & DISCLAIMER',
    description: 'Important legal notices regarding intermediary status, employment outcome disclaimers, and liability limitations.',
    sections: [
      {
        heading: '9.1 Intermediary Status & No Job Guarantee',
        body: [
          'GoJobSync functions exclusively as an online communications intermediary and recruitment software platform connecting candidates with corporate recruiters and educational institutions.',
          'GoJobSync does not guarantee job offers, interview callbacks, minimum salary thresholds, or specific career advancement. Employers are advised to conduct independent background verifications prior to hiring.',
        ],
      },
      {
        heading: '9.2 Maximum Aggregate Liability',
        body: [
          'To the maximum extent permitted by applicable Indian law, GoJobSync aggregate liability arising out of services shall be strictly capped at the amount actually paid by you in the preceding three (3) months, or Rs. 1,000 (One Thousand Indian Rupees), whichever is lower.',
        ],
      },
    ],
  },
];

export async function generateCompletePoliciesPdf(singlePolicyTitle?: string): Promise<void> {
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const marginLeft = 15;
  const marginRight = 15;
  const contentWidth = pageWidth - marginLeft - marginRight; // 180
  const marginTop = 20;
  const marginBottom = 20;

  let currentY = marginTop;

  // Header & Footer helper
  const addHeaderAndFooter = (pageNumber: number, totalPagesPlaceholder = false) => {
    // Header
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(3, 4, 94); // Navy
    doc.text('GOJOBSYNC  |  OFFICIAL WEBSITE POLICIES & COMPLIANCE MANUAL', marginLeft, 12);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    doc.text('October 2026 Edition', pageWidth - marginRight, 12, { align: 'right' });

    doc.setDrawColor(220, 225, 235);
    doc.setLineWidth(0.3);
    doc.line(marginLeft, 14, pageWidth - marginRight, 14);

    // Footer
    doc.line(marginLeft, pageHeight - 12, pageWidth - marginRight, pageHeight - 12);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text('Confidential & Legal Document  •  TheJobSync / GoJobSync  •  Dubai & Chennai  •  hr@gojobsync.com', marginLeft, pageHeight - 8);
    doc.text(`Page ${pageNumber}`, pageWidth - marginRight, pageHeight - 8, { align: 'right' });
  };

  const checkPageBreak = (neededHeight: number) => {
    if (currentY + neededHeight > pageHeight - marginBottom) {
      doc.addPage();
      currentY = marginTop;
      addHeaderAndFooter(doc.getNumberOfPages());
    }
  };

  // Determine policies to print
  const policiesToPrint = singlePolicyTitle
    ? ALL_POLICIES_DATA.filter((p) => p.title.toLowerCase().includes(singlePolicyTitle.toLowerCase()))
    : ALL_POLICIES_DATA;

  // ==================== COVER PAGE (If All Policies) ====================
  if (!singlePolicyTitle) {
    // Background accent bar
    doc.setFillColor(3, 4, 94); // Dark Navy
    doc.rect(0, 0, pageWidth, 55, 'F');

    // Title on cover
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    doc.setTextColor(255, 255, 255);
    doc.text('GoJobSync', marginLeft, 25);

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(144, 224, 239); // Light blue
    doc.text('The Trusted Bridge Between Ambition & Opportunity', marginLeft, 34);

    doc.setFontSize(9);
    doc.setTextColor(220, 230, 245);
    doc.text('Global Corporate Headquarters: Dubai Creek Tower, UAE  |  India Operations: Chennai, Tamil Nadu', marginLeft, 44);

    currentY = 68;

    doc.setFontSize(14.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(3, 4, 94);
    const titleLines = doc.splitTextToSize('COMPLETE WEBSITE POLICIES & LEGAL COMPLIANCE MANUAL', contentWidth);
    doc.text(titleLines, marginLeft, currentY);

    currentY += titleLines.length * 6 + 2;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(75, 85, 99);
    doc.text('Consolidated policy documents covering digital service delivery, payments, privacy,', marginLeft, currentY);
    currentY += 4.5;
    doc.text('recruiter verification, candidate protection, and statutory grievance mechanisms.', marginLeft, currentY);

    currentY += 10;

    // Meta box - 2 structured columns without overlapping text
    const boxHeight = 36;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(marginLeft, currentY, contentWidth, boxHeight, 3, 3, 'FD');

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(3, 4, 94);
    doc.text('DOCUMENT SPECIFICATIONS & STATUTORY METADATA', marginLeft + 6, currentY + 7);

    doc.setFontSize(8);

    // Left Column
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Effective Date:', marginLeft + 6, currentY + 14);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('October 29, 2026', marginLeft + 34, currentY + 14);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Payment Gateway:', marginLeft + 6, currentY + 21);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('Razorpay Technologies (PCI-DSS)', marginLeft + 34, currentY + 21);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Statutory Oversight:', marginLeft + 6, currentY + 28);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('IT Act, 2000 & IT Rules 2021', marginLeft + 34, currentY + 28);

    // Right Column
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Grievance Email:', marginLeft + 95, currentY + 14);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('hr@gojobsync.com', marginLeft + 123, currentY + 14);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Recruiter Helpline:', marginLeft + 95, currentY + 21);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('+91 90030 96078 (Mon–Fri)', marginLeft + 123, currentY + 21);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Legal Jurisdiction:', marginLeft + 95, currentY + 28);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('Chennai, Tamil Nadu, India', marginLeft + 123, currentY + 28);

    currentY += boxHeight + 8;

    // Table of Contents
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(3, 4, 94);
    doc.text('TABLE OF CONTENTS', marginLeft, currentY);
    currentY += 6;

    ALL_POLICIES_DATA.forEach((policy, idx) => {
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 119, 182);
      doc.text(policy.title, marginLeft + 4, currentY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`[ ${policy.tag} ]`, marginLeft + 130, currentY);

      currentY += 6;
    });

    currentY += 6;
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(167, 243, 208);
    doc.roundedRect(marginLeft, currentY, contentWidth, 18, 2, 2, 'FD');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(6, 95, 70);
    doc.text('Official Digital Seal & Authentication:', marginLeft + 5, currentY + 6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(4, 120, 87);
    doc.text('This document represents the official, unedited website policies published at https://gojobsync.com', marginLeft + 5, currentY + 12);

    addHeaderAndFooter(1);

    // Move to next page for policy text
    doc.addPage();
    currentY = marginTop;
  }

  // ==================== RENDER POLICY SECTIONS ====================
  policiesToPrint.forEach((policy) => {
    checkPageBreak(35);

    // Policy Header Box
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(marginLeft, currentY, contentWidth, 20, 2, 2, 'FD');

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(3, 4, 94);
    doc.text(policy.title, marginLeft + 5, currentY + 7);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 119, 182);
    doc.text(policy.tag, marginLeft + 5, currentY + 14);

    currentY += 26;

    // Policy summary description
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(71, 85, 105);
    const descLines = doc.splitTextToSize(policy.description, contentWidth);
    doc.text(descLines, marginLeft, currentY);
    currentY += descLines.length * 4.5 + 4;

    // Sections
    policy.sections.forEach((sec) => {
      checkPageBreak(25);

      // Section Heading
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(sec.heading, marginLeft, currentY);
      currentY += 5.5;

      // Section Paragraphs
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);

      sec.body.forEach((para) => {
        const lines = doc.splitTextToSize(para, contentWidth);
        checkPageBreak(lines.length * 4 + 3);
        doc.text(lines, marginLeft, currentY);
        currentY += lines.length * 4 + 3;
      });

      currentY += 2;
    });

    currentY += 6;
  });

  // Ensure header/footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    if (i > 1 || singlePolicyTitle) {
      addHeaderAndFooter(i);
    }
  }

  // Trigger browser download
  const filename = singlePolicyTitle
    ? `GoJobSync-${singlePolicyTitle.replace(/[^a-zA-Z0-9]/g, '-')}-Policy.pdf`
    : `GoJobSync-Complete-Website-Policies-2026.pdf`;

  doc.save(filename);
}

