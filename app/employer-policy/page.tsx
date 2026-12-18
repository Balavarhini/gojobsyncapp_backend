import React from 'react';
import type { Metadata } from 'next';
import LegalLayout from '@/components/legal/LegalLayout';
import Link from 'next/link';
import { Building2, CheckCircle2, XCircle, ShieldCheck, FileSpreadsheet, AlertTriangle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Employer Verification & Job Posting Policy | GoJobSync',
  description: 'Standards, verification rules, and prohibited job posting practices for corporate recruiters and hiring agencies.',
};

export default function EmployerPolicyPage() {
  return (
    <LegalLayout
      title="Employer & Job Posting Policy"
      subtitle="Strict standards ensuring genuine vacancies, recruiter verification, and candidate protection."
      lastUpdated="October 29, 2026"
    >
      <div className="space-y-8">
        <section>
          <h2>1. Recruiter &amp; Corporate Verification Standards</h2>
          <p>
            GoJobSync is committed to maintaining a clean, scam-free recruitment ecosystem. Every company registering an employer account or posting vacancies must undergo verification:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li><strong>Official Business Domain:</strong> Employers are encouraged to register with their official corporate email domains (e.g. <code>name@company.com</code>). Free public domains (Gmail, Yahoo) undergo enhanced manual audit.</li>
            <li><strong>Statutory Proofs:</strong> We reserve the right to request proof of legal existence, including GSTIN Registration Certificate, Certificate of Incorporation (CIN), MSME Udyam Certificate, or Company PAN.</li>
            <li><strong>Agency Disclosures:</strong> Third-party recruitment agencies or staffing consultants must identify their client or explicitly mark postings as recruitment consultant mandates.</li>
          </ul>
        </section>

        <section>
          <h2>2. Prohibited Job Postings (Immediate Blacklist)</h2>
          <p>
            The following categories of listings are strictly prohibited on GoJobSync and will result in immediate vacancy deletion and account forfeiture without refund:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 not-prose my-6 text-xs sm:text-sm">
            <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-rose-600 dark:text-rose-400">
                <XCircle size={16} />
                <span>Fee-Demanding Positions</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Any role demanding money from candidates for application, interview, training, onboarding, uniform, or equipment deposits.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-rose-600 dark:text-rose-400">
                <XCircle size={16} />
                <span>Multi-Level Marketing (MLM)</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Pyramid schemes, network marketing, direct selling, or work requiring candidate investment or downline recruitment.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-rose-600 dark:text-rose-400">
                <XCircle size={16} />
                <span>Misleading Compensation</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Commission-only roles falsely advertised as fixed monthly salaried positions, or unrealistic earnings claims.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-rose-600 dark:text-rose-400">
                <XCircle size={16} />
                <span>Illegal Overseas Recruitment</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Unregistered foreign job recruitment operating in violation of the Emigration Act or without MEA Overseas Recruiting Agent registration.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2>3. Job Quality &amp; Transparency Requirements</h2>
          <p>Every job vacancy published on GoJobSync must include:</p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>Accurate, professional job title and detailed primary responsibilities.</li>
            <li>Actual physical or remote job location (City, State, Country).</li>
            <li>Educational prerequisites and minimum experience required.</li>
            <li>Clear employment type: Full-time, Part-time, Internship, or Contract.</li>
            <li>Realistic salary CTC range in INR (or foreign currency where applicable).</li>
          </ul>
        </section>

        <section>
          <h2>4. Content Moderation &amp; Sanctions</h2>
          <p>
            GoJobSync automated filters and human compliance officers continuously monitor active listings. If an employer is reported for candidate harassment, data scraping, or posting duplicate spam vacancies:
          </p>
          <ol className="list-decimal pl-5 space-y-2 text-sm">
            <li>The posting will be taken down immediately.</li>
            <li>Active candidate resume access will be restricted pending compliance review.</li>
            <li>For serious violations (such as collecting money), the account will be permanently terminated, remaining subscription fees forfeited, and details forwarded to regulatory authorities.</li>
          </ol>
        </section>
      </div>
    </LegalLayout>
  );
}

