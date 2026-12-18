'use client';
import { motion, Variants } from 'framer-motion';
import { Zap, Globe, Award, Target, Users, TrendingUp } from 'lucide-react';

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  show: (i: number = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.8, delay: i * 0.15, ease: [0.16, 1, 0.3, 1] },
  }),
};

const stats = [
  { icon: <Users size={20} />, value: '1M+', label: 'Global Candidates' },
  { icon: <TrendingUp size={20} />, value: '98%', label: 'Match Success Rate' },
  { icon: <Target size={20} />, value: '2025', label: 'Founded in UAE' },
];

const pillars = [
  { icon: <Zap size={22} />, title: 'AI-Enhanced Matching', text: 'Proprietary algorithms connect the exact talent with the exact role — in milliseconds.' },
  { icon: <Globe size={22} />, title: 'Global Reach', text: 'Breaking geographic boundaries to unite ambition with opportunity worldwide.' },
  { icon: <Award size={22} />, title: 'Trusted Ecosystem', text: 'End-to-end recruitment lifecycle management with complete transparency.' },
];

export default function AboutUs() {
  return (
    <section className="relative py-16 bg-white dark:bg-[#0B0B14] overflow-hidden">
      {/* Premium Ambient Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-bl from-[#4F46E5]/15 via-[#818CF8]/10 to-transparent rounded-full blur-[140px] -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-to-tr from-[#6366F1]/10 via-[#4F46E5]/5 to-transparent rounded-full blur-[120px] translate-y-1/3 -translate-x-1/3" />
        <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-[0.03] dark:opacity-[0.04]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header + Centered Story */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#4F46E5]/30 bg-[#4F46E5]/10 mb-5">
            <Target size={14} className="text-[#4F46E5]" />
            <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#4F46E5]">The GoJobSync Story</span>
          </motion.div>
          <motion.h2 variants={fadeUp} initial="hidden" whileInView="show" custom={1} viewport={{ once: true }}
            className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 leading-[1.1] tracking-tight mb-6">
            Bridging Ambition With <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4F46E5] to-[#818CF8]">Opportunity.</span>
          </motion.h2>
          <motion.p variants={fadeUp} initial="hidden" whileInView="show" custom={2} viewport={{ once: true }}
            className="text-lg md:text-xl text-slate-700 font-medium leading-relaxed mb-4">
            Started in 2025 in the UAE, GoJobSync is a modern venture built to empower job seekers and employers to create success stories, every day, across the globe.
          </motion.p>
          <motion.p variants={fadeUp} initial="hidden" whileInView="show" custom={3} viewport={{ once: true }}
            className="text-slate-500 text-base leading-relaxed">
            We go beyond traditional job boards by digitizing the entire hiring lifecycle. From automated resume screening to AI-driven candidate matching, we deliver a seamless, data-driven experience completely free of charge.
          </motion.p>
        </div>

        {/* Clean 3-Metric Stats Bar */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          custom={2}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto mb-12 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/90 border border-slate-200 rounded-3xl overflow-hidden shadow-sm"
        >
          {stats.map((stat, i) => (
            <div key={i} className="flex items-center justify-center gap-4 px-6 py-7 hover:bg-white transition-colors duration-300">
              <div className="w-11 h-11 rounded-2xl bg-[#4F46E5]/10 border border-[#4F46E5]/15 flex items-center justify-center text-[#4F46E5] shrink-0">
                {stat.icon}
              </div>
              <div>
                <p className="text-2xl md:text-3xl font-black text-slate-900 leading-none">{stat.value}</p>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1.5">{stat.label}</p>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Clean 3-Column Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {pillars.map((p, i) => (
            <motion.div key={i} variants={fadeUp} initial="hidden" whileInView="show" custom={i + 2} viewport={{ once: true }}
              className="group p-6 rounded-2xl border border-slate-200 bg-white hover:border-[#4F46E5]/35 hover:shadow-lg hover:shadow-indigo-500/5 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-[#4F46E5]/10 border border-[#4F46E5]/15 flex items-center justify-center text-[#4F46E5] mb-4 group-hover:bg-[#4F46E5] group-hover:text-white transition-all duration-300">
                {p.icon}
              </div>
              <h4 className="text-slate-900 font-bold text-lg mb-1.5">{p.title}</h4>
              <p className="text-slate-500 text-sm leading-relaxed font-medium">{p.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
