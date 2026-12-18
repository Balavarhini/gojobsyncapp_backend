import React from 'react';
import type { Metadata } from 'next';
import LegalLayout from '@/components/legal/LegalLayout';
import Link from 'next/link';
import { Cookie, ShieldCheck, Settings, CheckCircle2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Cookie Policy | GoJobSync',
  description: 'Details on how GoJobSync uses essential session cookies and telemetry to secure user logins and optimize performance.',
};

export default function CookiePolicyPage() {
  return (
    <LegalLayout
      title="Cookie Policy"
      subtitle="How GoJobSync uses cookies and local browser storage to keep you authenticated and secure."
      lastUpdated="October 29, 2026"
    >
      <div className="space-y-8">
        <section>
          <h2>1. What Are Cookies?</h2>
          <p>
            Cookies are small cryptographic text files placed on your device (computer, tablet, or smartphone) when you navigate websites. They allow web platforms to remember your authentication state, security tokens, and user preferences across browsing sessions.
          </p>
        </section>

        <section>
          <h2>2. How GoJobSync Uses Cookies</h2>
          <p>GoJobSync employs cookies strictly for functional and security purposes:</p>

          <div className="space-y-3 not-prose my-6 text-xs sm:text-sm">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 space-y-1">
              <div className="flex items-center gap-2 font-bold text-blue-600 dark:text-blue-400">
                <ShieldCheck size={16} />
                <span>Strictly Essential &amp; Authentication Cookies</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Required for employer and candidate sign-in persistence, CSRF security token validation, and session isolation. The portal cannot function securely without these cookies.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 space-y-1">
              <div className="flex items-center gap-2 font-bold text-purple-600 dark:text-purple-400">
                <Settings size={16} />
                <span>Preference &amp; UI State Storage</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Remembers your portal theme preference (Light or Dark mode), recent job filters, and collapsed navigation sidebar states.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 space-y-1">
              <div className="flex items-center gap-2 font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={16} />
                <span>Anonymized Performance Telemetry</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Monitors page load speeds, server latency, and error rates via Vercel Speed Insights without tracking your personal identity or browsing history outside GoJobSync.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2>3. Third-Party Advertising Cookies</h2>
          <p>
            GoJobSync does <strong>not</strong> install intrusive third-party cross-site behavioral tracking cookies, ad retargeting pixels, or data-broker trackers. Your browsing data remains private to our recruitment platform.
          </p>
        </section>

        <section>
          <h2>4. Managing and Disabling Cookies</h2>
          <p>
            Most modern web browsers allow you to view, delete, or block cookies through their settings menu (Chrome, Edge, Firefox, Safari).
          </p>
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
            <strong>Important Notice:</strong> If you choose to disable all cookies in your browser, you will not be able to log in to your employer dashboard, candidate account, or access paid recruitment features.
          </div>
        </section>
      </div>
    </LegalLayout>
  );
}

