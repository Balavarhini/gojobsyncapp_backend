'use client';
import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { Zap, Eye, EyeOff, Mail, Lock, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import ForgotPasswordModal from '@/components/ForgotPasswordModal';

function CandidateLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, candidate, isLoading } = useCandidateAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  // Automatically redirect if already logged in as candidate
  useEffect(() => {
    if (!isLoading && candidate) {
      const redirect = searchParams.get('redirect');
      let targetUrl = '/careers/profile';
      if (redirect === 'package') {
        const packageId = searchParams.get('packageId');
        const plan = searchParams.get('plan');
        const amount = searchParams.get('amount');
        targetUrl = `/careers/checkout?packageId=${packageId}&plan=${plan}${amount ? `&amount=${amount}` : ''}`;
      } else if (redirect && redirect !== '/' && !redirect.includes('/login') && !redirect.includes('/register')) {
        targetUrl = redirect;
      }
      window.location.href = targetUrl;
    }
  }, [candidate, isLoading, searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(form.email, form.password);
    if (result.success) {
      const redirect = searchParams.get('redirect');
      let targetUrl = '/careers/profile';
      if (redirect === 'package') {
        const packageId = searchParams.get('packageId');
        const plan = searchParams.get('plan');
        const amount = searchParams.get('amount');
        targetUrl = `/careers/checkout?packageId=${packageId}&plan=${plan}${amount ? `&amount=${amount}` : ''}`;
      } else if (redirect && redirect !== '/' && !redirect.includes('/login') && !redirect.includes('/register')) {
        targetUrl = redirect;
      }
      window.location.href = targetUrl;
      return;
    } else {
      setError(result.error || 'Invalid email or password');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0B14] flex items-center justify-center p-4 relative overflow-x-clip transition-colors duration-300">
      
      {/* Background Glowing Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#4F46E5]/15 dark:bg-[#6366f1]/20 rounded-full blur-[140px] mix-blend-multiply dark:mix-blend-screen pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#818CF8]/10 dark:bg-[#4F46E5]/20 rounded-full blur-[140px] mix-blend-multiply dark:mix-blend-screen pointer-events-none"></div>
      <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-[0.05] dark:opacity-10 [mask-image:linear-gradient(180deg,black,rgba(0,0,0,0))] dark:[mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))]"></div>

      {/* Back Button */}
      <div className="absolute top-6 left-6 z-20">
        <Link href="/login">
          <button className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 dark:bg-[#12121E]/80 text-slate-700 dark:text-[#F8FAFC]/80 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-[#18182A] transition-all font-medium text-sm shadow-sm backdrop-blur-md">
            <span>&larr; Back</span>
          </button>
        </Link>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ duration: 0.4 }} 
        className="bg-white/80 dark:bg-[#12121E]/80 backdrop-blur-xl border border-slate-200 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_60px_-15px_rgba(0,0,0,0.6)] p-10 w-full max-w-[420px] relative z-10 m-4 rounded-3xl shadow-xl"
      >
        <Link href="/careers" className="flex items-center gap-3 justify-center mb-10 no-underline">
          <div className="flex justify-center">
            <Image src="/loooo.jpeg" alt="The GoJobSync Logo" width={36} height={36} priority={true} className="object-contain rounded-full border border-slate-200 dark:border-white/10 bg-white" />
          </div>
          <span className="font-extrabold text-xl text-slate-900 dark:text-[#F8FAFC] tracking-tight">
            GoJob<span className="text-[#4F46E5] dark:text-[#818CF8]">Sync</span>
          </span>
        </Link>

        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-2 tracking-tight">Welcome back</h1>
        {searchParams.get('redirect') === 'package' ? (
          <div className="mb-6 p-4 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-sm flex items-start gap-3">
            <Zap className="mt-0.5 flex-shrink-0 text-purple-500" size={18} />
            <p className="font-medium tracking-tight leading-relaxed">
              Please login to your account to complete your payment and activate your chosen package.
            </p>
          </div>
        ) : (
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">Sign in to access your AI job recommendations</p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 flex items-center justify-center pointer-events-none">
              <Mail size={18} />
            </div>
            <input 
              required 
              type="email" 
              placeholder="Email Address" 
              value={form.email} 
              onChange={e => setForm({ ...form, email: e.target.value })}
              className="w-full bg-slate-50 dark:bg-[#161628]/70 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl py-3 outline-none focus:border-[#4F46E5] dark:focus:border-[#6366F1] focus:ring-1 focus:ring-[#4F46E5] dark:focus:ring-[#6366F1] transition-all"
              style={{ paddingLeft: '2.75rem' }}
            />
          </div>

          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 flex items-center justify-center pointer-events-none">
              <Lock size={18} />
            </div>
            <input 
              required 
              type={showPw ? 'text' : 'password'} 
              placeholder="Password" 
              value={form.password} 
              onChange={e => setForm({ ...form, password: e.target.value })}
              className="w-full bg-slate-50 dark:bg-[#161628]/70 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl py-3 outline-none focus:border-[#4F46E5] dark:focus:border-[#6366F1] focus:ring-1 focus:ring-[#4F46E5] dark:focus:ring-[#6366F1] transition-all"
              style={{ paddingLeft: '2.75rem', paddingRight: '2.75rem' }}
            />
            <button 
              type="button" 
              onClick={() => setShowPw(!showPw)} 
              className="absolute right-4 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 p-0 transition-colors flex items-center justify-center"
            >
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          
          <div className="flex justify-end w-full">
            <button 
              type="button" 
              onClick={() => setIsForgotModalOpen(true)}
              className="text-[#4F46E5] dark:text-[#818CF8] text-sm font-bold hover:underline bg-transparent border-none cursor-pointer p-0"
            >
              Forgot Password?
            </button>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-rose-500/10 border border-red-200 dark:border-rose-500/20 rounded-xl p-3 text-red-600 dark:text-rose-400 text-sm font-medium space-y-2">
              <div>{error}</div>
              {error.toLowerCase().includes('verify your email') && (
                <Link
                  href={`/careers/verify-email?status=pending&email=${encodeURIComponent(form.email.trim())}`}
                  className="inline-block text-xs font-bold text-[#0891B2] hover:underline"
                >
                  Resend Verification Email &rarr;
                </Link>
              )}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading} 
            className="mt-2 bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white rounded-xl py-3.5 font-bold text-base cursor-pointer flex items-center justify-center gap-2 transition-all hover:shadow-[0_8px_24px_rgba(99,102,241,0.35)] disabled:opacity-70 disabled:cursor-not-allowed w-full shadow-lg"
          >
            {loading ? 'Signing in...' : <><span>Sign In</span><ArrowRight size={18} /></>}
          </button>
        </form>

        <p className="text-center mt-7 text-slate-500 dark:text-slate-400 text-sm">
          Don't have an account?{' '}
          <Link href="/careers/register" className="text-slate-900 dark:text-[#F8FAFC] font-bold no-underline hover:text-[#818CF8] dark:hover:text-[#818CF8] transition-colors">
            Join GoJobSync
          </Link>
        </p>
      </motion.div>
      
      <ForgotPasswordModal 
        isOpen={isForgotModalOpen} 
        onClose={() => setIsForgotModalOpen(false)} 
        role="candidate" 
      />
    </div>
  );
}

export default function CandidateLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <CandidateLoginContent />
    </Suspense>
  );
}
