'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';

export default function CandidateForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const clean = email.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/candidate-auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: clean }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Unable to process your request. Please try again.');
      } else {
        setSubmitted(true);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#E5FAF7', color: '#123B46' }}>
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-[#BCEEE8] overflow-hidden">
        <div
          className="px-6 py-5 text-white flex items-center justify-between"
          style={{ background: 'linear-gradient(135deg, #20B2AA 0%, #40E0D0 100%)' }}
        >
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold opacity-90">GoJobSync Candidate Portal</p>
            <h1 className="text-xl font-bold mt-0.5">Forgot Password</h1>
          </div>
          <Image src="/gojobsync-logo.png" alt="GoJobSync" width={40} height={40} className="rounded-lg bg-white p-1" />
        </div>

        <div className="p-6 space-y-5">
          {submitted ? (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto w-14 h-14 rounded-full flex items-center justify-center" style={{ backgroundColor: '#E5FAF7' }}>
                <CheckCircle2 className="w-8 h-8" style={{ color: '#20B2AA' }} />
              </div>
              <h2 className="text-lg font-bold" style={{ color: '#123B46' }}>Check your email</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                If an account exists for <span className="font-semibold text-[#123B46]">{email.trim().toLowerCase()}</span>, we have sent a password reset link. The link expires in 1 hour.
              </p>
              <Link
                href="/careers"
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white transition"
                style={{ backgroundColor: '#20B2AA' }}
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Candidate Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Enter your registered email address and we will send you a secure link to reset your password.
              </p>

              {error ? (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                  {error}
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: '#123B46' }}>
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#20B2AA]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#BCEEE8] focus:outline-none focus:ring-2 focus:ring-[#40E0D0] text-sm text-[#123B46]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition disabled:opacity-60"
                style={{ backgroundColor: '#20B2AA' }}
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {busy ? 'Sending reset link...' : 'Send Reset Link'}
              </button>

              <div className="text-center pt-1">
                <Link href="/careers" className="text-sm font-medium hover:underline" style={{ color: '#20B2AA' }}>
                  Back to Login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

