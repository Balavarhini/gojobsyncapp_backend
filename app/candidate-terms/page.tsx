import React from 'react';
import type { Metadata } from 'next';
import LegalLayout from '@/components/legal/LegalLayout';
import Link from 'next/link';
import { UserCheck, ShieldAlert, Award, FileCheck, CheckCircle2, AlertCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Candidate Terms of Use | GoJobSync',
  description: 'Rules, rights, and responsibilities for students, graduates, and professionals searching for jobs on GoJobSync.',
};

export default function CandidateTermsPage() {
  return (
    <LegalLayout
      title="Candidate Terms of Use"
      subtitle="Guiding principles, accuracy standards, and profile rights for jobseekers and student applicants."
      lastUpdated="October 29, 2026"
    >
      <div className="space-y-8">
        <div className="p-5 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-slate-800 dark:text-slate-200">
          <div className="flex items-start gap-3">
            <UserCheck className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" size={20} />
            <div className="text-xs sm:text-sm leading-relaxed">
              <strong>Jobseeker Guarantee:</strong> GoJobSync is dedicated to helping you discover genuine job opportunities and campus placement drives. We enforce strict anti-scam policies against fraudulent employers. Jobseekers are never required to pay any placement fee to recruiters on our platform.
            </div>
          </div>
        </div>

        <section>
          <h2>1. Truthful Profiles &amp; Credential Accuracy</h2>
          <p>
            When registering as a candidate or applying for campus Mega Job Fairs, you represent and warrant that:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>All educational history, degree specializations, graduating CGPA/percentages, and institutions attended are 100% accurate.</li>
            <li>Uploaded resumes reflect your genuine employment, internship, and project experience.</li>
            <li>You will not impersonate any other individual, use burner contact numbers, or submit forged identity certificates.</li>
            <li>You hold the right to share any portfolio artifacts, code repositories, or media files uploaded to your profile.</li>
          </ul>
        </section>

        <section>
          <h2>2. Profile Visibility &amp; Employer Discovery</h2>
          <p>
            By making your profile &quot;Active&quot; or applying to a vacancy on GoJobSync:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 not-prose my-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 space-y-1">
              <p className="font-bold text-xs text-slate-900 dark:text-white">What Employers Can View:</p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Verified employers who have an active subscription or job fair quota can view your summary profile, matching skill tags, experience, and uploaded resume document.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 space-y-1">
              <p className="font-bold text-xs text-slate-900 dark:text-white">Your Privacy Controls:</p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                You can toggle your profile to &quot;Hidden / Private&quot; at any time in your candidate dashboard, which halts candidate search discovery by recruiters.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2>3. Job Fair Attendance &amp; Digital Passes</h2>
          <p>
            For candidates attending physical or virtual Mega Job Fairs organized by GoJobSync:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>Your generated Tag Number / Barcode is non-transferable and tied exclusively to your registered candidate profile.</li>
            <li>Entrance fees (such as ₹99 pass fees) cover administrative management, verification, and digital tag issuance, and are non-refundable once generated.</li>
            <li>Attendance at a job fair does not guarantee an on-the-spot offer letter; final hiring decisions rest exclusively with participating corporate recruiters.</li>
          </ul>
        </section>

        <section>
          <h2>4. Report Scam Employers / Illegal Fee Demands 🚨</h2>
          <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs sm:text-sm text-slate-800 dark:text-slate-200 space-y-3">
            <div className="flex items-center gap-2 font-bold text-rose-600 dark:text-rose-400 text-sm">
              <ShieldAlert size={18} />
              <span>Zero-Tolerance Candidate Protection</span>
            </div>
            <p>
              If an employer or recruiter contacting you via GoJobSync requests money for <strong>&quot;interview security deposits&quot;, &quot;laptop insurance&quot;, &quot;training charges&quot;, or &quot;medical checkup vouchers&quot;</strong>, <strong>DO NOT PAY!</strong>
            </p>
            <p>
              Report them immediately with screenshots and employer name to{' '}
              <a href="mailto:hr@gojobsync.com" className="font-bold underline text-rose-600 dark:text-rose-400">
                hr@gojobsync.com
              </a>{' '}
              or call <strong className="text-slate-900 dark:text-white">+91 90030 96078</strong>. We will permanently blacklist the company and file criminal complaints where warranted.
            </p>
          </div>
        </section>
      </div>
    </LegalLayout>
  );
}

