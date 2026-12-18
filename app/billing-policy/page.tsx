import React from 'react';
import type { Metadata } from 'next';
import LegalLayout from '@/components/legal/LegalLayout';
import Link from 'next/link';
import { CreditCard, Receipt, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Subscription & Billing Policy | GoJobSync',
  description: 'Pricing, payment methods, GST tax invoicing, plan validity, and quota usage rules for GoJobSync subscriptions.',
};

export default function BillingPolicyPage() {
  return (
    <LegalLayout
      title="Subscription & Billing Policy"
      subtitle="Transparent billing practices, quota rules, tax invoicing, and dispute procedures for employers."
      lastUpdated="October 29, 2026"
    >
      <div className="space-y-8">
        <section>
          <h2>1. Pricing, Currency &amp; Tax Structure</h2>
          <p>
            All recruitment plans displayed on our <Link href="/pricing" className="text-blue-600 dark:text-blue-400 font-bold underline">Pricing Page</Link> (including Hot Vacancy, Classified, Standard, and Enterprise tiers) are denominated in <strong>Indian Rupees (INR)</strong>.
          </p>
          <div className="p-4 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs sm:text-sm space-y-1">
            <p className="font-bold text-slate-900 dark:text-white">GST Invoicing (18%):</p>
            <p className="text-slate-600 dark:text-slate-300">
              Pursuant to the Goods and Services Tax Act of India, digital services are subject to <strong>18% GST</strong>. If your organization possesses a valid GSTIN, provide it during registration or checkout to receive an input tax credit (ITC) compliant B2B tax invoice.
            </p>
          </div>
        </section>

        <section>
          <h2>2. Plan Quotas, Validity &amp; Expiry</h2>
          <p>Each employer subscription package defines specific quota allocations:</p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li><strong>Job Posting Credits:</strong> Number of distinct vacancies that can be published during the validity window.</li>
            <li><strong>Candidate CV Downloads:</strong> Unlocked access to full contact details and resumes of verified candidates.</li>
            <li><strong>Validity Period:</strong> Active duration (e.g. 30 days, 90 days, or 365 days) from the exact timestamp of payment capture.</li>
          </ul>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <strong>Quota Rollover Rule:</strong> Unused job posting credits or remaining CV download quotas expire automatically upon plan expiry and do not roll over to future periods unless explicitly renewed prior to expiration under eligible annual enterprise plans.
          </p>
        </section>

        <section>
          <h2>3. Renewal Policy</h2>
          <p>
            GoJobSync does <strong>not</strong> implement unannounced or hidden automatic recurring charges without explicit merchant consent. Subscriptions are prepaid and non-renewing by default. When your validity nears expiration, an email notification with a manual top-up link is provided.
          </p>
        </section>

        <section>
          <h2>4. Invoicing &amp; Receipt Delivery</h2>
          <p>
            Upon successful checkout via Razorpay, a digital invoice containing:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>Unique Invoice Number (e.g. <code>CINV-MJF-...</code>)</li>
            <li>GoJobSync Corporate Information, GSTIN &amp; PAN</li>
            <li>Employer Company Name, Billing Address &amp; Buyer GSTIN</li>
            <li>Razorpay Transaction &amp; Order IDs</li>
          </ul>
          <p className="text-xs sm:text-sm">
            is generated instantly and emailed to the billing contact, as well as archived in your employer portal under <strong>Billing &amp; Invoices</strong>.
          </p>
        </section>

        <section>
          <h2>5. Billing Disputes &amp; Inquiries</h2>
          <p>
            If you identify an unexpected billing discrepancy or require invoice amendment (e.g. updating company GSTIN details within the same calendar month), please email:
          </p>
          <div className="p-4 rounded-xl bg-slate-900 text-white dark:bg-[#161628] text-xs space-y-1 not-prose">
            <p className="font-bold text-blue-400">
              Billing Desk:{' '}
              <a href="mailto:hr@gojobsync.com" className="text-white hover:underline">
                hr@gojobsync.com
              </a>
            </p>
            <p className="text-slate-300">Please include: Order ID, Invoice Number, Payment Date, and Company Name.</p>
          </div>
        </section>
      </div>
    </LegalLayout>
  );
}

