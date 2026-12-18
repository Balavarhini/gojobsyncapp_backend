'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Briefcase, Building2, Users, ArrowRight, ArrowLeft, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

export default function LoginSelectionPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0B14] flex flex-col md:flex-row font-sans overflow-x-clip transition-colors duration-300">
      
      {/* Absolute Back Button */}
      <div className="absolute top-6 left-6 z-50">
        <Link href="/">
          <button className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 dark:bg-[#12121E]/80 text-slate-700 dark:text-[#F8FAFC]/80 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-[#18182A] transition-all font-medium text-sm shadow-sm backdrop-blur-md">
            <ArrowLeft size={16} />
            <span>Home</span>
          </button>
        </Link>
      </div>

      {/* Left Panel: Abstract Branding */}
      <div className="hidden md:flex md:w-1/2 relative flex-col justify-center items-center p-12 overflow-hidden border-r border-slate-200 dark:border-white/[0.06]">
        {/* Abstract Glowing Orbs */}
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#4F46E5]/15 dark:bg-[#6366F1]/20 rounded-full blur-[140px] mix-blend-multiply dark:mix-blend-screen pointer-events-none animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#818CF8]/10 dark:bg-[#4F46E5]/20 rounded-full blur-[140px] mix-blend-multiply dark:mix-blend-screen pointer-events-none"></div>
        
        {/* Grid pattern overlay */}
        <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-[0.05] dark:opacity-10 [mask-image:linear-gradient(180deg,black,rgba(0,0,0,0))] dark:[mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))]"></div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 text-center flex flex-col items-center"
        >
          <img 
            src="/loooo.jpeg" 
            alt="The GoJobSync Logo" 
            className="w-28 h-28 object-contain rounded-[2rem] border border-slate-200 dark:border-white/10 shadow-[0_0_40px_rgba(99,102,241,0.2)] mb-8 bg-white"
          />
          <h1 className="text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-[#F8FAFC] tracking-tight mb-4">
            Welcome back to <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4F46E5] to-[#818CF8]">GoJobSync</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-lg max-w-sm mx-auto leading-relaxed">
            Your gateway to endless career opportunities and top-tier global talent.
          </p>
          
          <div className="mt-12 flex items-center gap-4 text-sm font-bold text-slate-400 dark:text-[#F8FAFC]/40 tracking-widest uppercase">
            <span className="w-12 h-px bg-slate-300 dark:bg-white/20"></span>
            Select Portal
            <span className="w-12 h-px bg-slate-300 dark:bg-white/20"></span>
          </div>
        </motion.div>
      </div>

      {/* Right Panel: Selection Cards */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 sm:p-12 relative bg-slate-50 dark:bg-[#0E0E18]">
        
        <div className="w-full max-w-md mt-16 md:mt-0">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-10 text-center md:text-left"
          >
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-2">Sign In</h2>
            <p className="text-slate-500 dark:text-slate-400">Choose your account type to continue</p>
          </motion.div>

          <div className="space-y-6">
            {/* Job Seeker Card */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <Link href="/careers/login?redirect=/careers/profile" className="block group">
                <div className="bg-white dark:bg-[#12121E]/80 backdrop-blur-xl border border-slate-200 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] rounded-3xl p-6 transition-all duration-300 hover:bg-slate-50 dark:hover:bg-[#18182A] hover:border-[#6366F1]/50 hover:shadow-[0_10px_40px_-10px_rgba(99,102,241,0.2)] hover:-translate-y-1 relative overflow-hidden">
                  <div className="absolute right-0 top-0 w-32 h-32 bg-[#6366F1]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-[#6366F1]/20 transition-colors"></div>
                  
                  <div className="flex items-start gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#60A5FA]/10 to-[#2563EB]/10 dark:from-[#60A5FA]/20 dark:to-[#2563EB]/20 border border-[#60A5FA]/20 dark:border-[#60A5FA]/30 flex items-center justify-center shrink-0">
                      <Briefcase className="text-[#2563EB] dark:text-[#60A5FA]" size={28} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] mb-1 group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors">Job Seeker Sign In</h3>
                      <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-4">Access your candidate dashboard, track applications, and manage your profile.</p>
                      <div className="flex items-center gap-2 text-[#2563EB] dark:text-[#60A5FA] font-bold text-sm">
                        Continue to Portal <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>

            {/* Employer Card */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Link href="/employer/login" className="block group">
                <div className="bg-white dark:bg-white/5 backdrop-blur-xl border border-slate-200 dark:border-white/10 rounded-3xl p-6 transition-all duration-300 hover:bg-slate-50 dark:hover:bg-white/10 hover:border-indigo-500/50 hover:shadow-[0_10px_40px_-10px_rgba(99,102,241,0.15)] dark:hover:shadow-[0_10px_40px_-10px_rgba(99,102,241,0.3)] hover:-translate-y-1 relative overflow-hidden">
                  <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-indigo-500/20 transition-colors"></div>
                  
                  <div className="flex items-start gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-600/10 dark:from-indigo-500/20 dark:to-purple-600/20 border border-indigo-500/20 dark:border-indigo-500/30 flex items-center justify-center shrink-0">
                      <Building2 className="text-indigo-600 dark:text-indigo-400" size={28} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] mb-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Company Sign In</h3>
                      <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-4">Manage your candidate pipeline, review resumes, post jobs, and hire talent.</p>
                      <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-sm">
                        Continue to Portal <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>

            {/* Staff / CRM Workspace Card */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <Link href="/crm" className="block group">
                <div className="bg-white dark:bg-white/5 backdrop-blur-xl border border-slate-200 dark:border-white/10 rounded-3xl p-6 transition-all duration-300 hover:bg-slate-50 dark:hover:bg-white/10 hover:border-emerald-500/50 hover:shadow-[0_10px_40px_-10px_rgba(16,185,129,0.15)] dark:hover:shadow-[0_10px_40px_-10px_rgba(16,185,129,0.3)] hover:-translate-y-1 relative overflow-hidden">
                  <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-emerald-500/20 transition-colors"></div>
                  
                  <div className="flex items-start gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-600/10 dark:from-emerald-500/20 dark:to-teal-600/20 border border-emerald-500/20 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
                      <Users className="text-emerald-600 dark:text-emerald-400" size={28} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] mb-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">CRM & Staff Sign In</h3>
                      <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-4">Access HR, Recruitment, Operations, and Employee Workspaces.</p>
                      <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                        Continue to CRM Workspace <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          </div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-12 text-center text-slate-500 dark:text-slate-400 text-sm"
          >
            Don't have an account yet?{' '}
            <Link href="/register" className="text-slate-900 dark:text-[#F8FAFC] font-bold hover:text-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors ml-1">
              Create an Account &rarr;
            </Link>
          </motion.div>

        </div>
      </div>
    </div>
  );
}
