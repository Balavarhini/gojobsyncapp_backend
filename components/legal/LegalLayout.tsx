'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { generateCompletePoliciesPdf } from '@/lib/generatePoliciesPdf';
import {
  ShieldCheck,
  FileText,
  RotateCcw,
  UserCheck,
  Building2,
  CreditCard,
  Cookie,
  Scale,
  AlertTriangle,
  Mail,
  Phone,
  MapPin,
  ChevronRight,
  Printer,
  Download,
  FileDown,
  Loader2,
  ExternalLink,
} from 'lucide-react';

export interface PolicyNav {
  title: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tag?: string;
  badgeColor?: string;
}

export const LEGAL_POLICIES: PolicyNav[] = [
  {
    title: 'Cancellation & Refund',
    href: '/refund-policy',
    icon: RotateCcw,
    tag: 'Payments',
    badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  {
    title: 'Privacy Policy',
    href: '/privacy-policy',
    icon: ShieldCheck,
    tag: 'Data',
    badgeColor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  },
  {
    title: 'Terms & Conditions',
    href: '/terms-and-conditions',
    icon: FileText,
    tag: 'General',
    badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  },
  {
    title: 'Candidate Terms of Use',
    href: '/candidate-terms',
    icon: UserCheck,
    tag: 'Jobseekers',
    badgeColor: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  },
  {
    title: 'Employer & Job Posting',
    href: '/employer-policy',
    icon: Building2,
    tag: 'Recruiters',
    badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  {
    title: 'Subscription & Billing',
    href: '/billing-policy',
    icon: CreditCard,
    tag: 'Invoicing',
    badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  },
  {
    title: 'Cookie Policy',
    href: '/cookie-policy',
    icon: Cookie,
    tag: 'Telemetry',
    badgeColor: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  },
  {
    title: 'Grievance Redressal',
    href: '/grievance-policy',
    icon: Scale,
    tag: 'IT Rules',
    badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  },
  {
    title: 'Disclaimer & Liability',
    href: '/disclaimer',
    icon: AlertTriangle,
    tag: 'Legal Notice',
    badgeColor: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
  },
];

interface LegalLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  lastUpdated?: string;
}

export default function LegalLayout({
  children,
  title,
  subtitle,
  lastUpdated = 'October 29, 2026',
}: LegalLayoutProps) {
  const pathname = usePathname();
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadingSingle, setDownloadingSingle] = useState(false);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleDownloadAll = async () => {
    try {
      setDownloadingAll(true);
      await generateCompletePoliciesPdf();
    } catch (err) {
      console.error('Failed to generate complete policies PDF:', err);
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleDownloadSingle = async () => {
    try {
      setDownloadingSingle(true);
      await generateCompletePoliciesPdf(title);
    } catch (err) {
      console.error('Failed to generate policy PDF:', err);
    } finally {
      setDownloadingSingle(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50 dark:bg-[#0B0B14] text-slate-800 dark:text-slate-100 font-sans transition-colors duration-300">
      <Navbar />

      {/* Hero Header */}
      <section className="relative pt-36 sm:pt-36 pb-10 sm:pb-14 bg-gradient-to-b from-[#03045E]/10 via-transparent to-transparent dark:from-[#1E1B4B]/20 border-b border-slate-200/80 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-4">
            <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
              Home
            </Link>
            <ChevronRight size={13} className="text-slate-400 shrink-0" />
            <span className="text-slate-400">Legal &amp; Transparency</span>
            <ChevronRight size={13} className="text-slate-400 shrink-0" />
            <span className="text-blue-600 dark:text-blue-400 font-bold">{title}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-black uppercase tracking-wider mb-3">
                <ShieldCheck size={14} />
                <span>GoJobSync Official Policy</span>
              </div>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                {title}
              </h1>
              <p className="mt-2 text-sm sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl">
                {subtitle}
              </p>
            </div>

            {/* Quick Actions & Meta */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#161628] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 shadow-sm">
                Last Updated: <strong className="text-slate-900 dark:text-white">{lastUpdated}</strong>
              </div>

              {/* Download This Policy Button */}
              <button
                type="button"
                onClick={handleDownloadSingle}
                disabled={downloadingSingle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#161628] dark:hover:bg-[#1F1F38] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm transition cursor-pointer disabled:opacity-75"
                title="Download this current policy document as PDF"
              >
                {downloadingSingle ? (
                  <Loader2 size={14} className="animate-spin text-blue-600" />
                ) : (
                  <Download size={14} className="text-blue-600 dark:text-blue-400" />
                )}
                <span>Download Policy PDF</span>
              </button>

              {/* Download All in One PDF Button */}
              <button
                type="button"
                onClick={handleDownloadAll}
                disabled={downloadingAll}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md shadow-blue-600/25 transition cursor-pointer disabled:opacity-75"
                title="Download all 9 policies and documents bundled into one PDF"
              >
                {downloadingAll ? (
                  <Loader2 size={14} className="animate-spin text-white" />
                ) : (
                  <FileDown size={14} className="text-white" />
                )}
                <span>Download All in 1 PDF</span>
              </button>

              {/* Print Button */}
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#161628] dark:hover:bg-[#1F1F38] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm transition cursor-pointer"
                title="Print this page"
              >
                <Printer size={14} />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left: Sticky Sidebar on Desktop, Normal Flow on Mobile */}
          <aside className="lg:col-span-4 lg:sticky lg:top-32 space-y-6 min-w-0">
            
            {/* Download Master Pack Banner */}
            <div className="bg-gradient-to-br from-[#03045E] via-[#0077B6] to-[#0096C7] text-white rounded-2xl p-5 shadow-lg shadow-blue-900/20 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                  <FileDown size={18} className="text-white" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-sky-200">
                  Consolidated Document
                </span>
              </div>
              <h4 className="text-sm font-black text-white leading-snug">
                Complete Policies &amp; Legal Manual
              </h4>
              <p className="text-xs text-sky-100/90 leading-relaxed font-medium">
                Download all 9 official GoJobSync policies, terms, refund rules, and grievance procedures in a single comprehensive PDF document.
              </p>
              <button
                type="button"
                onClick={handleDownloadAll}
                disabled={downloadingAll}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-[#03045E] font-black text-xs shadow-md transition cursor-pointer disabled:opacity-80"
              >
                {downloadingAll ? (
                  <>
                    <Loader2 size={15} className="animate-spin text-[#03045E]" />
                    <span>Generating Complete PDF...</span>
                  </>
                ) : (
                  <>
                    <Download size={15} className="text-[#03045E]" />
                    <span>Download All in One PDF</span>
                  </>
                )}
              </button>
            </div>

            {/* Policy List Nav */}
            <div className="bg-white dark:bg-[#12121E] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-sm">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-400 mb-3 px-2">
                All Website Policies
              </h3>
              <nav className="space-y-1">
                {LEGAL_POLICIES.map((p) => {
                  const Icon = p.icon;
                  const isActive = pathname === p.href;
                  return (
                    <Link
                      key={p.href}
                      href={p.href}
                      className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          size={16}
                          className={isActive ? 'text-white' : 'text-slate-400'}
                        />
                        <span className="truncate">{p.title}</span>
                      </div>
                      {p.tag && (
                        <span
                          className={`shrink-0 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md border ${
                            isActive
                              ? 'bg-white/20 text-white border-white/30'
                              : p.badgeColor
                          }`}
                        >
                          {p.tag}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Quick Contact Box */}
            <div className="bg-gradient-to-br from-blue-500/5 to-indigo-500/10 dark:from-[#18182E] dark:to-[#12121E] rounded-2xl p-5 border border-blue-500/20 dark:border-white/10 shadow-sm space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Official Help &amp; Redressal
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                Questions or concerns regarding our policies, refunds, or data rights? Reach our compliance desk directly:
              </p>
              <div className="space-y-2 pt-1 text-xs">
                <a
                  href="mailto:hr@gojobsync.com"
                  className="flex items-center gap-2 font-bold text-slate-800 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition"
                >
                  <Mail size={14} className="text-blue-500 shrink-0" />
                  <span>hr@gojobsync.com</span>
                </a>
                <a
                  href="tel:9003096078"
                  className="flex items-center gap-2 font-bold text-slate-800 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition"
                >
                  <Phone size={14} className="text-emerald-500 shrink-0" />
                  <span>+91 90030 96078 (Mon–Fri, 9am–6pm IST)</span>
                </a>
                <div className="flex items-start gap-2 text-slate-600 dark:text-slate-400">
                  <MapPin size={14} className="text-rose-500 shrink-0 mt-0.5" />
                  <span>Dubai Creek Tower, UAE &amp; Chennai, India</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right: Policy Document Reader */}
          <main className="lg:col-span-8 min-w-0 w-full bg-white dark:bg-[#12121E] rounded-3xl p-5 sm:p-10 border border-slate-200/80 dark:border-white/10 shadow-sm">
            <article className="prose prose-slate dark:prose-invert max-w-none break-words [overflow-wrap:anywhere] prose-headings:font-black prose-h2:text-xl sm:prose-h2:text-2xl prose-h2:border-b prose-h2:border-slate-100 dark:prose-h2:border-white/10 prose-h2:pb-3 prose-h3:text-base sm:prose-h3:text-lg prose-p:text-slate-600 dark:prose-p:text-slate-300 prose-p:leading-relaxed prose-li:text-slate-600 dark:prose-li:text-slate-300">
              {children}
            </article>

            {/* Document Footer Signoff */}
            <div className="mt-10 sm:mt-12 pt-6 border-t border-slate-100 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
              <p className="text-center sm:text-left">© 2026 GoJobSync / TheJobSync. All rights reserved.</p>
              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-3 gap-y-2">
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  className="text-blue-600 dark:text-blue-400 font-bold hover:underline cursor-pointer"
                >
                  Download All Policies (PDF)
                </button>
                <span>•</span>
                <Link href="/terms-and-conditions" className="hover:underline">
                  Terms
                </Link>
                <span>•</span>
                <Link href="/privacy-policy" className="hover:underline">
                  Privacy
                </Link>
                <span>•</span>
                <Link href="/refund-policy" className="hover:underline">
                  Refunds
                </Link>
              </div>
            </div>
          </main>
        </div>
      </section>

      <Footer />
    </div>
  );
}
