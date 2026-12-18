import React from 'react';
import type { Metadata } from 'next';
import LegalLayout from '@/components/legal/LegalLayout';
import Link from 'next/link';
import { AlertTriangle, ShieldAlert, CheckCircle2, Scale } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Disclaimer & Limitation of Liability | GoJobSync',
  description: 'Platform disclaimer regarding recruitment outcomes, interview guarantees, and limitation of legal liability.',
};

export default function DisclaimerPage() {
  return (
    <LegalLayout
      title="Disclaimer & Limitation of Liability"
      subtitle="Important legal notices regarding platform role, interview outcomes, and liability limitations."
      lastUpdated="October 29, 2026"
    >
      <div className="space-y-8">
        <section>
          <h2>1. Intermediary Role &amp; No Guarantee of Employment</h2>
          <p>
            GoJobSync functions exclusively as an online communications intermediary and recruitment software platform connecting candidates with corporate recruiters and educational institutions.
          </p>
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs sm:text-sm text-slate-800 dark:text-slate-200 my-4 space-y-1">
            <p className="font-bold text-slate-900 dark:text-white">Notice to Jobseekers:</p>
            <p>
              Unless explicitly contracted under an executive search agreement, GoJobSync does <strong>not guarantee job offers, scheduled interview callbacks, minimum salary thresholds, or specific career advancement</strong>. We do not act as an employer, recruiter agent, or placement guarantor.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs sm:text-sm text-slate-800 dark:text-slate-200 my-4 space-y-1">
            <p className="font-bold text-slate-900 dark:text-white">Notice to Corporate Employers:</p>
            <p>
              While GoJobSync implements verification checks, we do not independently vouch for the truthfulness, criminal history, medical fitness, or character references of job applicants. Employers are advised to conduct their own independent background verifications prior to issuing employment contracts.
            </p>
          </div>
        </section>

        <section>
          <h2>2. Third-Party Links &amp; External Services</h2>
          <p>
            The platform may contain links to external third-party websites (such as employer career portals, portfolio hosts, or assessment platforms). GoJobSync exercises no control over the content, privacy practices, or accuracy of external websites and disclaims any responsibility for their actions.
          </p>
        </section>

        <section>
          <h2>3. Limitation of Legal Liability</h2>
          <p>
            To the maximum extent permitted by applicable Indian law, TheJobSync / GoJobSync, its directors, officers, employees, and software engineers shall not be liable for any direct, indirect, incidental, punitive, or consequential damages resulting from:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>Any unauthorized access to or alteration of your profile, resume, or transmissions.</li>
            <li>Conduct, statements, or representations of any third-party employer, recruiter, or candidate.</li>
            <li>Temporary service interruptions, database maintenance, or payment gateway server timeouts.</li>
            <li>Financial loss arising from interactions with fraudulent recruiters who violate platform terms.</li>
          </ul>
        </section>

        <section>
          <h2>4. Maximum Aggregate Liability</h2>
          <p>
            In the event liability is established by a court of competent jurisdiction in Chennai, Tamil Nadu, GoJobSync&apos;s total aggregate liability arising out of or related to our services shall be strictly capped at the <strong>amount actually paid by you to GoJobSync in the preceding three (3) months</strong>, or <strong>₹1,000 INR</strong>, whichever is lower.
          </p>
        </section>
      </div>
    </LegalLayout>
  );
}

