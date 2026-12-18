'use client';
import Link from 'next/link';
import { Check, Building2, User, Loader2, Star, ArrowRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Footer from '@/components/landing/Footer';
import Navbar from '@/components/landing/Navbar';

export default function PricingPage() {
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

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants: any = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0B0B14] font-sans overflow-x-clip transition-colors duration-300 relative z-0">
      {/* Background Glowing Orbs */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-[#4F46E5]/15 rounded-full blur-[140px] -z-10 mix-blend-multiply dark:mix-blend-screen pointer-events-none animate-pulse duration-1000"></div>
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-purple-500/15 rounded-full blur-[120px] -z-10 mix-blend-multiply dark:mix-blend-screen pointer-events-none"></div>

      <Navbar />

      <div className="pt-20">
        <div className="bg-gradient-to-r from-[#03045E] to-[#2563EB] py-12 text-white flex flex-col justify-center items-center gap-6 transition-colors duration-300 relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] opacity-20"></div>
          
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-extrabold text-3xl md:text-5xl text-white text-center tracking-tight relative z-10"
          >
            Simple, Transparent Pricing
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-blue-200 max-w-xl text-center relative z-10"
          >
            No hidden fees. Choose the perfect plan for your hiring needs or career growth.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-white/10 backdrop-blur-md rounded-full p-1.5 flex mt-4 border border-white/20 relative z-10 shadow-xl"
          >
            <button
              onClick={() => setCurrency('USD')}
              className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 ${currency === 'USD' ? 'bg-white text-[#03045E] shadow-md scale-105' : 'text-white hover:bg-white/20'}`}
            >
              USD ($)
            </button>
            <button
              onClick={() => setCurrency('INR')}
              className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 ${currency === 'INR' ? 'bg-white text-[#03045E] shadow-md scale-105' : 'text-white hover:bg-white/20'}`}
            >
              INR (₹)
            </button>
            <button
              onClick={() => setCurrency('AED')}
              className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 ${currency === 'AED' ? 'bg-white text-[#03045E] shadow-md scale-105' : 'text-white hover:bg-white/20'}`}
            >
              AED (د.إ)
            </button>
          </motion.div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-24">

          {/* ===== COMPANY PACKAGES ===== */}
          <section id="job_posting">
            <div className="mb-12 text-center flex flex-col items-center">
              <div className="w-14 h-14 bg-blue-100 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center mb-4 shadow-inner">
                <Building2 size={28} className="text-[#2563EB] dark:text-[#60A5FA]" />
              </div>
              <h3 className="text-[#2563EB] dark:text-[#60A5FA] font-bold text-sm tracking-[0.2em] uppercase mb-2">For Employers</h3>
              <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">Job Posting Plans</h2>
            </div>

            <motion.div 
              variants={containerVariants}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-100px" }}
              className={`grid grid-cols-1 md:grid-cols-2 ${displayJobPostingPlansRow1.length >= 3 ? 'lg:grid-cols-3' : ''} gap-8 mb-8`}
            >
              {displayJobPostingPlansRow1.map((plan, idx) => (
                <motion.div 
                  key={plan.id || idx} 
                  variants={itemVariants}
                  whileHover={{ y: -8, transition: { duration: 0.2 } }}
                  className={`relative bg-white/70 dark:bg-slate-900/50 backdrop-blur-xl rounded-3xl p-8 flex flex-col transition-all duration-300 ${plan.popular ? 'border-2 border-[#60A5FA] shadow-[0_0_40px_rgba(0,180,216,0.15)] scale-105 z-10' : 'border border-slate-200 dark:border-white/10 hover:shadow-xl'}`}
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#2563EB] to-[#60A5FA] text-white text-[11px] font-bold px-5 py-1.5 rounded-full uppercase tracking-wider shadow-lg flex items-center gap-1.5">
                      <Star size={12} className="fill-white" /> Most Popular
                    </div>
                  )}
                  <h4 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] mb-2">{plan.title}</h4>
                  <div className="mb-8">
                    <div className="flex items-baseline gap-1">
                      <span className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-[#03045E] to-[#60A5FA] dark:from-[#60A5FA] dark:to-blue-200">
                        {getPrice(plan.price.inr, plan.price.usd, plan.price.aed)}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-medium">/mo</span>
                    </div>
                    <p className="text-slate-400 text-xs mt-2 font-medium">+ 18% GST • Valid 30 days</p>
                  </div>
                  <ul className="space-y-4 flex-1 mb-8">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <div className="mt-0.5 bg-green-100 dark:bg-green-900/30 p-1 rounded-full text-green-600 dark:text-green-400">
                          <Check size={12} strokeWidth={4} />
                        </div>
                        <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={`/employer/checkout?plan=${encodeURIComponent(plan.title)}&amount=${plan.inrNumeric}${plan.id ? `&packageId=${plan.id}` : ''}`} 
                    className={`w-full py-4 rounded-xl font-bold text-center block transition-all duration-300 ${plan.popular ? 'bg-gradient-to-r from-[#03045E] to-[#2563EB] hover:from-[#023E8A] hover:to-[#03045E] text-white shadow-lg shadow-blue-900/20' : 'bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-900 dark:text-[#F8FAFC]'}`}>
                    Get Started
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </section>

          {/* ===== CANDIDATE PACKAGES ===== */}
          <section id="resume_access" className="pt-12 border-t border-slate-200/50 dark:border-slate-800/50">
            <div className="mb-12 text-center flex flex-col items-center">
              <div className="w-14 h-14 bg-purple-100 dark:bg-purple-900/30 rounded-2xl flex items-center justify-center mb-4 shadow-inner">
                <User size={28} className="text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="text-purple-600 dark:text-purple-400 font-bold text-sm tracking-[0.2em] uppercase mb-2">For Job Seekers</h3>
              <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">Premium Career Plans</h2>
            </div>

            {candidatePackages.length > 0 && (
              <motion.div 
                variants={containerVariants}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-100px" }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              >
                {candidatePackages.map((pkg, idx) => {
                  let features: string[] = [];
                  try { features = JSON.parse(pkg.features || '[]'); } catch { features = []; }
                  return (
                    <motion.div 
                      key={pkg.id} 
                      variants={itemVariants}
                      whileHover={{ y: -8 }}
                      className="relative bg-white/70 dark:bg-slate-900/50 backdrop-blur-xl rounded-3xl p-8 flex flex-col border border-slate-200 dark:border-white/10 hover:border-purple-300 dark:hover:border-purple-500/50 hover:shadow-[0_20px_40px_-15px_rgba(168,85,247,0.15)] transition-all duration-300"
                    >
                      <h4 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] mb-2">{pkg.name}</h4>
                      <div className="mb-8">
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-purple-600 to-fuchsia-500">
                            {formatPrice(pkg.price)}
                          </span>
                        </div>
                        <p className="text-slate-400 text-xs mt-2 font-medium">
                          {pkg.gstRate > 0 ? `+ ${pkg.gstRate}% GST` : 'Inclusive of GST'} • Valid {pkg.duration} days
                        </p>
                      </div>
                      <ul className="space-y-4 flex-1 mb-8 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                        {pkg.candidateViews > 0 && (
                          <li className="flex items-start gap-3">
                            <div className="mt-0.5 bg-green-100 dark:bg-green-900/30 p-1 rounded-full text-green-600 dark:text-green-400">
                              <Check size={12} strokeWidth={4} />
                            </div>
                            <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">{pkg.candidateViews} Company Contacts</span>
                          </li>
                        )}
                        {features.map((f, i) => {
                          if (f.startsWith("__FOCUS__:txt")) return null;
                          if (f.startsWith("__FOCUS__:dynamic_resume") || f.startsWith("__FEAT__:dynamic_resume")) return <li key={i} className="flex items-start gap-3"><div className="mt-0.5 bg-blue-100 dark:bg-blue-900/30 p-1 rounded-full text-blue-600 dark:text-blue-400"><Check size={12} strokeWidth={4} /></div><span className="text-blue-700 dark:text-blue-300 text-sm font-bold">Dynamic Resume Builder</span></li>;
                          if (f.startsWith("__FOCUS__:portfolio") || f.startsWith("__FEAT__:portfolio")) return <li key={i} className="flex items-start gap-3"><div className="mt-0.5 bg-blue-100 dark:bg-blue-900/30 p-1 rounded-full text-blue-600 dark:text-blue-400"><Check size={12} strokeWidth={4} /></div><span className="text-blue-700 dark:text-blue-300 text-sm font-bold">Portfolio Generator</span></li>;
                          if (f.startsWith("__FOCUS__:ai_mock_interview") || f.startsWith("__FEAT__:ai_mock_interview")) return <li key={i} className="flex items-start gap-3"><div className="mt-0.5 bg-blue-100 dark:bg-blue-900/30 p-1 rounded-full text-blue-600 dark:text-blue-400"><Check size={12} strokeWidth={4} /></div><span className="text-blue-700 dark:text-blue-300 text-sm font-bold">AI Mock Interview</span></li>;
                          if (f.startsWith("__FOCUS__:all")) return <li key={i} className="flex items-start gap-3"><div className="mt-0.5 bg-purple-100 dark:bg-purple-900/30 p-1 rounded-full text-purple-600 dark:text-purple-400"><Check size={12} strokeWidth={4} /></div><span className="text-purple-700 dark:text-purple-400 text-sm font-bold">Full Bundle Included</span></li>;
                          if (f.startsWith("__FOCUS__:general")) return null;
                          if (f.startsWith("__FEAT__:") || f.startsWith("__FOCUS__:txt")) return null;
                          return (
                            <li key={i} className="flex items-start gap-3">
                              <div className="mt-0.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-full text-slate-500 dark:text-slate-400">
                                <Check size={12} strokeWidth={4} />
                              </div>
                              <span className="text-slate-600 dark:text-slate-400 text-sm font-medium">{f}</span>
                            </li>
                          );
                        })}
                      </ul>
                      <Link href={`/careers/login?redirect=package&packageId=${pkg.id}&plan=${encodeURIComponent(pkg.name)}`} 
                        className="w-full py-4 rounded-xl font-bold text-center block bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 text-white shadow-lg shadow-purple-900/20 transition-all duration-300">
                        Upgrade Career
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </section>

          {/* CTA */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative rounded-3xl p-10 md:p-16 text-center text-white overflow-hidden shadow-2xl"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[#03045E] to-[#0a1f44] -z-20"></div>
            <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-30 -z-10 mix-blend-overlay"></div>
            
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4">Need a Custom Enterprise Plan?</h2>
            <p className="text-blue-200 mb-10 max-w-2xl mx-auto text-lg">Contact our sales team for bulk hiring credits, custom ATS integrations, or tailored enterprise packages.</p>
            <Link href="/contact" className="inline-flex items-center gap-2 bg-white text-[#0a1f44] px-10 py-4 rounded-full font-bold hover:bg-slate-100 hover:scale-105 transition-all shadow-xl shadow-black/20">
              Contact Sales <ArrowRight size={18} className="text-[#60A5FA]" />
            </Link>
          </motion.div>

        </div>
      </div>

      <Footer />
    </main>
  );
}
