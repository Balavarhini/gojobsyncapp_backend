'use client';
import { motion } from 'framer-motion';
import { Target, Eye, ShieldCheck } from 'lucide-react';

export default function MissionVision() {
  const steps = [
    {
      id: 1,
      icon: <Target className="w-8 h-8 text-[#4F46E5] dark:text-[#818CF8]" />,
      title: 'Our Mission',
      desc: 'To be the trusted bridge between ambition and opportunity, empowering job seekers and employers to create success stories every day.'
    },
    {
      id: 2,
      icon: <Eye className="w-8 h-8 text-[#4F46E5] dark:text-[#818CF8]" />,
      title: 'Our Vision',
      desc: 'To build a global, AI-driven recruitment ecosystem that enables seamless hiring and borderless career access.'
    },
    {
      id: 3,
      icon: <ShieldCheck className="w-8 h-8 text-[#4F46E5] dark:text-[#818CF8]" />,
      title: 'Our Promise',
      desc: 'For Job Seekers: Search. Apply. Succeed. For Employers: Post. Connect. Hire. We are more than just a job portal; we are your partner in growth.'
    }
  ];

  return (
    <section className="py-16 bg-slate-50 dark:bg-[#0B0B14] relative overflow-hidden">
      {/* Decorative ambient background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-[#4F46E5]/5 dark:bg-[#6366F1]/10 blur-[140px] rounded-full" />
        <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-[0.02] dark:opacity-[0.03]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl md:text-4xl font-black text-slate-900 dark:text-[#F8FAFC] tracking-tight"
          >
            Guided by <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4F46E5] to-[#818CF8]">Purpose</span>
          </motion.h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {steps.map((step, idx) => (
            <motion.div 
              key={step.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.15, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="relative group bg-white dark:bg-[#12121E]/80 backdrop-blur-md p-10 rounded-[2rem] border border-slate-200 dark:border-white/[0.08] hover:border-[#4F46E5]/30 dark:hover:border-white/20 transition-all duration-500 hover:shadow-[0_20px_40px_rgba(79,70,229,0.08)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] dark:hover:shadow-[0_20px_40px_rgba(0,0,0,0.5)]"
            >
              {/* Top Accent Line */}
              <div className="absolute top-0 left-10 right-10 h-[3px] bg-gradient-to-r from-transparent via-[#4F46E5]/50 dark:via-[#818CF8]/60 to-transparent scale-0 group-hover:scale-100 transition-transform duration-700 ease-out" />
              
              <div className="w-16 h-16 mb-8 rounded-2xl bg-[#4F46E5]/10 dark:bg-[#4F46E5]/20 border border-[#4F46E5]/15 flex items-center justify-center group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-500">
                {step.icon}
              </div>
              
              <h3 className="text-2xl font-black text-slate-900 dark:text-[#F8FAFC] mb-4 tracking-tight">
                {step.title}
              </h3>
              
              <p className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                {step.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
