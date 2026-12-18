'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Shield, Zap, Lock, Building2, ArrowLeft, UserCheck, AlertCircle, LogIn, UserPlus } from 'lucide-react';
import Script from 'next/script';
import Link from 'next/link';
import { useEmployerAuth } from '@/context/EmployerAuthContext';

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { employer, isLoading } = useEmployerAuth();

  const planName = searchParams.get('plan') || 'Standard';
  const baseAmount = parseFloat(searchParams.get('amount') || '1');
  const packageId = searchParams.get('packageId') || null;

  const [loading, setLoading] = useState(false);
  const [pkgDetails, setPkgDetails] = useState<any>(null);

  // Fetch package details for display if packageId is passed
  useEffect(() => {
    if (packageId) {
      fetch('/api/packages')
        .then(r => r.json())
        .then((pkgs: any[]) => {
          const found = pkgs.find(p => p.id === packageId);
          if (found) setPkgDetails(found);
        })
        .catch(() => {});
    }
  }, [packageId]);

  const gstAmount = Math.round(baseAmount * 0.18 * 100) / 100;
  const totalAmount = Math.round((baseAmount + gstAmount) * 100) / 100;

  // Build features list for display
  let displayFeatures: string[] = [];
  if (pkgDetails) {
    try { displayFeatures = JSON.parse(pkgDetails.features || '[]'); } catch { displayFeatures = []; }
    if (pkgDetails.packageType === 'company') {
      displayFeatures = [`${pkgDetails.jobPosts} Job Posts`, `${pkgDetails.resumeViews} Resume Views`, ...displayFeatures];
    } else if (pkgDetails.candidateViews > 0) {
      displayFeatures = [`${pkgDetails.candidateViews} Company Contacts`, ...displayFeatures];
    }
  } else {
    if (planName === 'Trial Pack') {
      displayFeatures = ['1 Job posting included', 'Valid for 30 full days', 'Standard listing visibility', 'Unlimited candidate applies', 'Instant downloadable GST tax invoice'];
    } else if (planName === 'Standard') {
      displayFeatures = ['1 + 1 Job Postings included (1 Free)', 'Valid for 30 full days', 'Broadcast scheduling', 'Unlimited candidate applies', 'Instant downloadable GST tax invoice'];
    } else if (planName === 'Classified') {
      displayFeatures = ['3 + 1 Job Postings included (1 Free)', '40 Candidate CV views', 'High priority listing', 'Broadcast scheduling', 'Valid for 30 full days', 'Instant downloadable GST tax invoice'];
    } else if (planName === 'Hot Vacancy') {
      displayFeatures = ['4 + 1 Job Postings included (1 Free)', '100 Candidate CV views', 'Instant Job Boost & high priority listing', 'Broadcast scheduling', 'Valid for 30 full days', 'Instant downloadable GST tax invoice'];
    } else {
      displayFeatures = ['Job Posting capabilities', 'Instant activation', 'Dedicated support', 'Premium branding'];
    }
  }

  const handlePayment = async () => {
    // If not signed in, route directly to login with return redirect
    if (!employer) {
      const returnUrl = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/employer/checkout';
      router.push(`/employer/login?redirect=${encodeURIComponent(returnUrl)}`);
      return;
    }

    setLoading(true);
    try {
      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('employer_token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (storedToken) {
        headers['Authorization'] = `Bearer ${storedToken}`;
      }

      // 1. Create order
      const res = await fetch('/api/employer/checkout/create-order', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ amount: totalAmount, planName, employerId: employer?.id })
      });

      const order = await res.json();

      if (res.status === 401 || order.error === 'Not authenticated') {
        const returnUrl = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/employer/checkout';
        alert('Your company session has expired. Please sign in to complete payment.');
        router.push(`/employer/login?redirect=${encodeURIComponent(returnUrl)}`);
        setLoading(false);
        return;
      }

      if (order.error) {
        alert(order.error);
        setLoading(false);
        return;
      }

      // 2. Open Razorpay
      const options = {
        key: order.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: 'INR',
        name: 'GoJobSync',
        description: `Subscription Payment for ${planName} Plan`,
        order_id: order.orderId,
        handler: async function (response: any) {
          try {
            const verifyHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
            if (storedToken) {
              verifyHeaders['Authorization'] = `Bearer ${storedToken}`;
            }

            const verifyRes = await fetch('/api/employer/checkout/verify-payment', {
              method: 'POST',
              credentials: 'include',
              headers: verifyHeaders,
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                planName,
                packageId,
                amount: baseAmount,
                gstAmount,
                totalAmount,
                employerId: employer?.id
              })
            });

            const verifyData = await verifyRes.json();

            if (verifyData.success) {
              // Redirect to dashboard with activated status to show invoice drawer
              router.push('/employer/dashboard?tab=jobs&activated=true');
            } else {
              alert('Payment verification failed: ' + (verifyData.error || 'Unknown error'));
            }
          } catch (e) {
            alert('Error verifying payment.');
          }
        },
        prefill: {
          name: employer?.companyName || employer?.contactPerson || '',
          email: employer?.email || '',
          contact: employer?.contactPhone || ''
        },
        theme: { color: '#4F46E5' }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        alert(`Payment Failed: ${response.error.description}`);
      });
      rzp.open();

    } catch (error) {
      alert('Error initiating checkout. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 flex flex-col items-center justify-center">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />

      <div className="max-w-4xl w-full mb-4">
        <Link 
          href="/employer/dashboard?tab=jobs" 
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-[#4F46E5] bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-2xs transition-colors"
        >
          <ArrowLeft size={14} /> Back to Dashboard
        </Link>
      </div>

      <div className="max-w-4xl w-full grid md:grid-cols-2 gap-8 bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200/80">
        {/* Left Side: Plan Details */}
        <div className="p-8 md:p-10 bg-gradient-to-br from-[#0B0B14] via-[#1E1B4B] to-[#12121E] text-white flex flex-col justify-between">
          <div>
            <div className="mb-6">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 bg-indigo-500/30 text-indigo-200 rounded-md border border-indigo-400/30">
                GoJobSync Subscription Checkout
              </span>
              <h1 className="text-3xl font-extrabold mt-3 tracking-tight">Complete your purchase</h1>
              <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                You are subscribing to the <strong className="text-white font-bold">{planName}</strong> plan.
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-white/10 p-5 rounded-2xl border border-white/15 backdrop-blur-xs">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-300">
                    {pkgDetails?.packageType === 'candidate' ? <Zap size={20} /> : <Building2 size={20} />}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base">{planName}</h3>
                    <p className="text-xs text-indigo-200">
                      Valid for 30 full days
                    </p>
                  </div>
                </div>

                <ul className="space-y-2.5 mt-4 pt-4 border-t border-white/10">
                  {displayFeatures.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-xs text-slate-200">
                      <Check size={14} className="text-emerald-400 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-slate-300 pt-6">
            <Shield size={16} className="text-indigo-400 shrink-0" />
            <span>256-Bit SSL Encrypted &amp; Secured by Razorpay</span>
          </div>
        </div>

        {/* Right Side: Payment Details */}
        <div className="p-8 md:p-10 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 mb-1">Order Summary</h2>
            <p className="text-xs text-slate-500 mb-6">Review your order details and proceed to secure payment.</p>

            <div className="space-y-3.5 mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-medium">{planName} Base Amount</span>
                <span className="font-bold text-slate-900">₹{baseAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-medium">GST (18%)</span>
                <span className="font-bold text-slate-900">₹{gstAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                <span className="font-black text-slate-900 text-sm">Total Amount</span>
                <span className="font-black text-[#4F46E5] text-2xl">₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 bg-indigo-50 border border-indigo-100 p-3 rounded-xl space-y-1 mb-6">
              <div className="font-bold text-indigo-950 flex items-center gap-1.5">
                <Zap size={13} className="text-[#4F46E5]" />
                Instant Package Activation
              </div>
              <p className="text-indigo-800 leading-relaxed">
                As soon as your payment is completed via Razorpay (UPI, GPay, PhonePe, Cards, NetBanking), your hiring quota will activate immediately and an official Tax Invoice will be generated.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {isLoading ? (
              <div className="p-3 bg-slate-100 rounded-xl text-center text-xs text-slate-500 animate-pulse">
                Verifying account session...
              </div>
            ) : employer ? (
              <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-700 flex items-center justify-center shrink-0">
                    <UserCheck size={14} />
                  </div>
                  <div className="truncate">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Subscribing as</div>
                    <div className="text-xs font-black text-slate-900 truncate">
                      {employer.companyName || employer.contactPerson || employer.email}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                  Logged In
                </span>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs space-y-3">
                <div className="flex items-center gap-2 text-amber-900 font-bold">
                  <AlertCircle size={16} className="text-amber-600 shrink-0" />
                  <span>Company Account Sign In Required</span>
                </div>
                <p className="text-amber-800 text-[11px] leading-relaxed">
                  Sign in or register your company account to link this <strong>{planName}</strong> package to your employer portal.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    href={`/employer/login?redirect=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/employer/checkout')}`}
                    className="py-2.5 px-3 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm text-center transition-all"
                  >
                    <LogIn size={13} /> Sign In
                  </Link>
                  <Link
                    href="/post-job"
                    className="py-2.5 px-3 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs text-center transition-all"
                  >
                    <UserPlus size={13} /> Register
                  </Link>
                </div>
              </div>
            )}

            <button
              onClick={handlePayment}
              disabled={loading || isLoading}
              className="w-full py-3.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl font-extrabold text-base transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : !employer && !isLoading ? (
                <>
                  <LogIn size={18} />
                  Sign In to Pay ₹{totalAmount.toLocaleString('en-IN')}
                </>
              ) : (
                <>
                  <Lock size={18} />
                  Pay ₹{totalAmount.toLocaleString('en-IN')} with Razorpay
                </>
              )}
            </button>
            <p className="text-center text-[10px] text-slate-400">
              Safe &amp; encrypted payments powered by Razorpay.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
