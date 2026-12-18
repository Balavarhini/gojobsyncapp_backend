'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { Zap, Eye, EyeOff, User, Mail, Phone, Lock, ArrowRight, CheckCircle } from 'lucide-react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { validateEmail } from '@/lib/emailValidator';

export default function CandidateRegisterPage() {
  const router = useRouter();
  const { login } = useCandidateAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null);

  const handleEmailBlur = () => {
    if (!form.email.trim()) {
      setEmailSuggestion(null);
      return;
    }
    const result = validateEmail(form.email);
    if (!result.isValid) {
      setError(result.error || 'Please enter a valid email address');
      if (result.suggestion) {
        setEmailSuggestion(result.suggestion);
      } else {
        setEmailSuggestion(null);
      }
    } else {
      setEmailSuggestion(null);
      if (error && (error.toLowerCase().includes('email') || error.toLowerCase().includes('domain'))) {
        setError('');
      }
    }
  };

  const handleApplySuggestion = () => {
    if (emailSuggestion) {
      setForm(prev => ({ ...prev, email: emailSuggestion }));
      setEmailSuggestion(null);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEmailSuggestion(null);

    // Validate email
    const emailResult = validateEmail(form.email);
    if (!emailResult.isValid) {
      setError(emailResult.error || 'Please enter a valid email address');
      if (emailResult.suggestion) {
        setEmailSuggestion(emailResult.suggestion);
      }
      return;
    }

    // Validate mobile number
    const cleanPhone = form.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setLoading(true);

    try {
      const res = await fetch('/api/candidate-auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Registration failed'); setLoading(false); return; }

      if (data.requiresEmailVerification) {
        router.push(`/careers/verify-email?status=pending&email=${encodeURIComponent(form.email.trim())}`);
        return;
      }

      // Auto login after register
      const loginResult = await login(form.email, form.password);
      if (loginResult.success) {
        setStep(2);
        setTimeout(() => router.push('/careers/profile'), 2000);
      }
    } catch { setError('Something went wrong. Please try again.'); }
    setLoading(false);
  };

  if (step === 2) return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center transition-colors duration-300">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center max-w-[440px] w-full shadow-xl dark:shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-lg">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
          <CheckCircle size={40} className="text-white" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-2 tracking-tight">Welcome to GoJobSync! 🎉</h2>
        <p className="text-slate-500 dark:text-slate-400">Account created successfully! Redirecting to Candidate Dashboard...</p>
      </motion.div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0B14] flex items-center justify-center p-4 sm:p-8 relative overflow-x-clip transition-colors duration-300">
      
      {/* Background Glowing Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#4F46E5]/15 dark:bg-[#6366f1]/20 rounded-full blur-[140px] mix-blend-multiply dark:mix-blend-screen pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#818CF8]/10 dark:bg-[#4F46E5]/20 rounded-full blur-[140px] mix-blend-multiply dark:mix-blend-screen pointer-events-none"></div>
      <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-[0.05] dark:opacity-10 [mask-image:linear-gradient(180deg,black,rgba(0,0,0,0))] dark:[mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))]"></div>

      {/* Back Button */}
      <div className="absolute top-6 left-6 z-20">
        <Link href="/register">
          <button className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 dark:bg-[#12121E]/80 text-slate-700 dark:text-[#F8FAFC]/80 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-[#18182A] transition-all font-medium text-sm shadow-sm backdrop-blur-md">
            <span>&larr; Back</span>
          </button>
        </Link>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="bg-white/80 dark:bg-[#12121E]/80 border border-slate-200 dark:border-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_60px_-15px_rgba(0,0,0,0.6)] rounded-3xl p-8 sm:p-10 w-full max-w-[440px] shadow-xl backdrop-blur-xl relative z-10 m-4">
        <Link href="/careers" className="flex items-center gap-3 no-underline mb-10">
          <Image src="/loooo.jpeg" alt="The GoJobSync Logo" width={36} height={36} priority={true} className="object-contain rounded-full border border-slate-200 dark:border-white/10 bg-white" />
          <span className="font-extrabold text-xl text-slate-900 dark:text-[#F8FAFC] tracking-tight">GoJob<span className="text-[#4F46E5] dark:text-[#818CF8]">Sync</span></span>
        </Link>

        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-1.5 tracking-tight">Create an account</h1>
        <p className="text-slate-500 dark:text-slate-400 text-[15px] mb-8">Level up your career with AI job matching.</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {[
            { icon: <User size={18} />, field: 'name', placeholder: 'Full Name', type: 'text', maxLength: 50 },
            { icon: <Mail size={18} />, field: 'email', placeholder: 'Email Address', type: 'email', maxLength: 100 },
            { icon: <Phone size={18} />, field: 'phone', placeholder: 'Mobile Number', type: 'tel', maxLength: 15 },
          ].map(({ icon, field, placeholder, type, maxLength }) => (
            <div key={field} className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">{icon}</div>
              <input
                required type={type} placeholder={placeholder}
                value={(form as any)[field]}
                onChange={e => {
                  let val = e.target.value;
                  if (type === 'tel') val = val.replace(/[^0-9+]/g, '');
                  if (field === 'name') val = val.replace(/[^a-zA-Z\s.]/g, '');
                  setForm({ ...form, [field]: val });
                }}
                maxLength={maxLength}
                onBlur={field === 'email' ? handleEmailBlur : undefined}
                className="w-full bg-slate-50 dark:bg-[#161628]/70 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl py-3.5 pl-11 pr-4 text-[15px] outline-none transition-colors focus:border-[#4F46E5] dark:focus:border-[#6366F1]"
              />
              {field === 'email' && emailSuggestion && (
                <div className="mt-1.5 flex items-center justify-between bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-lg px-3 py-1.5 text-xs text-blue-700 dark:text-blue-300">
                  <span>Did you mean <strong>{emailSuggestion}</strong>?</span>
                  <button
                    type="button"
                    onClick={handleApplySuggestion}
                    className="font-bold underline hover:text-blue-900 dark:hover:text-blue-100 ml-2 cursor-pointer"
                  >
                    Click to fix
                  </button>
                </div>
              )}
            </div>
          ))}

          {[
            { field: 'password', placeholder: 'Password (min 6 chars)', maxLength: 30 },
            { field: 'confirmPassword', placeholder: 'Confirm Password', maxLength: 30 },
          ].map(({ field, placeholder, maxLength }) => (
            <div key={field} className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"><Lock size={18} /></div>
              <input
                required type={showPw ? 'text' : 'password'} placeholder={placeholder}
                value={(form as any)[field]}
                onChange={e => setForm({ ...form, [field]: e.target.value })}
                maxLength={maxLength}
                className="w-full bg-slate-50 dark:bg-[#161628]/70 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl py-3.5 pl-11 pr-11 text-[15px] outline-none transition-colors focus:border-[#4F46E5] dark:focus:border-[#6366F1]"
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300">
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          ))}

          {error && <div className="bg-red-50 dark:bg-rose-500/10 border border-red-200 dark:border-rose-500/20 rounded-xl p-3 text-red-600 dark:text-rose-400 text-sm font-medium">{error}</div>}

          <button type="submit" disabled={loading} className="mt-2 bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white rounded-xl p-3.5 font-bold text-base cursor-pointer flex items-center justify-center gap-2 transition-all hover:shadow-[0_8px_20px_rgba(99,102,241,0.35)] disabled:opacity-70 disabled:cursor-not-allowed shadow-lg">
            {loading ? 'Creating Account...' : <><span>Join GoJobSync</span><ArrowRight size={18} /></>}
          </button>
        </form>

        <p className="text-center mt-8 text-slate-500 dark:text-slate-400 text-sm font-medium">
          Already have an account? <Link href="/careers/login" className="text-slate-900 dark:text-[#F8FAFC] font-bold no-underline hover:text-[#818CF8] dark:hover:text-[#818CF8] transition-colors">Sign In</Link>
        </p>
      </motion.div>
    </div>
  );
}
