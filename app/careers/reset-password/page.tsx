'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Eye, EyeOff, Loader2, Lock, XCircle } from 'lucide-react';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Invalid or missing reset token. Please request a new password reset link.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Password must be at least 8 characters and include at least 1 letter and 1 number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/candidate-auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to reset password. The link may have expired.');
      } else {
        setSuccess(true);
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
            <h1 className="text-xl font-bold mt-0.5">Reset Password</h1>
          </div>
          <Image src="/gojobsync-logo.png" alt="GoJobSync" width={40} height={40} className="rounded-lg bg-white p-1" />
        </div>

        <div className="p-6 space-y-5">
          {!token ? (
            <div className="text-center space-y-4 py-2">
              <XCircle className="w-12 h-12 text-red-500 mx-auto" />
              <h2 className="text-lg font-bold">Invalid Reset Link</h2>
              <p className="text-sm text-slate-600">This password reset link is missing a token or is malformed.</p>
              <Link
                href="/careers/forgot-password"
                className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white"
                style={{ backgroundColor: '#20B2AA' }}
              >
                Request New Reset Link
              </Link>
            </div>
          ) : success ? (
            <div className="text-center space-y-4 py-2">
              <div className="mx-auto w-14 h-14 rounded-full flex items-center justify-center" style={{ backgroundColor: '#E5FAF7' }}>
                <CheckCircle2 className="w-8 h-8" style={{ color: '#20B2AA' }} />
              </div>
              <h2 className="text-lg font-bold">Password Reset Successful</h2>
              <p className="text-sm text-slate-600">
                Your password has been updated securely. You can now log in with your new password.
              </p>
              <Link
                href="/careers"
                className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white"
                style={{ backgroundColor: '#20B2AA' }}
              >
                Go to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-slate-600">
                Choose a strong new password (minimum 8 characters, with at least 1 letter and 1 number).
              </p>

              {error ? (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                  {error}
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5">New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#20B2AA]" />
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#BCEEE8] focus:outline-none focus:ring-2 focus:ring-[#40E0D0] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5">Confirm New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#20B2AA]" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    required
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#BCEEE8] focus:outline-none focus:ring-2 focus:ring-[#40E0D0] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition disabled:opacity-60"
                style={{ backgroundColor: '#20B2AA' }}
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {busy ? 'Resetting password...' : 'Reset Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CandidateResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#E5FAF7] text-[#123B46]">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}

