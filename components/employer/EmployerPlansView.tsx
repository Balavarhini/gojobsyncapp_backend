'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  Layers,
  Check,
  CreditCard,
  Zap,
  CheckCircle2,
  FileText
} from 'lucide-react';

export default function EmployerPlansView({
  onActivatePlan,
  activePlanName,
  onOpenInvoices,
  dbPackages: initialDbPackages,
}: {
  onActivatePlan?: (planName: string, amount?: number, packageId?: string) => void;
  activePlanName?: string;
  onOpenInvoices?: () => void;
  dbPackages?: any[];
}) {
  const [activeTab, setActiveTab] = useState<'employers' | 'all'>('employers');
  const [currency, setCurrency] = useState<'INR' | 'USD' | 'AED'>('INR');
  const [activating, setActivating] = useState<string | null>(null);
  const [packages, setPackages] = useState<any[]>(initialDbPackages || []);

  useEffect(() => {
    fetch('/api/packages?type=company')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setPackages(data);
        }
      })
      .catch(err => console.error('Failed to load company packages:', err));
  }, []);

  useEffect(() => {
    if (Array.isArray(initialDbPackages) && initialDbPackages.length > 0) {
      setPackages(initialDbPackages);
    }
  }, [initialDbPackages]);

  const handleAction = async (title: string, amount?: number, packageId?: string) => {
    if (onActivatePlan) {
      setActivating(title);
      try {
        await onActivatePlan(title, amount, packageId);
      } finally {
        setActivating(null);
      }
    }
  };

  const getPrice = (inr: string, usd: string, aed: string) => {
    if (currency === 'INR') return inr;
    if (currency === 'USD') return usd;
    return aed;
  };

  const defaultJobPostingPlansRow1 = [
    {
      id: undefined,
      title: 'Hot Vacancy',
      popular: true,
      price: { inr: '₹1,350', usd: '$16', aed: 'AED 59' },
      inrNumeric: 1350,
      description: 'Maximum applicant velocity with broadcast scheduling and job boost.',
      features: [
        'Broadcast scheduling',
        '4 + 1 Job Posting/month (1 Free)',
        '100 CV views',
        'Unlimited candidate applies',
        'Instant Job Boost & high priority listing'
      ]
    },
    {
      id: undefined,
      title: 'Classified',
      popular: false,
      price: { inr: '₹850', usd: '$10', aed: 'AED 37' },
      inrNumeric: 850,
      description: 'Standard recruitment pack for regular active monthly hiring.',
      features: [
        'Broadcast scheduling',
        '3 + 1 Job Posting/month (1 Free)',
        '40 CV views',
        'Unlimited candidate applies',
        'Job boost listing'
      ]
    },
    {
      id: undefined,
      title: 'Standard',
      popular: false,
      price: { inr: '₹550', usd: '$7', aed: 'AED 24' },
      inrNumeric: 550,
      description: 'Budget-friendly plan for steady position hiring.',
      features: [
        'Broadcast scheduling',
        '1 + 1 Job Posting/month (1 Free)',
        'Unlimited candidate applies',
        'Standard portal listing',
        'Verified applicant badge'
      ]
    }
  ];

  const defaultJobPostingPlansRow2: Array<{ id: string | undefined; title: string; popular: boolean; price: { inr: string; usd: string; aed: string }; inrNumeric: number; description: string; features: string[]; }> = [];

  const mappedDbPackages = packages.map((p, idx) => {
    let userFeatures: string[] = [];
    try {
      const parsed = JSON.parse(p.features || '[]');
      userFeatures = parsed.filter((f: string) => !f.startsWith('__FEAT__:') && !f.startsWith('__FOCUS__:'));
    } catch {
      userFeatures = [];
    }
    if (userFeatures.length === 0) {
      userFeatures = [
        `${p.jobPosts || 1} Job Postings included`,
        `${p.resumeViews || 0} Candidate CV views`,
        `Valid for ${p.duration || 30} full days`,
        'Unlimited candidate applies',
        'Instant GST Tax Invoice'
      ];
    }
    return {
      id: p.id,
      title: p.name,
      popular: p.name.toLowerCase().includes('hot') || p.name.toLowerCase().includes('popular'),
      price: {
        inr: `₹${p.price.toLocaleString('en-IN')}`,
        usd: `$${Number((p.price / 85).toFixed(2))}`,
        aed: `AED ${Number((p.price / 23.14).toFixed(2))}`
      },
      inrNumeric: p.price,
      description: p.description || `${p.jobPosts || 1} job postings valid for ${p.duration || 30} days.`,
      features: userFeatures
    };
  });

  // Always keep old default plans (Standard, Classified, Hot Vacancy) unless overridden by DB with exact name
  const displayPlansRow1 = [
    ...defaultJobPostingPlansRow1.filter(def => !mappedDbPackages.some(dbP => dbP.title.toLowerCase().trim() === def.title.toLowerCase().trim())),
    ...mappedDbPackages
  ];

  // Old default Trial Pack (₹1) in Row 2
  const displayPlansRow2 = defaultJobPostingPlansRow2;

  return (
    <div className="space-y-6 animate-fade-in font-sans pb-12">
      {/* =========================================================================
          PAGE HEADER (Exact visual match to Employer Dashboard / Job Postings)
          ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Explore Plans
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Choose the right hiring package to post jobs, search candidates, and access verified resumes.
          </p>
        </div>

        {/* Currency Switcher */}
        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200/80 shadow-2xs self-start sm:self-auto">
          <span className="text-[11px] font-bold text-slate-400 px-2 uppercase tracking-wider">
            Currency:
          </span>
          <button
            type="button"
            onClick={() => setCurrency('INR')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              currency === 'INR'
                ? 'bg-[#4F46E5] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            INR (₹)
          </button>
          <button
            type="button"
            onClick={() => setCurrency('USD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              currency === 'USD'
                ? 'bg-[#4F46E5] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            USD ($)
          </button>
          <button
            type="button"
            onClick={() => setCurrency('AED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              currency === 'AED'
                ? 'bg-[#4F46E5] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            AED (د.إ)
          </button>
        </div>
      </div>

      {/* =========================================================================
          FILTER PILLS BAR (Exact match to "All Jobs (3) | Active (2) | Closed (1)")
          ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('employers')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'employers'
                ? 'bg-[#EEF2FF] text-[#4F46E5]'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Employer Plans ({displayPlansRow1.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'all'
                ? 'bg-[#EEF2FF] text-[#4F46E5]'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Packages
          </button>
        </div>

        {/* GST Billing Assurance Badge */}
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4F46E5] px-3 py-1 rounded-lg bg-[#EEF2FF]/80">
          <CheckCircle2 size={14} className="text-[#4F46E5]" />
          <span>GST Tax Invoices Generated Automatically</span>
        </div>
      </div>

      {/* =========================================================================
          MAIN PLANS GRID (Dynamic from Superadmin-ERP)
          ========================================================================= */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${displayPlansRow1.length >= 3 ? 'lg:grid-cols-3' : ''} gap-6 items-stretch pt-2`}>
        {displayPlansRow1.map((plan, idx) => (
          <div
            key={plan.id || idx}
            className={`relative bg-white rounded-2xl p-6 sm:p-7 flex flex-col transition-all duration-200 ${
              plan.popular
                ? 'border-2 border-[#4F46E5] shadow-lg md:-translate-y-1.5 ring-4 ring-[#4F46E5]/10'
                : 'border border-slate-200/80 shadow-2xs hover:shadow-md'
            }`}
          >
            {/* Active / Most Popular Badge */}
            {plan.popular && (
              <div className="absolute -top-3 left-6 bg-[#dcfce7] border border-green-200 text-[#15803d] text-[11px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider shadow-2xs flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#15803d]" />
                Most Popular
              </div>
            )}

            {/* Plan Header */}
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  {plan.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {plan.description}
                </p>
              </div>
            </div>

            {/* Price Row */}
            <div className="my-5 pb-4 border-b border-slate-100 flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                {getPrice(plan.price.inr, plan.price.usd, plan.price.aed)}
              </span>
              <span className="text-slate-400 font-semibold text-xs sm:text-sm">/ month</span>
            </div>

            {/* Features List */}
            <ul className="space-y-3 flex-1 mb-6 text-xs sm:text-sm text-slate-700">
              {plan.features.map((feature, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <div className="mt-0.5 w-5 h-5 rounded-full bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                    <Check size={12} strokeWidth={3} />
                  </div>
                  <span className="font-medium text-slate-800 leading-snug">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>

            {/* Action Button */}
            {onActivatePlan ? (
              <button
                type="button"
                disabled={activating === plan.title}
                onClick={() => handleAction(plan.title, plan.inrNumeric, plan.id)}
                className={`w-full py-3 rounded-xl font-bold text-center block text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                  activePlanName === plan.title
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hover:shadow active:scale-98'
                    : plan.popular
                    ? 'bg-[#4F46E5] hover:bg-[#4338CA] text-white shadow-sm hover:shadow active:scale-98'
                    : 'bg-[#EEF2FF] hover:bg-[#4F46E5] hover:text-white text-[#4F46E5] border border-indigo-200/80 active:scale-98'
                } ${activating === plan.title ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {activating === plan.title
                  ? 'Opening Razorpay...'
                  : activePlanName === plan.title
                  ? `Renew & Pay (₹${Math.round(plan.inrNumeric * 1.18 * 100) / 100})`
                  : `Pay ₹${Math.round(plan.inrNumeric * 1.18 * 100) / 100} & Activate`}
              </button>
            ) : (
              <Link
                href={`/employer/checkout?plan=${encodeURIComponent(plan.title)}&amount=${plan.inrNumeric}${plan.id ? `&packageId=${plan.id}` : ''}`}
                className={`w-full py-3 rounded-xl font-bold text-center block text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                  plan.popular
                    ? 'bg-[#4F46E5] hover:bg-[#4338CA] text-white shadow-sm hover:shadow active:scale-98'
                    : 'bg-[#EEF2FF] hover:bg-[#4F46E5] hover:text-white text-[#4F46E5] border border-indigo-200/80 active:scale-98'
                }`}
              >
                Get Started with {plan.title}
              </Link>
            )}
          </div>
        ))}
      </div>

      {/* =========================================================================
          TRIAL PACK CARD (Dynamic from Superadmin-ERP)
          ========================================================================= */}
      {displayPlansRow2.length > 0 && (
        <div className="max-w-xl mx-auto pt-2 space-y-4">
          {displayPlansRow2.map((plan, idx) => (
            <div
              key={plan.id || idx}
              className="bg-white rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-6 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all"
            >
              <div className="space-y-2 flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-bold">
                  <Zap size={12} className="text-[#4F46E5]" />
                  Introductory Pack
                </div>
                <h4 className="text-xl font-extrabold text-slate-900">
                  {plan.title}
                </h4>
                <p className="text-slate-500 text-xs">
                  {plan.description}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-slate-600 justify-center sm:justify-start">
                  {plan.features.map((f, i) => (
                    <span key={i} className="flex items-center gap-1">
                      <Check size={13} className="text-[#4F46E5]" strokeWidth={2.5} />
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-center sm:text-right shrink-0">
                <div className="text-3xl font-black text-slate-900 mb-3">
                  {getPrice(plan.price.inr, plan.price.usd, plan.price.aed)}
                </div>
                {onActivatePlan ? (
                  <button
                    type="button"
                    disabled={activating === plan.title}
                    onClick={() => handleAction(plan.title, plan.inrNumeric, plan.id)}
                    className={`px-6 py-2.5 font-bold rounded-xl text-xs sm:text-sm block shadow-sm transition-all cursor-pointer whitespace-nowrap active:scale-98 ${
                      activePlanName === plan.title
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-[#4F46E5] hover:bg-[#4338CA] text-white'
                    } ${activating === plan.title ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    {activating === plan.title
                      ? 'Opening Razorpay...'
                      : activePlanName === plan.title
                      ? `Renew & Pay (₹${Math.round(plan.inrNumeric * 1.18 * 100) / 100})`
                      : `Pay ₹${Math.round(plan.inrNumeric * 1.18 * 100) / 100} & Activate`}
                  </button>
                ) : (
                  <Link
                    href={`/employer/checkout?plan=${encodeURIComponent(plan.title)}&amount=${plan.inrNumeric}${plan.id ? `&packageId=${plan.id}` : ''}`}
                    className="px-6 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold rounded-xl text-xs sm:text-sm block shadow-sm transition-all cursor-pointer whitespace-nowrap active:scale-98"
                  >
                    Start Trial
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
