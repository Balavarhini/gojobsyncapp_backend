import React from 'react';
import type { Metadata } from 'next';
import LegalLayout from '@/components/legal/LegalLayout';
import Link from 'next/link';
import { ShieldCheck, Lock, EyeOff, Server, FileText, CheckCircle2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy | GoJobSync',
  description: 'How GoJobSync collects, encrypts, uses, and protects candidate resumes and employer corporate information.',
};

export default function PrivacyPolicyPage() {
  return (
    <LegalLayout
      title="Privacy Policy"
      subtitle="Our commitment to safeguarding candidate career records, employer recruitment data, and financial transactions."
      lastUpdated="October 29, 2026"
    >
      <div className="space-y-8">
        <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-slate-800 dark:text-slate-200">
          <div className="flex items-start gap-3">
            <ShieldCheck className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" size={20} />
            <div className="text-xs sm:text-sm leading-relaxed">
              <strong>Core Privacy Pledge:</strong> GoJobSync does <strong>not sell, rent, or trade</strong> your resume, phone number, or personal career history to third-party brokers or advertisers. Data submitted is exclusively used to connect verified jobseekers with bona fide employers posting active vacancies.
            </div>
          </div>
        </div>

        <section>
          <h2>1. Information We Collect</h2>
          <p>
            To provide efficient job matching and recruitment workflow automation, GoJobSync collects information across two primary user profiles:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 not-prose my-6">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 space-y-2">
              <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400">For Employers & Recruiters</h4>
              <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 list-disc pl-4">
                <li>Company legal name, trade name, and CIN.</li>
                <li>Designated contact person, business email, and phone number.</li>
                <li>Registered billing address and GSTIN number (for tax invoicing).</li>
                <li>Job opening descriptions, salary benchmarks, and hiring locations.</li>
                <li>Corporate email domain verification logs.</li>
              </ul>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 space-y-2">
              <h4 className="text-sm font-bold text-purple-600 dark:text-purple-400">For Jobseekers & Candidates</h4>
              <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 list-disc pl-4">
                <li>Full name, primary email address, and mobile number.</li>
                <li>Educational credentials, degrees, CGPA, passing year, and college name.</li>
                <li>Uploaded resumes / CVs (PDF, DOCX) and work experience history.</li>
                <li>Technical skills, certifications, and portfolio/GitHub links.</li>
                <li>Job fair check-in barcodes and interview application statuses.</li>
              </ul>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs sm:text-sm text-slate-800 dark:text-slate-200 flex items-start gap-3">
            <Lock size={18} className="text-amber-500 shrink-0 mt-0.5" />
            <div>
              <strong>Payment Data Security:</strong> All financial payments are processed via our PCI-DSS compliant payment partner, <strong>Razorpay</strong>. GoJobSync <strong>never stores</strong> full credit/debit card numbers, CVV codes, bank passwords, or UPI MPINs on our application servers.
            </div>
          </div>
        </section>

        <section>
          <h2>2. How We Use and Share Information</h2>
          <p>We process collected data exclusively for the following lawful purposes:</p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>Matching candidate skills against relevant employer vacancies via intelligent ATS algorithms.</li>
            <li>Enabling authenticated employers to view and download candidate resumes for scheduled interviews.</li>
            <li>Generating official GST tax invoices and payment receipts for subscribed recruiters.</li>
            <li>Sending critical transactional alerts, OTP verifications, and interview invitations via SMS/Email.</li>
            <li>Preventing recruitment fraud, duplicate profiles, and unauthorized platform scraping.</li>
          </ul>

          <h3 className="mt-6 text-base font-bold">Strict Disclosure Boundaries:</h3>
          <p>
            Candidate resumes and contact details are only disclosed to <strong>verified employers</strong> holding an active recruitment quota or participating in our physical Mega Job Fairs. We do not license, broker, or syndicate personal candidate data to bulk marketing distributors.
          </p>
        </section>

        <section>
          <h2>3. Data Protection & Technical Security Controls</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 not-prose my-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-center space-y-1">
              <Lock size={22} className="mx-auto text-blue-500 mb-1" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">TLS 1.3 / HTTPS</p>
              <p className="text-[11px] text-slate-500">256-bit encryption for all data in transit</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-center space-y-1">
              <Server size={22} className="mx-auto text-emerald-500 mb-1" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">Secure Cloud Storage</p>
              <p className="text-[11px] text-slate-500">Encrypted databases with automated backups</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-center space-y-1">
              <EyeOff size={22} className="mx-auto text-purple-500 mb-1" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">Role-Based Access</p>
              <p className="text-[11px] text-slate-500">Internal data access restricted by least privilege</p>
            </div>
          </div>
        </section>

        <section>
          <h2>4. Cookies & Session Management</h2>
          <p>
            We use secure HTTP-only session cookies strictly required for user authentication, dashboard session persistence, and CSRF protection. Users can manage or purge cookies via browser preferences; however, disabling essential session cookies may restrict access to authenticated employer and candidate workspaces.
          </p>
          <p>
            For granular information, please review our dedicated{' '}
            <Link href="/cookie-policy" className="text-blue-600 dark:text-blue-400 font-bold underline">
              Cookie Policy
            </Link>.
          </p>
        </section>

        <section>
          <h2>5. Your Data Rights & Account Deletion</h2>
          <p>In accordance with applicable data protection laws, candidates and employers have the right to:</p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li><strong>Access:</strong> Request an export copy of your stored resume and profile details.</li>
            <li><strong>Rectification:</strong> Edit and update out-of-date education, skills, or contact info anytime via your profile.</li>
            <li><strong>Erasure / Account Closure:</strong> Request complete account deletion and purge of uploaded CVs by emailing our grievance desk.</li>
            <li><strong>Consent Withdrawal:</strong> Toggle your profile to &quot;Private / Invisible&quot; to stop resume discovery by employers.</li>
          </ul>
        </section>

        <section>
          <h2>6. Grievance Redressal Officer (IT Rules Compliance)</h2>
          <p>
            In compliance with the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, the contact coordinates of our designated Grievance Officer are:
          </p>
          <div className="p-6 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-2 text-xs sm:text-sm not-prose">
            <p className="font-bold text-slate-900 dark:text-white text-base">Grievance Redressal Officer – GoJobSync</p>
            <p className="text-slate-600 dark:text-slate-300">
              <strong>Corporate Entity:</strong> GoJobSync / TheJobSync Information Technology Services
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              <strong>Official Email:</strong>{' '}
              <a href="mailto:hr@gojobsync.com" className="text-blue-600 dark:text-blue-400 font-bold hover:underline">
                hr@gojobsync.com
              </a>
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              <strong>Operating Centers:</strong> Dubai Creek Tower, Deira, Dubai, UAE & Chennai, Tamil Nadu, India.
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              <strong>Acknowledgment & Resolution:</strong> Complaints are acknowledged within <strong>24 hours</strong> and resolved within <strong>15 working days</strong>.
            </p>
          </div>
        </section>
      </div>
    </LegalLayout>
  );
}

