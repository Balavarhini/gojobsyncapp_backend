import React from 'react';
import type { Metadata } from 'next';
import LegalLayout from '@/components/legal/LegalLayout';
import Link from 'next/link';
import { Scale, Clock, ShieldCheck, Mail, MapPin, AlertCircle, FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Grievance Redressal Mechanism | GoJobSync',
  description: 'Statutory Grievance Redressal Officer details, complaint filing procedure, and resolution timelines under Indian IT Rules.',
};

export default function GrievancePolicyPage() {
  return (
    <LegalLayout
      title="Grievance Redressal Policy"
      subtitle="Statutory mechanism for lodging complaints, privacy inquiries, and reporting fraudulent recruiter conduct."
      lastUpdated="October 29, 2026"
    >
      <div className="space-y-8">
        <section>
          <h2>1. Statutory Compliance &amp; Purpose</h2>
          <p>
            In accordance with the <strong>Information Technology Act, 2000</strong> and the <strong>Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021</strong>, GoJobSync has instituted a dedicated Grievance Redressal Mechanism to address user concerns regarding data privacy, recruitment fraud, intellectual property, and platform disputes.
          </p>
        </section>

        <section>
          <h2>2. Designated Grievance Redressal Officer</h2>
          <p>
            You may directly escalate your grievances to our appointed officer:
          </p>

          <div className="p-6 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-3 not-prose my-4 text-xs sm:text-sm">
            <div className="border-b border-slate-200 dark:border-white/10 pb-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Designation</p>
              <p className="text-base font-black text-slate-900 dark:text-white">Grievance Redressal Officer</p>
              <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">TheJobSync / GoJobSync IT Services</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <p className="text-xs font-bold text-slate-400">Direct Grievance Email:</p>
                <a href="mailto:hr@gojobsync.com" className="font-bold text-blue-600 dark:text-blue-400 hover:underline">
                  hr@gojobsync.com
                </a>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400">Secondary Support Email:</p>
                <a href="mailto:hr@gojobsync.com" className="font-bold text-slate-800 dark:text-white hover:underline">
                  hr@gojobsync.com
                </a>
              </div>
            </div>

            <div className="pt-2">
              <p className="text-xs font-bold text-slate-400">Official Operating Addresses:</p>
              <p className="text-slate-700 dark:text-slate-300 font-medium">
                • <strong>UAE Corporate Office:</strong> Dubai Creek Tower, Deira, Riggat Al Buteen, Dubai, UAE.<br />
                • <strong>India Operational Center:</strong> Chennai, Tamil Nadu, India.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2>3. Eligible Complaint Categories</h2>
          <p>Our Grievance Officer handles:</p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li><strong>Recruitment Scams &amp; Fee Demands:</strong> Recruiters requesting fees from jobseekers.</li>
            <li><strong>Data Privacy &amp; Erasure:</strong> Requests for complete profile purge or reporting unauthorized resume sharing.</li>
            <li><strong>Impersonation &amp; Fake Vacancies:</strong> Fraudulent entities posing as recognized brand employers.</li>
            <li><strong>Technical Billing Grievances:</strong> Unresolved payment disputes exceeding standard 48-hour helpdesk windows.</li>
            <li><strong>Defamatory or Infringing Content:</strong> Copyright or trademark violations on employer postings.</li>
          </ul>
        </section>

        <section>
          <h2>4. Procedure to Lodge a Formal Grievance</h2>
          <p>When submitting a complaint, please provide:</p>
          <ol className="list-decimal pl-5 space-y-1 text-sm">
            <li>Your full name, registered email address, and mobile phone number.</li>
            <li>Specific URL or Job ID of the disputed vacancy / employer profile.</li>
            <li>Clear description of the grievance with relevant dates.</li>
            <li>Supporting evidence (email correspondence, payment receipts, or chat screenshots).</li>
          </ol>
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs sm:text-sm text-slate-800 dark:text-slate-200 my-4">
            <strong>Security Reminder:</strong> Our grievance desk will <strong>NEVER</strong> ask for your login password, SMS OTPs, credit card numbers, CVVs, or UPI MPINs. Do not share credentials in emails.
          </div>
        </section>

        <section>
          <h2>5. Statutory Resolution Timelines</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 not-prose my-4 text-xs sm:text-sm">
            <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 space-y-1">
              <p className="font-bold text-blue-600 dark:text-blue-400">Acknowledgment Notice</p>
              <p className="text-slate-600 dark:text-slate-300">
                Within <strong>24 Hours</strong> of complaint receipt, a unique grievance tracking ticket is issued.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
              <p className="font-bold text-emerald-600 dark:text-emerald-400">Final Redressal / Action</p>
              <p className="text-slate-600 dark:text-slate-300">
                Within <strong>15 Working Days</strong>, full investigation and remedial action or determination is communicated.
              </p>
            </div>
          </div>
        </section>
      </div>
    </LegalLayout>
  );
}

