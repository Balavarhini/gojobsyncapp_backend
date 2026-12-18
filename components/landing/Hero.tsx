'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Award, Users, Building2, Briefcase, X } from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  show: (i: number = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.7, delay: i * 0.15 },
  }),
};

const stats = [
  { icon: <Users size={22} />, value: '10,000+', label: 'Active Candidates' },
  { icon: <Building2 size={22} />, value: '500+', label: 'Trusted Companies' },
  { icon: <Briefcase size={22} />, value: '1,200+', label: 'Live Jobs' },
];

export default function Hero() {
  const [showRegisterPopup, setShowRegisterPopup] = useState(false);



  return (
    <>
      <section
        className="relative min-h-[88vh] flex items-center justify-center overflow-hidden text-white"
        style={{ background: 'var(--gradient-hero)' }}
      >
        {/* Subtle geometric accent */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute -top-16 right-1/4 w-[620px] h-[620px] rounded-full bg-[radial-gradient(circle,rgba(224,244,248,0.12)_0%,transparent_65%)]" />
          <div className="absolute -bottom-32 -left-24 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(5,123,149,0.22)_0%,transparent_65%)]" />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-36 sm:pt-40 lg:pt-40 pb-20">
          <div className="max-w-4xl mx-auto text-center relative z-30">
            <motion.div
              variants={fadeUp} initial="hidden" animate="show" custom={0}
              className="inline-flex items-center gap-2 px-4 py-1.5 mb-8 rounded-full border border-white/15 bg-white/10 text-xs font-bold tracking-widest uppercase shadow-sm"
              style={{ color: 'var(--color-accent-tint)' }}
            >
              <Award size={13} />
              India's Premium Job Platform
            </motion.div>

            <motion.h1
              variants={fadeUp} initial="hidden" animate="show" custom={1}
              className="text-5xl sm:text-6xl lg:text-7xl font-black text-white leading-[1.08] tracking-tight mb-6"
            >
              Find the Right{' '}
              <span className="relative inline-block" style={{ color: 'var(--color-accent-tint)' }}>
                Job
                <span className="absolute -bottom-1 left-0 w-full h-1 rounded-full" style={{ backgroundColor: 'var(--color-primary)' }} />
              </span>
              <br />Build Your Future
            </motion.h1>

            <motion.div
              variants={fadeUp} initial="hidden" animate="show" custom={2}
              className="text-lg sm:text-xl font-medium max-w-2xl mx-auto mb-10 leading-relaxed opacity-90"
              style={{ color: 'var(--color-accent-tint-alt)' }}
            >
              Discover opportunities that match your skills, experience and career goals.
            </motion.div>

            <motion.div
              variants={fadeUp} initial="hidden" animate="show" custom={3}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Link
                href="/careers/login"
                className="group inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] shadow-lg transition-all duration-200"
              >
                <span>Find Jobs</span>
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform duration-200" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-bold text-[var(--color-heading)] border border-[var(--color-border)] bg-[var(--color-card-bg)] hover:bg-[var(--color-accent-tint)] transition-all duration-200 shadow-sm"
              >
                <Users size={18} />
                Post a Job
              </Link>
            </motion.div>
          </div>

          {/* Stats bar */}
          <motion.div
            variants={fadeUp} initial="hidden" animate="show" custom={4}
            className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-0 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border)] bg-[var(--color-card-bg)] border border-[var(--color-border)] rounded-3xl overflow-hidden"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            {stats.map((s, i) => (
              <div key={i} className="flex flex-col sm:flex-row items-center justify-center gap-4 px-8 py-8 group hover:bg-[var(--color-page-bg)] transition-colors duration-200">
                <div className="w-12 h-12 rounded-2xl bg-[var(--color-accent-tint)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-accent-tint-text)] group-hover:scale-105 transition-transform duration-200">
                  {s.icon}
                </div>
                <div className="text-center sm:text-left">
                  <div className="text-3xl font-black text-slate-900 dark:text-[#F8FAFC] leading-none">{s.value}</div>
                  <div className="text-slate-500 dark:text-[#94A3B8]/70 text-sm font-semibold mt-1 tracking-wide">{s.label}</div>
                </div>
              </div>
            ))}
          </motion.div>
        </div>

      </section>

      {/* Registration Popup Modal */}
      <AnimatePresence>
        {showRegisterPopup && (
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4" style={{ position: 'fixed' }}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/55"
              onClick={() => setShowRegisterPopup(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-[#12121E] rounded-3xl p-8 shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden"
            >
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-gradient-to-br from-[#4F46E5]/20 to-[#818CF8]/20 blur-2xl rounded-full" />
              <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-gradient-to-tr from-[#818CF8]/20 to-[#4F46E5]/20 blur-2xl rounded-full" />

              <button
                onClick={() => setShowRegisterPopup(false)}
                className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 rounded-full transition-colors z-10"
              >
                <X size={20} />
              </button>

              <div className="relative z-10">
                <div className="flex justify-center mb-6">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#4F46E5] to-[#818CF8] flex items-center justify-center shadow-lg shadow-[#4F46E5]/30">
                    <Briefcase className="text-white w-8 h-8" />
                  </div>
                </div>

                <h3 className="text-2xl font-black text-slate-900 dark:text-[#F8FAFC] mb-2 text-center tracking-tight">Join GoJobSync!</h3>
                <p className="text-slate-500 dark:text-slate-400 text-center mb-8 font-medium">Take the next step in your career journey. Register now.</p>

                <div className="flex flex-col gap-4">
                  <Link
                    href="/careers/register"
                    onClick={() => setShowRegisterPopup(false)}
                    className="flex items-center justify-center gap-3 w-full py-4 px-6 bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white rounded-2xl font-bold text-lg hover:shadow-lg hover:shadow-[#4F46E5]/30 transition-all hover:-translate-y-0.5"
                  >
                    <Briefcase size={22} />
                    Register as Job Seeker
                  </Link>

                  <Link
                    href="/post-job"
                    onClick={() => setShowRegisterPopup(false)}
                    className="flex items-center justify-center gap-3 w-full py-4 px-6 bg-white dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 text-[#4F46E5] dark:text-[#A5B4FC] rounded-2xl font-bold text-lg hover:bg-slate-50 dark:hover:bg-white/10 transition-all hover:-translate-y-0.5"
                  >
                    <Building2 size={22} />
                    Register as Company
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
