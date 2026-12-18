'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Award, Star, Building2, User, Layers, Check } from 'lucide-react';
import Link from 'next/link';

export default function Pricing() {
  const [activeTab, setActiveTab] = useState('all');
  const [currency, setCurrency] = useState<'INR' | 'USD' | 'AED'>('INR');
  const [dbPackages, setDbPackages] = useState<any[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(true);

  useEffect(() => {
    fetch('/api/packages')
      .then(r => r.json())
      .then(d => {
        setDbPackages(Array.isArray(d) ? d : []);
        setLoadingPackages(false);
      })
      .catch(() => setLoadingPackages(false));
  }, []);

  const companyPackages = dbPackages.filter(p => p.packageType === 'company');
  const candidatePackages = dbPackages.filter(p => p.packageType === 'candidate');

  const getPrice = (inr: string, usd: string, aed: string) => {
    if (currency === 'INR') return inr;
    if (currency === 'USD') return usd;
    return aed;
  };

  const formatPrice = (price: number) => {
    if (currency === 'INR') return `₹${price.toLocaleString('en-IN')}`;
    if (currency === 'USD') {
      const usdPrice = price / 85;
      return `$${Number(usdPrice.toFixed(2))}`;
    }
    const aedPrice = price / 23.14;
    return `AED ${Number(aedPrice.toFixed(2))}`;
  };

  const jobPostingPlansRow1 = [
    {
      title: 'Hot Vacancy',
      popular: true,
      price: { inr: '₹1,350', usd: '$16', aed: 'AED 59' },
      features: [
        'Broadcast scheduling',
        '4 + 1 Job Posting/month (1 Free)',
        '100 CV views',
        'Unlimited applies',
        'Job boost'
      ]
    },
    {
      title: 'Classified',
      popular: false,
      price: { inr: '₹850', usd: '$10', aed: 'AED 37' },
      features: [
        'Broadcast scheduling',
        '3 + 1 Job Posting/month (1 Free)',
        '40 CV views',
        'Unlimited applies',
        'Job boost'
      ]
    },
    {
      title: 'Standard',
      popular: false,
      price: { inr: '₹1', usd: '$0.01', aed: 'AED 0.04' },
      features: [
        'Broadcast scheduling',
        '1 + 1 Job Posting/month (1 Free)',
        'Unlimited applies',
        'Job boost'
      ]
    }
  ];

  // Map DB company packages
  const mappedDbCompanyPackages = companyPackages.map((p, idx) => {
    let userFeatures: string[] = [];
    try {
      const parsed = JSON.parse(p.features || '[]');
      userFeatures = parsed.filter((f: string) => !f.startsWith('__FEAT__:') && !f.startsWith('__FOCUS__:'));
    } catch {
      userFeatures = [];
    }
    if (userFeatures.length === 0) {
      userFeatures = [
        `${p.jobPosts || 1} Job Posting/month`,
        `${p.resumeViews || 0} CV views`,
        `Valid ${p.duration || 30} days`,
        'Unlimited applies',
        'Broadcast scheduling'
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
      features: userFeatures
    };
  });

  const defaultRow1 = jobPostingPlansRow1.map(p => ({
    ...p,
    id: undefined,
    inrNumeric: Number(p.price.inr.replace(/[^0-9]/g, ''))
  }));

  // Always keep old default plans (Hot Vacancy, Classified, Standard), unless DB has a package with the exact same name.
  // And append all new company packages created by superadmin!
  const displayJobPostingPlansRow1 = [
    ...defaultRow1.filter(def => !mappedDbCompanyPackages.some(dbP => dbP.title.toLowerCase().trim() === def.title.toLowerCase().trim())),
    ...mappedDbCompanyPackages
  ];

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <section id="plans" className="py-24 bg-slate-50 dark:bg-[#0B0B14] relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-[#4F46E5]/5 dark:bg-[#6366F1]/10 blur-[140px] rounded-full pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-[#94A3B8] mb-6 font-medium">
            <span>Home</span>
            <span>/</span>
            <span className="text-[#4F46E5] dark:text-[#818CF8] font-bold">Explore Plans</span>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4F46E5]/10 border border-[#4F46E5]/20 text-[#4F46E5] dark:text-[#818CF8] text-xs font-bold tracking-wide uppercase mb-6">
            <Award size={14} />
            Transparent & Affordable Pricing
          </div>

          <h2 className="text-4xl md:text-5xl font-black text-[#03045E] dark:text-[#F8FAFC] mb-6 tracking-tight">
            Flexible Plans Built for Growth
          </h2>
          
          <p className="text-lg text-slate-600 dark:text-[#94A3B8] leading-relaxed mb-8">
            Whether you're an employer hiring high-velocity talent or a job seeker leveling up your career, we have the right package for you.
          </p>

          <div className="inline-flex p-1.5 bg-white dark:bg-[#12121E]/80 border border-slate-200 dark:border-white/[0.08] rounded-full shadow-sm mb-6 flex-wrap justify-center">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold transition-all ${
                activeTab === 'all'
                  ? 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-md'
                  : 'text-slate-600 dark:text-[#94A3B8] hover:text-[#4F46E5] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5'
              }`}
            >
              <Layers size={16} />
              All Plans
            </button>
            <button
              onClick={() => setActiveTab('employers')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold transition-all ${
                activeTab === 'employers'
                  ? 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-md'
                  : 'text-slate-600 dark:text-[#94A3B8] hover:text-[#4F46E5] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5'
              }`}
            >
              <Building2 size={16} />
              For Employers
            </button>
            <button
              onClick={() => setActiveTab('seekers')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold transition-all ${
                activeTab === 'seekers'
                  ? 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-md'
                  : 'text-slate-600 dark:text-[#94A3B8] hover:text-[#4F46E5] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5'
              }`}
            >
              <User size={16} />
              For Job Seekers
            </button>
          </div>
          
          <div className="flex justify-center mt-2">
             <div className="bg-white rounded-full p-1 flex border border-slate-200 shadow-sm">
                <button
                  onClick={() => setCurrency('USD')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${currency === 'USD' ? 'bg-[#4F46E5] text-white shadow-md' : 'text-slate-500 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-white/10'}`}
                >
                  USD ($)
                </button>
                <button
                  onClick={() => setCurrency('INR')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${currency === 'INR' ? 'bg-[#4F46E5] text-white shadow-md' : 'text-slate-500 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-white/10'}`}
                >
                  INR (₹)
                </button>
                <button
                  onClick={() => setCurrency('AED')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${currency === 'AED' ? 'bg-[#4F46E5] text-white shadow-md' : 'text-slate-500 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-white/10'}`}
                >
                  AED (د.إ)
                </button>
              </div>
          </div>
        </div>

        <div className="space-y-20">
          {/* ===== COMPANY PACKAGES ===== */}
          {(activeTab === 'all' || activeTab === 'employers') && (
            <div className="animate-in fade-in slide-in-from-bottom-10 duration-500">
              <div className="mb-10 text-center flex flex-col items-center">
                <div className="w-12 h-12 bg-[#4F46E5]/10 rounded-2xl flex items-center justify-center mb-3">
                  <Building2 size={24} className="text-[#4F46E5] dark:text-[#818CF8]" />
                </div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-[#03045E] dark:text-[#F8FAFC]">Employer Plans</h2>
              </div>
              
              <div className={`grid grid-cols-1 md:grid-cols-2 ${displayJobPostingPlansRow1.length >= 3 ? 'lg:grid-cols-3' : ''} gap-8 mb-8`}>
                {displayJobPostingPlansRow1.map((plan, idx) => (
                  <div 
                    key={plan.id || idx} 
                    className={`relative bg-white dark:bg-[#12121E]/80 backdrop-blur-md rounded-3xl p-8 flex flex-col transition-all duration-300 ${plan.popular ? 'border-2 border-[#6366F1] shadow-[0_10px_40px_rgba(99,102,241,0.25)] md:-translate-y-4 z-10' : 'border border-slate-200 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:shadow-xl hover:-translate-y-2'}`}
                  >
                    {plan.popular && (
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white text-[11px] font-bold px-5 py-1.5 rounded-full uppercase tracking-wider shadow-lg flex items-center gap-1.5 whitespace-nowrap">
                        <Star size={12} className="fill-white" /> Most Popular
                      </div>
                    )}
                    <h4 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] mb-2">{plan.title}</h4>
                    <div className="mb-8">
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-extrabold text-[#03045E] dark:text-[#818CF8]">
                          {getPrice(plan.price.inr, plan.price.usd, plan.price.aed)}
                        </span>
                        <span className="text-slate-500 font-medium">/mo</span>
                      </div>
                    </div>
                    <ul className="space-y-4 flex-1 mb-8">
                      {plan.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <div className="mt-0.5 bg-[#4F46E5]/10 p-1 rounded-full text-[#4F46E5] dark:text-[#818CF8]">
                            <Check size={12} strokeWidth={4} />
                          </div>
                          <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/employer/checkout?plan=${encodeURIComponent(plan.title)}&amount=${plan.inrNumeric}${plan.id ? `&packageId=${plan.id}` : ''}`} 
                      className={`w-full py-3.5 rounded-xl font-bold text-center block transition-all duration-300 ${plan.popular ? 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-lg hover:shadow-xl hover:scale-[1.02]' : 'bg-[#4F46E5]/10 text-[#4F46E5] dark:text-[#818CF8] hover:bg-[#4F46E5] hover:text-white border border-[#4F46E5]/20'}`}>
                      Get Started
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== CANDIDATE PACKAGES ===== */}
          {(activeTab === 'all' || activeTab === 'seekers') && (
            <div className={`animate-in fade-in slide-in-from-bottom-10 duration-500 ${activeTab === 'all' ? 'pt-16 border-t border-slate-200 dark:border-white/[0.08]' : ''}`}>
              <div className="mb-10 text-center flex flex-col items-center">
                <div className="w-12 h-12 bg-[#4F46E5]/10 rounded-2xl flex items-center justify-center mb-3">
                  <User size={24} className="text-[#4F46E5] dark:text-[#818CF8]" />
                </div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">Job Seeker Plans</h2>
              </div>

              {loadingPackages ? (
                <div className="flex justify-center p-12">
                  <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : candidatePackages.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {candidatePackages.map((pkg, idx) => {
                    let features: string[] = [];
                    try { features = JSON.parse(pkg.features || '[]'); } catch { features = []; }
                    return (
                      <div 
                        key={pkg.id} 
                        className="relative bg-white dark:bg-[#12121E]/80 backdrop-blur-md rounded-3xl p-8 flex flex-col border border-slate-200 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-[#4F46E5]/40 dark:hover:border-white/20 hover:shadow-xl transition-all duration-300 hover:-translate-y-2"
                      >
                        <h4 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] mb-2">{pkg.name}</h4>
                        <div className="mb-8">
                          <div className="flex items-baseline gap-1">
                            <span className="text-4xl font-extrabold text-[#03045E] dark:text-[#818CF8]">
                              {formatPrice(pkg.price)}
                            </span>
                          </div>
                        </div>
                        <ul className="space-y-4 flex-1 mb-8 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                          {pkg.candidateViews > 0 && (
                            <li className="flex items-start gap-3">
                              <div className="mt-0.5 bg-green-100 dark:bg-emerald-500/20 p-1 rounded-full text-green-600 dark:text-emerald-400">
                                <Check size={12} strokeWidth={4} />
                              </div>
                              <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">{pkg.candidateViews} Company Contacts</span>
                            </li>
                          )}
                          {features.map((f, i) => {
                            if (f.startsWith("__FOCUS__:txt")) return null;
                            if (f.startsWith("__FOCUS__:dynamic_resume") || f.startsWith("__FEAT__:dynamic_resume")) return <li key={i} className="flex items-start gap-3"><div className="mt-0.5 bg-blue-100 dark:bg-[#4F46E5]/20 p-1 rounded-full text-[#4F46E5] dark:text-[#818CF8]"><Check size={12} strokeWidth={4} /></div><span className="text-blue-700 dark:text-[#A5B4FC] text-sm font-bold">Dynamic Resume Builder</span></li>;
                            if (f.startsWith("__FOCUS__:portfolio") || f.startsWith("__FEAT__:portfolio")) return <li key={i} className="flex items-start gap-3"><div className="mt-0.5 bg-blue-100 dark:bg-[#4F46E5]/20 p-1 rounded-full text-[#4F46E5] dark:text-[#818CF8]"><Check size={12} strokeWidth={4} /></div><span className="text-blue-700 dark:text-[#A5B4FC] text-sm font-bold">Portfolio Generator</span></li>;
                            if (f.startsWith("__FOCUS__:ai_mock_interview") || f.startsWith("__FEAT__:ai_mock_interview")) return <li key={i} className="flex items-start gap-3"><div className="mt-0.5 bg-blue-100 dark:bg-[#4F46E5]/20 p-1 rounded-full text-[#4F46E5] dark:text-[#818CF8]"><Check size={12} strokeWidth={4} /></div><span className="text-blue-700 dark:text-[#A5B4FC] text-sm font-bold">AI Mock Interview</span></li>;
                            if (f.startsWith("__FOCUS__:all")) return <li key={i} className="flex items-start gap-3"><div className="mt-0.5 bg-[#4F46E5]/10 p-1 rounded-full text-[#4F46E5]"><Check size={12} strokeWidth={4} /></div><span className="text-[#4F46E5] dark:text-[#818CF8] text-sm font-bold">Full Bundle Included</span></li>;
                            if (f.startsWith("__FOCUS__:general")) return null;
                            if (f.startsWith("__FEAT__:") || f.startsWith("__FOCUS__:txt")) return null;
                            return (
                              <li key={i} className="flex items-start gap-3">
                                <div className="mt-0.5 bg-slate-100 dark:bg-white/5 p-1 rounded-full text-slate-500 dark:text-slate-400">
                                  <Check size={12} strokeWidth={4} />
                                </div>
                                <span className="text-slate-600 dark:text-slate-400 text-sm font-medium">{f}</span>
                              </li>
                            );
                          })}
                        </ul>
                        <Link href={`/careers/login?redirect=package&packageId=${pkg.id}&plan=${encodeURIComponent(pkg.name)}&amount=${pkg.price}`} 
                          className="w-full py-3.5 rounded-xl font-bold text-center block bg-gradient-to-r from-[#4F46E5] to-[#6366F1] hover:opacity-95 text-white shadow-lg shadow-indigo-900/30 transition-all duration-300 hover:scale-[1.02]">
                          Upgrade Career
                        </Link>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-10 text-slate-500">No candidate plans currently available.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
