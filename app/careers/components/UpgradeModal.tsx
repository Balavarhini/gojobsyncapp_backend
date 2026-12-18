'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Lock, Check, Zap, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function UpgradeModal({
  isOpen,
  onClose,
  lockedFeatureName = 'Feature',
}: {
  isOpen: boolean;
  onClose: () => void;
  lockedFeatureName?: string;
}) {
  const router = useRouter();
  const [candidatePackages, setCandidatePackages] = useState<any[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (isOpen && candidatePackages.length === 0) {
      fetch('/api/packages')
        .then(r => r.json())
        .then(d => {
          if (Array.isArray(d)) {
            setCandidatePackages(d.filter((p: any) => p.packageType === 'candidate' && p.isActive));
          }
        })
        .catch(console.error);
    }
  }, [isOpen, candidatePackages.length]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-br from-[#2563EB]/10 to-[#60A5FA]/10 dark:from-[#2563EB]/15 dark:to-[#60A5FA]/15 pointer-events-none" />
            
            <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full bg-white/50 dark:bg-black/20 hover:bg-white dark:hover:bg-black/40 backdrop-blur-md transition-colors z-10 text-slate-500 dark:text-slate-400">
              <X size={20} />
            </button>

            <div className="relative p-8 pt-12 flex flex-col items-center text-center overflow-y-auto flex-1 custom-scrollbar">
              <div className="w-16 h-16 bg-gradient-to-br from-[#2563EB] to-[#60A5FA] rounded-2xl flex items-center justify-center text-white mb-6 shadow-xl shadow-[#2563EB]/30 transform -rotate-3 hover:rotate-0 transition-transform duration-300">
                <Lock size={32} />
              </div>
              
              <h3 className="text-2xl font-black text-slate-900 dark:text-[#F8FAFC] mb-3">Feature Locked</h3>
              <p className="text-slate-600 dark:text-slate-300 font-medium mb-6">
                The <span className="font-bold text-slate-900 dark:text-[#F8FAFC]">{lockedFeatureName}</span> feature is locked. Please upgrade your package to gain access to this premium feature.
              </p>

              {lockedFeatureName.toLowerCase().includes('portfolio') && (
                <div className="mb-6 p-4 rounded-2xl bg-sky-500/10 border border-sky-500/20 max-w-xl text-left flex items-start gap-3">
                  <Zap className="text-sky-500 shrink-0 mt-0.5" size={18} />
                  <div>
                    <strong className="block text-xs font-bold text-sky-400 uppercase tracking-wider mb-0.5">
                      💡 How Portfolio Works
                    </strong>
                    <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      Your personal portfolio website is <strong>automatically generated</strong> when you create your <strong>Free AI Resume</strong>! Simply generate your Free AI Resume first, or choose an upgrade package below for enhanced visibility.
                    </span>
                    <button
                      type="button"
                      onClick={() => { onClose(); router.push('/careers/ats-score'); }}
                      className="mt-2 text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Generate Free AI Resume Now</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 w-full">
                <div className="w-full text-left grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pr-2 mb-4">
                  {candidatePackages.length > 0 ? candidatePackages.map(pkg => {
                    let features: string[] = [];
                    try { features = JSON.parse(pkg.features || '[]'); } catch { features = []; }
                    return (
                      <div key={pkg.id} className="p-6 border border-[#2563EB]/15 dark:border-[#2563EB]/20 rounded-3xl bg-gradient-to-b from-[#2563EB]/[0.03] to-transparent dark:from-[#2563EB]/10 hover:border-[#60A5FA]/50 hover:shadow-[0_8px_30px_rgba(0,119,182,0.12)] transition-all duration-300 flex flex-col hover:-translate-y-1 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-[#60A5FA]/10 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-150 duration-700 pointer-events-none" />
                        <h4 className="font-bold text-lg text-slate-900 dark:text-[#F8FAFC] relative z-10">{pkg.name}</h4>
                        <p className="text-3xl font-black text-[#2563EB] dark:text-[#60A5FA] mb-4 relative z-10">₹{pkg.price}</p>
                        <ul className="text-sm space-y-2 mb-5 text-slate-600 dark:text-slate-300">
                          {pkg.candidateViews > 0 && (
                            <li className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} />{pkg.candidateViews} Company Contacts</li>
                          )}
                          {features.map((f, i) => {
                            if (f.startsWith("__FOCUS__:txt")) return null;
                            if (f.startsWith("__FOCUS__:dynamic_resume") || f.startsWith("__FEAT__:dynamic_resume")) return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} /><span className="font-semibold text-slate-800 dark:text-slate-200">Dynamic Resume Builder</span></li>;
                            if (f.startsWith("__FOCUS__:portfolio") || f.startsWith("__FEAT__:portfolio")) return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} /><span className="font-semibold text-slate-800 dark:text-slate-200">Portfolio Generator</span></li>;
                            if (f.startsWith("__FOCUS__:ai_mock_interview") || f.startsWith("__FEAT__:ai_mock_interview")) return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} /><span className="font-semibold text-slate-800 dark:text-slate-200">AI Mock Interview</span></li>;
                            if (f.startsWith("__FOCUS__:all")) return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} /><span className="font-semibold text-slate-800 dark:text-slate-200">Full Bundle</span></li>;
                            if (f.startsWith("__FOCUS__:general") || f.startsWith("__FEAT__:")) return null;
                            return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} />{f}</li>;
                          })}
                        </ul>
                        <button onClick={() => { onClose(); router.push(`/careers/checkout?packageId=${pkg.id}&plan=${encodeURIComponent(pkg.name)}&amount=${pkg.price}`); }} className="mt-auto relative z-10 w-full py-3 bg-gradient-to-r from-[#2563EB] to-[#60A5FA] hover:shadow-lg hover:shadow-[#2563EB]/30 text-white font-bold rounded-xl transition-all duration-300 hover:-translate-y-0.5">
                          Buy
                        </button>
                      </div>
                    );
                  }) : (
                    <div className="text-center py-4 text-slate-500 col-span-full">Loading packages...</div>
                  )}
                </div>
                <button onClick={onClose} className="w-full py-3.5 px-6 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-[15px] hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
