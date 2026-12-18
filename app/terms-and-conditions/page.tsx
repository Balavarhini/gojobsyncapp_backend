import React from 'react';
import type { Metadata } from 'next';
import LegalLayout from '@/components/legal/LegalLayout';
import Link from 'next/link';
import { Scale, CheckCircle2, AlertTriangle, ShieldCheck, FileText, Ban } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions | GoJobSync',
  description: 'Master Terms of Service governing platform usage, employer recruitment obligations, and candidate responsibilities.',
};

export default function TermsAndConditionsPage() {
  return (
    <LegalLayout
      title="Terms & Conditions"
      subtitle="Master terms governing website access, recruitment workflows, digital subscriptions, and dispute resolution."
      lastUpdated="October 29, 2026"
    >
      <div className="space-y-8">
        <section>
          <h2>1. Acceptance of Terms</h2>
          <p>
            Welcome to GoJobSync (&quot;Platform&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), operated by <strong>TheJobSync / GoJobSync</strong>. By creating an account, browsing job vacancies, uploading career resumes, purchasing an employer recruitment subscription, or registering for campus job fairs, you explicitly agree to be bound by these Terms &amp; Conditions and our linked platform policies.
          </p>
          <p>
            If you represent a corporate employer, staffing agency, or educational institution, you warrant that you possess full legal authority to bind that entity to these Terms. If you do not agree to these terms, you must discontinue using GoJobSync immediately.
          </p>
        </section>

        <section>
          <h2>2. Employer Obligations &amp; Posting Standards</h2>
          <p>
            Employers and staffing consultants utilizing GoJobSync to source talent or post vacancies agree to uphold the highest recruitment ethics:
          </p>
          <div className="space-y-3 not-prose my-4">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs sm:text-sm">
              <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong>Bona Fide Vacancies:</strong> All posted vacancies must represent active, genuine employment openings with accurate salary ranges, work locations, and educational prerequisites.
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs sm:text-sm">
              <Ban size={18} className="text-rose-500 shrink-0 mt-0.5" />
              <div>
                <strong>Zero Fee Collection from Candidates:</strong> Employers, recruiters, and placement agencies are <strong>strictly prohibited from demanding or charging any fee</strong> (security deposits, interview processing fees, training fees, or document charges) from candidates at any stage of hiring. Violation results in immediate permanent ban without refund.
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs sm:text-sm">
              <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
              <div>
                <strong>Anti-Discrimination &amp; Compliance:</strong> Vacancies must comply with all applicable labor laws. Postings containing discriminatory criteria based on caste, religion, gender, or race are barred.
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2>3. Candidate Representations &amp; Responsibility</h2>
          <p>
            Jobseekers and student candidates registered on GoJobSync are solely responsible for ensuring that all academic credentials, CGPAs, degrees, previous employment certificates, and portfolio samples provided are <strong>truthful, accurate, and up-to-date</strong>.
          </p>
          <p>
            GoJobSync does not guarantee job placement, scheduled interviews, minimum salary offerings, or specific employer conduct. The platform functions as a verified matchmaking and discovery tool between candidate skill profiles and corporate recruiters.
          </p>
        </section>

        <section>
          <h2>4. Subscription Pricing, Invoicing &amp; Taxes</h2>
          <p>
            All employer recruitment packages (Hot Vacancy, Classified, Standard, and Custom Enterprise subscriptions) and student job fair passes are priced in Indian Rupees (INR) and include applicable <strong>Goods and Services Tax (GST at 18%)</strong>.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>GST tax invoices are automatically generated and sent to the employer&apos;s registered email upon successful payment capture.</li>
            <li>Subscription validity, quota expiry, and cancellation terms are governed strictly by our <Link href="/refund-policy" className="text-blue-600 dark:text-blue-400 font-bold underline">Cancellation &amp; Refund Policy</Link>.</li>
          </ul>
        </section>

        <section>
          <h2>5. Intellectual Property Rights</h2>
          <p>
            All trademarks, brand logos, proprietary matching algorithms, UI designs, graphics, audio, code, and documentation comprising GoJobSync are the exclusive intellectual property of <strong>TheJobSync / GoJobSync</strong>.
          </p>
          <p>
            Users are granted a limited, revocable, non-exclusive license to access the platform. You may not scrape, crawl, reverse engineer, decompile, bulk-download, or syndicate candidate resumes or employer data without prior written authorization.
          </p>
        </section>

        <section>
          <h2>6. Account Suspension &amp; Termination</h2>
          <p>
            GoJobSync reserves the right to immediately suspend or permanently terminate user accounts, remove posted vacancies, or restrict portal access without prior notice if we detect:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>Fraudulent or misleading employer identity or fake recruitment campaigns.</li>
            <li>Attempts to harvest, scrape, or resell candidate contact data to third parties.</li>
            <li>Posting of adult, multi-level marketing (MLM), pyramid schemes, or unsolicited commercial communications (SPAM).</li>
            <li>Security breaches, probing, or denial-of-service attempts against our infrastructure.</li>
          </ul>
        </section>

        <section>
          <h2>7. Governing Law &amp; Exclusive Legal Jurisdiction</h2>
          <div className="p-5 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs sm:text-sm leading-relaxed">
            <p>
              These Terms &amp; Conditions and any operational disputes arising out of or related to GoJobSync shall be governed by and construed in accordance with the <strong>laws of the Republic of India</strong>.
            </p>
            <p className="mt-2 font-bold text-slate-900 dark:text-white">
              The competent courts situated in Chennai, Tamil Nadu, India, shall have exclusive jurisdiction to settle any disputes, claims, or legal proceedings.
            </p>
          </div>
        </section>
      </div>
    </LegalLayout>
  );
}

