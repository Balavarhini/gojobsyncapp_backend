'use client';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Search, TrendingUp, Shield, Layers, CheckCircle2, CalendarCheck, Zap, Users } from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  show: (i: number = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.7, delay: i * 0.12 },
  }),
};

const jobSeekerFeatures = [
  { icon: <Search size={18} />, text: 'Explore thousands of curated opportunities' },
  { icon: <TrendingUp size={18} />, text: 'Track your application status in real-time' },
  { icon: <Shield size={18} />, text: 'Privacy controls to manage who sees your profile' },
  { icon: <Layers size={18} />, text: 'One-click apply with a smart digital resume' },
];

const employerFeatures = [
  {
    icon: <CheckCircle2 size={20} />,
    title: 'Smart Shortlisting',
    desc: 'Instant candidate matching with ATS profile scores and skill filters.',
  },
  {
    icon: <CalendarCheck size={20} />,
    title: 'Direct Interview Scheduling',
    desc: 'Coordinate interview slots and send candidate invites in one click.',
  },
  {
    icon: <Zap size={20} />,
    title: 'Instant Job Posting',
    desc: 'Publish openings across domains and start receiving applicants fast.',
  },
  {
    icon: <Users size={20} />,
    title: 'Verified Talent Pool',
    desc: 'Access pre-screened professionals ready for immediate onboarding.',
  },
];

export default function Features() {
  return (
    <section className="relative py-16 bg-white dark:bg-[#0B0B14] overflow-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(0,119,182,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(0,119,182,0.08)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#2563EB]/15 dark:via-[#2563EB]/30 to-transparent" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* For Job Seekers */}
        <div className="mb-16">
          <motion.p variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="text-center text-xs font-bold tracking-[0.25em] uppercase text-[#2563EB] mb-4">For Job Seekers</motion.p>
          <motion.h2 variants={fadeUp} initial="hidden" whileInView="show" custom={1} viewport={{ once: true }}
            className="text-center text-4xl md:text-5xl font-black text-slate-900 dark:text-[#F8FAFC] mb-6 leading-tight tracking-tight max-w-3xl mx-auto">
            Your Career,{' '}
            <span className="bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">Supercharged</span>
          </motion.h2>
          <motion.p variants={fadeUp} initial="hidden" whileInView="show" custom={2} viewport={{ once: true }}
            className="text-center text-slate-500 dark:text-[#94A3B8] text-lg font-medium max-w-2xl mx-auto mb-14">
            We provide a centralized space to explore opportunities, apply with ease, and navigate your career journey. With thousands of applications submitted daily, GoJobSync empowers you to connect with employers who value your talent.
          </motion.p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
            {jobSeekerFeatures.map((f, i) => (
              <motion.div key={i} variants={fadeUp} initial="hidden" whileInView="show" custom={i + 3} viewport={{ once: true }}
                className="flex items-center gap-3 p-4 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#12121E]/80 hover:border-[#4F46E5]/40 dark:hover:border-white/20 hover:bg-slate-100 dark:hover:bg-[#18182A] transition-all duration-300 group shadow-sm dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)]">
                <div className="w-9 h-9 rounded-xl bg-[#4F46E5]/10 border border-[#4F46E5]/15 flex items-center justify-center text-[#4F46E5] dark:text-[#A5B4FC] flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                  {f.icon}
                </div>
                <span className="text-slate-600 dark:text-[#94A3B8] text-sm font-semibold leading-tight">{f.text}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* For Employers */}
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          <div className="w-full lg:w-1/2">
            <motion.p variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}
              className="text-xs font-bold tracking-[0.25em] uppercase text-[#2563EB] mb-4">For Employers</motion.p>
            <motion.h2 variants={fadeUp} initial="hidden" whileInView="show" custom={1} viewport={{ once: true }}
              className="text-4xl md:text-5xl font-black text-slate-900 dark:text-[#F8FAFC] mb-6 leading-tight tracking-tight">
              Hire Smarter,{' '}
              <span className="bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">Faster</span>
            </motion.h2>
            <motion.p variants={fadeUp} initial="hidden" whileInView="show" custom={2} viewport={{ once: true }}
              className="text-slate-500 dark:text-[#94A3B8]/70 text-[16px] leading-relaxed font-medium mb-8">
              GoJobSync enables organizations to connect with top talent effortlessly, managing the entire recruitment lifecycle — from job posting to placement, and rebuttals — all within one seamless, intelligent platform.
            </motion.p>
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" custom={3} viewport={{ once: true }}>
              <Link href="/plans"
                className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-white text-sm relative overflow-hidden shadow-[0_0_24px_rgba(99,102,241,0.35)] hover:shadow-[0_0_40px_rgba(99,102,241,0.55)] transition-all duration-300">
                <span className="absolute inset-0 bg-gradient-to-r from-[#4F46E5] to-[#6366F1]" />
                <span className="absolute inset-0 bg-gradient-to-r from-[#6366F1] to-[#4F46E5] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <span className="relative">Explore Employer Plans</span>
                <ArrowRight size={16} className="relative group-hover:translate-x-1 transition-transform duration-300" />
              </Link>
            </motion.div>
          </div>

          <div className="w-full lg:w-1/2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {employerFeatures.map((item, idx) => (
              <motion.div
                key={idx}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                custom={idx}
                viewport={{ once: true }}
                className="p-6 rounded-2xl border border-slate-200 bg-slate-50/90 hover:bg-white hover:border-[#4F46E5]/40 hover:shadow-lg hover:shadow-indigo-500/5 transition-all duration-300 group"
              >
                <div className="w-11 h-11 rounded-xl bg-[#4F46E5]/10 border border-[#4F46E5]/15 flex items-center justify-center text-[#4F46E5] mb-4 group-hover:scale-110 transition-transform duration-300">
                  {item.icon}
                </div>
                <h3 className="text-slate-900 font-bold text-base mb-1.5 tracking-tight">
                  {item.title}
                </h3>
                <p className="text-slate-500 text-sm leading-relaxed font-medium">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
