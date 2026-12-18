'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  RefreshCw,
  XCircle,
  ArrowRight,
} from 'lucide-react';

type ScreenState = 'verifying' | 'pending' | 'success' | 'expired' | 'failed';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const initialStatus = searchParams.get('status');
  const initialEmail = searchParams.get('email') || '';

  const [state, setState] = useState<ScreenState>(
    token ? 'verifying' : initialStatus === 'pending' ? 'pending' : 'pending'
  );
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [resendErr, setResendErr] = useState('');

  useEffect(() => {
    if (!token) {
      setState('pending');
      return;
    }
    let active = true;
    setState('verifying');
    fetch('/api/candidate-auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!active) return;
        if (r.ok && data.ok) {
          if (data.email) setEmail(data.email);
          setMessage(data.message || 'Your email address has been verified successfully.');
          setState('success');
        } else if (data.code === 'EXPIRED_TOKEN') {
          if (data.email) setEmail(data.email);
          setMessage(data.error || 'Your verification link has expired.');
          setState('expired');
        } else {
          setMessage(data.error || 'Email verification failed.');
          setState('failed');
        }
      })
      .catch(() => {
        if (!active) return;
        setMessage('Network error while verifying your email.');
        setState('failed');
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setResendMsg('');
    setResendErr('');
    if (!email.trim()) {
      setResendErr('Please enter your registered email address.');
      return;
    }
    setResending(true);
    try {
      const res = await fetch('/api/candidate-auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResendErr(data.error || 'Could not resend verification email.');
      } else {
        setResendMsg(
          data.message ||
            'If an unverified account exists for this email, a new verification link has been sent.'
        );
      }
    } catch {
      setResendErr('Network error. Please try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#ECFEFF] flex items-center justify-center p-4">
      <div className="w-full max-w-[460px] bg-white rounded-3xl border border-[#CFFAFE] shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#0E7490] via-[#0891B2] to-[#06B6D4] px-8 py-6 text-center">
          <div className="flex justify-center mb-3">
            <Image
              src="/loooo.jpeg"
              alt="GoJobSync"
              width={44}
              height={44}
              className="rounded-xl bg-white p-1 object-contain"
            />
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">GoJobSync</h1>
          <p className="text-xs text-[#CFFAFE] mt-1">Candidate Email Verification</p>
        </div>

        <div className="p-8 text-center">
          {state === 'verifying' && (
            <div className="py-6 flex flex-col items-center gap-3">
              <Loader2 className="w-10 h-10 text-[#0891B2] animate-spin" />
              <h2 className="text-lg font-bold text-[#0F172A]">Verifying your email...</h2>
              <p className="text-sm text-[#64748B]">Please wait a moment while we confirm your link.</p>
            </div>
          )}

          {state === 'pending' && (
            <div className="space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#ECFEFF] border border-[#CFFAFE] flex items-center justify-center">
                <Mail className="w-7 h-7 text-[#0891B2]" />
              </div>
              <h2 className="text-xl font-bold text-[#0F172A]">Check Your Email</h2>
              <p className="text-sm text-[#64748B] leading-relaxed">
                We sent a verification link{email ? ` to ` : '.'}
                {email ? <strong className="text-[#0F172A]">{email}</strong> : null}
                {email ? '.' : ''} Click <strong>Verify Email</strong> in your inbox within 24 hours to activate your account.
              </p>
            </div>
          )}

          {state === 'success' && (
            <div className="space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D1FAE5] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-[#047F75]" />
              </div>
              <h2 className="text-xl font-bold text-[#0F172A]">Email Verified Successfully</h2>
              <p className="text-sm text-[#64748B]">
                {message || 'Your GoJobSync account is now active. You can sign in and apply for jobs.'}
              </p>
              <Link
                href="/careers/login"
                className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white font-bold text-sm transition-colors"
              >
                Continue to Login <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {state === 'expired' && (
            <div className="space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
                <Clock className="w-7 h-7 text-amber-600" />
              </div>
              <h2 className="text-xl font-bold text-[#0F172A]">Verification Link Expired</h2>
              <p className="text-sm text-[#64748B]">
                {message || 'This verification link has expired. Request a new verification email below.'}
              </p>
            </div>
          )}

          {state === 'failed' && (
            <div className="space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center">
                <XCircle className="w-7 h-7 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-[#0F172A]">Email Verification Failed</h2>
              <p className="text-sm text-[#64748B]">
                {message || 'This verification link is invalid or has already been used.'}
              </p>
            </div>
          )}

          {state !== 'success' && state !== 'verifying' && (
            <form onSubmit={handleResend} className="mt-6 pt-6 border-t border-slate-200 text-left space-y-3">
              <label className="block text-xs font-semibold text-[#0F172A]">
                Resend Verification Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0891B2] focus:outline-none text-sm text-[#0F172A]"
              />
              {resendErr && (
                <p className="text-xs text-red-600 font-medium">{resendErr}</p>
              )}
              {resendMsg && (
                <p className="text-xs text-[#0E7490] bg-[#F0FDFA] border border-[#CCFBF1] rounded-lg p-2.5 font-medium">
                  {resendMsg}
                </p>
              )}
              <button
                type="submit"
                disabled={resending}
                className="w-full py-3 px-4 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {resending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Resend Verification Email
              </button>
              <div className="text-center pt-2">
                <Link href="/careers/login" className="text-xs font-semibold text-[#0891B2] hover:underline">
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

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#ECFEFF] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#0891B2] animate-spin" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}

