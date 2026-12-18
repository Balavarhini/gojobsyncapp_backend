import React from 'react';
import type { Metadata } from 'next';
import LegalLayout from '@/components/legal/LegalLayout';
import Link from 'next/link';
import { RotateCcw, AlertCircle, CheckCircle, Clock, ShieldAlert } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy | GoJobSync',
  description: 'Official Cancellation, Technical Non-Delivery, and Refund Policy for GoJobSync digital recruitment services.',
};

export default function RefundPolicyPage() {
  return (
    <LegalLayout
      title="Cancellation & Refund Policy"
      subtitle="Clear and transparent rules governing digital service delivery, cancellations, and technical refund processing."
      lastUpdated="October 29, 2026"
    >
      <div className="space-y-8">
        {/* Intro Alert Box */}
        <div className="p-5 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-slate-800 dark:text-slate-200">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" size={20} />
            <div className="text-xs sm:text-sm leading-relaxed">
              <strong>Quick Summary:</strong> GoJobSync delivers instant digital recruitment privileges (job postings, candidate resume views, ATS tools, and job fair passes). Because digital resources and candidate databases are activated immediately upon payment capture, purchases are generally final and non-refundable, except in cases of technical failure or duplicate billing as specified below.
            </div>
          </div>
        </div>

        <section>
          <h2>1. Nature of Digital Services</h2>
          <p>
            GoJobSync (operating as TheJobSync / GoJobSync) provides SaaS recruitment software, instant job vacancy publication privileges, verified candidate database access, AI ATS hiring utilities, and digital entrance credentials for campus mega job fairs.
          </p>
          <p>
            Upon successful payment through our authorized payment gateway (Razorpay), our system instantly credits your account with vacancy quota credits, resumes download permissions, or entry pass barcodes. Therefore, digital services are deemed consumed upon electronic delivery.
          </p>
        </section>

        <section>
          <h2>2. Cancellation Policy — No Cancellation Once Activated</h2>
          <p>
            Once a subscription package (including <em>Hot Vacancy, Classified, Standard, Trial Pack</em>, or Job Fair Entry Passes) is purchased and active, it <strong>cannot be cancelled, paused, or transferred</strong> to another employer or candidate account.
          </p>
          <div className="my-4 p-4 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs sm:text-sm space-y-2">
            <p className="font-bold text-slate-900 dark:text-white">Ineligible Scenarios for Cancellation & Refund:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Change of mind after making payment or activating a subscription package.</li>
              <li>Hiring concluded early before exhausting allocated job posts or CV downloads.</li>
              <li>Unused quota credits (remaining job vacancies or resume downloads) at the end of the package validity period.</li>
              <li>Candidate dissatisfaction with interview performance or external recruitment outcomes.</li>
              <li>Account suspension or termination resulting from fraudulent job postings, spam, or violations of our Terms of Service.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2>3. Exceptions: Technical Non-Delivery & Duplicate Payments</h2>
          <p>
            We stand behind our technical platform. A refund or manual resolution will be granted under the following strictly defined conditions:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 not-prose my-6">
            <div className="p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10 space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                <CheckCircle size={18} />
                <span>Technical Non-Delivery</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                If your payment is successfully debited via Razorpay but package features/credits do not reflect on your dashboard within <strong>1 hour</strong>, our team will manually provision the service within <strong>24 hours</strong> of receiving your notification. If an irrecoverable technical bug prevents activation within <strong>48 hours</strong>, a <strong>100% full refund</strong> will be initiated immediately.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 dark:bg-indigo-500/10 space-y-2">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-sm">
                <RotateCcw size={18} />
                <span>Duplicate / Multiple Debits</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                If a temporary banking timeout, network lag, or double-click results in your card or UPI being debited more than once for a single order, the excess amount will be refunded in full without any deductions or penalties upon transaction verification.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2>4. Refund Processing Timeline</h2>
          <p>
            Approved refunds are credited directly back to the original source payment method used during checkout (Credit Card, Debit Card, Net Banking, or UPI) via Razorpay.
          </p>
          <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs sm:text-sm">
            <Clock size={20} className="text-amber-500 shrink-0" />
            <div>
              <strong>Processing Window:</strong> Once approved, the refund is processed by our billing team within <strong>24–48 hours</strong> and typically takes <strong>5 to 7 business working days</strong> to reflect in your bank account, depending on your card issuer or banking institution.
            </div>
          </div>
        </section>

        <section>
          <h2>5. How to Report a Billing Issue or Claim a Refund</h2>
          <p>
            To lodge a technical non-delivery claim or request a duplicate debit review, please contact our dedicated billing and grievance desk with the following details:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>Registered account email address (Employer or Candidate ID).</li>
            <li>
              <strong>Razorpay Payment ID</strong> (starts with <code>pay_...</code>) or Order ID (<code>order_...</code>).
            </li>
            <li>Transaction date, exact time, and amount debited (in INR).</li>
            <li>Screenshot of bank debit confirmation or payment gateway receipt.</li>
          </ol>

          <div className="my-6 p-6 rounded-2xl bg-slate-900 text-white dark:bg-[#161628] border border-slate-800 dark:border-white/10 space-y-3 not-prose">
            <h4 className="text-sm font-bold uppercase tracking-wider text-blue-400">Direct Refund Escalation Channels</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-slate-400">Billing & Support Email:</p>
                <a href="mailto:hr@gojobsync.com" className="font-bold text-white hover:underline">
                  hr@gojobsync.com
                </a>
              </div>
              <div>
                <p className="text-slate-400">Recruiter Helpline:</p>
                <a href="tel:9003096078" className="font-bold text-white hover:underline">
                  +91 90030 96078
                </a>{' '}
                <span className="text-slate-400">(Mon–Fri, 9:00 AM – 6:00 PM IST)</span>
              </div>
            </div>
          </div>
        </section>

        <section className="text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-200 dark:border-white/10">
          <p>
            <em>
              Note: This policy operates in accordance with applicable consumer protection and e-commerce rules. For terms regarding account usage, view our{' '}
              <Link href="/terms-and-conditions" className="text-blue-600 dark:text-blue-400 underline">
                Terms & Conditions
              </Link>{' '}
              and{' '}
              <Link href="/billing-policy" className="text-blue-600 dark:text-blue-400 underline">
                Subscription & Billing Policy
              </Link>.
            </em>
          </p>
        </section>
      </div>
    </LegalLayout>
  );
}

