'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Shield, Lock, User, FileText, Globe, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import Image from 'next/image';
import Script from 'next/script';
import { useCandidateAuth } from '@/context/CandidateAuthContext';

const CANDIDATE_PLAN_DEFAULTS: Record<string, { id: string; price: number; gstRate: number; duration: number; features: string[] }> = {
  'career pro bundle': {
    id: 'cmtbiu677000lw2w0ighvgrpz',
    price: 99,
    gstRate: 18,
    duration: 30,
    features: ['Full Bundle (Resume, Portfolio, Interview)', 'AI Mock Interview', 'Portfolio Generator', 'Dynamic Resume Builder']
  },
  'ats resume score': {
    id: 'cmtciernl0001w2f8w3yga11i',
    price: 49,
    gstRate: 18,
    duration: 30,
    features: ['AI ATS Score (0–100)', 'Detailed keyword gap analysis', 'ATS-optimized resume PDF']
  },
  'portfolio generator': {
    id: 'cmtcib3dz0000w2f89n9fzb3i',
    price: 49,
    gstRate: 18,
    duration: 30,
    features: ['Personal portfolio website', 'Skills & experience showcase', 'SEO-optimized recruiter contact']
  },
  'enrollment package': {
    id: 'cmtgxlcyr0000w2lw1wv0yxv4',
    price: 99,
    gstRate: 18,
    duration: 30,
    features: ['5 HR/Recruiter Contacts', 'Enhanced profile visibility to recruiters', 'SEO-Optimized Profile']
  }
};

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const planName = searchParams.get('plan') || 'Career Pro Bundle';
  const urlPackageId = searchParams.get('packageId') || null;
  const urlAmount = parseFloat(searchParams.get('amount') || searchParams.get('price') || '0');
  const urlToken = searchParams.get('token') || '';

  const normalizedKey = planName.toLowerCase().trim();
  const defaultPlan = CANDIDATE_PLAN_DEFAULTS[normalizedKey] ||
    (normalizedKey.includes('career') ? CANDIDATE_PLAN_DEFAULTS['career pro bundle'] :
      normalizedKey.includes('ats') ? CANDIDATE_PLAN_DEFAULTS['ats resume score'] :
        normalizedKey.includes('portfolio') ? CANDIDATE_PLAN_DEFAULTS['portfolio generator'] : null);

  const { candidate } = useCandidateAuth();
  const [loading, setLoading] = useState(false);
  const [pkgDetails, setPkgDetails] = useState<any>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [verifiedPackageKey, setVerifiedPackageKey] = useState<string | null>(null);
  const [serverQuote, setServerQuote] = useState<{
    planName: string;
    baseAmount: number;
    gstRate: number;
    gstAmount: number;
    totalAmount: number;
  } | null>(null);

  // Fetch latest uncached package details and authoritative backend quote
  useEffect(() => {
    fetch('/api/packages', { cache: 'no-store' })
      .then(r => r.json())
      .then((pkgs: any[]) => {
        if (!Array.isArray(pkgs)) return;
        let found = urlPackageId ? pkgs.find(p => p.id === urlPackageId) : null;
        if (!found && planName) {
          found = pkgs.find(p => p.name && p.name.toLowerCase().trim() === normalizedKey);
        }
        if (!found && normalizedKey.includes('career')) {
          found = pkgs.find(p => p.packageType === 'candidate' && p.name && p.name.toLowerCase().includes('career'));
        }
        if (found) {
          setPkgDetails(found);
        }
      })
      .catch(() => { });

    const qParams = new URLSearchParams();
    if (urlPackageId) qParams.set('packageId', urlPackageId);
    if (planName) qParams.set('planName', planName);
    fetch(`/api/candidate/checkout/quote?${qParams.toString()}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then((q) => {
        if (q && typeof q.totalAmount === 'number') {
          setServerQuote(q);
        }
      })
      .catch(() => { });
  }, [urlPackageId, planName, normalizedKey]);

  const effectivePackageId = pkgDetails?.id || urlPackageId || defaultPlan?.id || 'cmtbiu677000lw2w0ighvgrpz';
  const baseAmount = serverQuote?.baseAmount ?? pkgDetails?.price ?? (urlAmount > 0 ? urlAmount : (defaultPlan?.price ?? 99));
  const gstRate = serverQuote?.gstRate ?? pkgDetails?.gstRate ?? (defaultPlan?.gstRate ?? 18);
  const gstAmount = serverQuote?.gstAmount ?? Math.round(baseAmount * (gstRate / 100));
  const totalAmount = serverQuote?.totalAmount ?? (baseAmount + gstAmount);

  // Build features list for display
  let displayFeatures: string[] = defaultPlan?.features || ['Unlock premium features'];
  if (pkgDetails) {
    try {
      const rawFeatures = JSON.parse(pkgDetails.features || '[]');
      if (Array.isArray(rawFeatures)) {
        const parsed = rawFeatures.map(f => {
          if (typeof f !== 'string') return null;
          if (f.startsWith('__FOCUS__:dynamic_resume') || f.startsWith('__FEAT__:dynamic_resume')) return 'Dynamic Resume Builder';
          if (f.startsWith('__FOCUS__:portfolio') || f.startsWith('__FEAT__:portfolio')) return 'Portfolio Generator';
          if (f.startsWith('__FOCUS__:ai_mock_interview') || f.startsWith('__FEAT__:ai_mock_interview')) return 'AI Mock Interview';
          if (f.startsWith('__FOCUS__:all')) return 'Full Bundle (Resume, Portfolio, Interview)';
          if (f.startsWith('__FOCUS__:') || f.startsWith('__FEAT__:')) return null;
          return f;
        }).filter(Boolean) as string[];
        if (parsed.length > 0) displayFeatures = parsed;
      }
    } catch {
      // Keep default features
    }

    if (pkgDetails.candidateViews > 0) {
      displayFeatures = [`${pkgDetails.candidateViews} Company Contacts`, ...displayFeatures];
    }
  }

  const ensureRazorpayLoaded = () =>
    new Promise<boolean>((resolve) => {
      if (typeof window !== 'undefined' && (window as any).Razorpay) {
        resolve(true);
        return;
      }
      const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(Boolean((window as any).Razorpay)));
        existing.addEventListener('error', () => resolve(false));
        setTimeout(() => resolve(Boolean((window as any).Razorpay)), 2500);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePayment = async () => {
    if (loading) return;
    if (!candidate && !urlToken) {
      setPaymentError('Please log in to your GoJobSync account to complete this purchase.');
      router.push('/careers/login');
      return;
    }

    setPaymentError(null);
    setLoading(true);
    try {
      const sdkReady = await ensureRazorpayLoaded();
      if (!sdkReady || !(window as any).Razorpay) {
        setPaymentError('Razorpay checkout SDK failed to load. Please check your connection and try again.');
        setLoading(false);
        return;
      }

      const authHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (urlToken) authHeaders.Authorization = `Bearer ${urlToken}`;

      // 1. Create order
      const res = await fetch('/api/candidate/checkout/create-order', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          amount: baseAmount,
          planName,
          ...(candidate?.id ? { candidateId: candidate.id } : {}),
          packageId: effectivePackageId,
        }),
      });

      const order = await res.json();

      if (!res.ok || order.error) {
        setPaymentError(order.error || 'Unable to initiate payment order. Please try again.');
        setLoading(false);
        return;
      }

      if (typeof order.totalAmount === 'number' && typeof order.baseAmount === 'number') {
        setServerQuote({
          planName: order.planName || planName,
          baseAmount: order.baseAmount,
          gstRate: order.gstRate ?? gstRate,
          gstAmount: order.gstAmount ?? gstAmount,
          totalAmount: order.totalAmount,
        });
      }

      // 2. Open Razorpay with GoJobSync Dark Navy Blue theme
      const options = {
        key: order.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: 'INR',
        name: 'GoJobSync',
        description: planName,
        order_id: order.orderId,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch('/api/candidate/checkout/verify-payment', {
              method: 'POST',
              headers: authHeaders,
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                ...(candidate?.id ? { candidateId: candidate.id } : {}),
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyRes.ok && verifyData.success) {
              const pkgKey = verifyData.packageKey || (normalizedKey.includes('portfolio') ? 'portfolio_generator' : null);
              setVerifiedPackageKey(pkgKey);
              setPaymentSuccess(true);
              const destination = pkgKey === 'portfolio_generator' ? '/careers/portfolio' : '/careers';
              setTimeout(() => {
                window.location.href = destination;
              }, 900);
            } else {
              setPaymentError('Payment verification failed: ' + (verifyData.error || 'Unknown error'));
              setLoading(false);
            }
          } catch {
            setPaymentError('Error verifying payment. Please contact support if amount was debited.');
            setLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setPaymentError('Payment was cancelled. You can retry whenever you are ready.');
            setLoading(false);
          },
        },
        prefill: { name: candidate?.name || '', email: candidate?.email || '', contact: candidate?.phone || '' },
        theme: { color: '#142B50' },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        setPaymentError(`Payment Failed: ${response?.error?.description || 'Transaction declined'}`);
        setLoading(false);
      });
      rzp.open();
    } catch {
      setPaymentError('Error initiating checkout. Please try again.');
      setLoading(false);
    }
  };

  const PackageIcon = normalizedKey.includes('ats') || normalizedKey.includes('resume')
    ? FileText
    : normalizedKey.includes('portfolio')
      ? Globe
      : normalizedKey.includes('career')
        ? Sparkles
        : User;

  return (
    <div className="min-h-screen py-8 sm:py-12 px-4 flex items-center justify-center" style={{ backgroundColor: 'var(--color-page-bg)' }}>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />

      <div className="max-w-4xl w-full grid md:grid-cols-2 bg-[var(--color-card-bg)] rounded-3xl shadow-xl overflow-hidden border border-[var(--color-border)]">
        {/* Left Side: Navy Header & Midnight Slate Package Card */}
        <div className="p-7 sm:p-10 text-white flex flex-col justify-between" style={{ background: 'var(--gradient-hero)' }}>
          <div>
            <div className="flex items-center gap-3 mb-7">
              <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
                <Image src="/gojobsync-logo.png" alt="GoJobSync" width={34} height={34} className="object-contain" />
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight leading-none">
                  <span className="text-white">GoJob</span>
                  <span style={{ color: 'var(--color-accent-tint)' }}>Sync</span>
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--color-accent-tint-alt)' }}>Secure Candidate Checkout</p>
              </div>
            </div>

            <div className="mb-7">
              <h1 className="text-2xl sm:text-3xl font-bold mb-2 text-white">Complete your purchase</h1>
              <p className="text-sm sm:text-base" style={{ color: 'var(--color-accent-tint-alt)' }}>
                You are subscribing to <strong style={{ color: 'var(--color-accent-tint)' }}>{planName}</strong>.
              </p>
            </div>

            {/* Package Information Card */}
            <div className="p-6 rounded-2xl border" style={{ backgroundColor: 'var(--color-navy-inner)', borderColor: 'var(--color-navy-inner-border)' }}>
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(5, 123, 149, 0.25)', color: 'var(--color-accent-tint)' }}
                >
                  <PackageIcon size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-white">{pkgDetails?.name || planName}</h3>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--color-accent-tint)' }}>
                    {pkgDetails?.duration ? `Valid for ${pkgDetails.duration} days` : 'Unlock premium career features'}
                  </p>
                </div>
              </div>
              {pkgDetails?.description ? (
                <p className="text-xs sm:text-sm text-slate-200 mb-4 leading-relaxed">{pkgDetails.description}</p>
              ) : null}

              <ul className="space-y-3 mt-4">
                {displayFeatures.map((feature, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-100">
                    <Check size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--color-accent-tint)' }} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs sm:text-sm mt-6 pt-4 border-t border-white/15" style={{ color: 'var(--color-accent-tint-alt)' }}>
            <Shield size={16} style={{ color: 'var(--color-accent-tint)' }} />
            <span>Secure, encrypted checkout via Razorpay</span>
          </div>
        </div>

        {/* Right Side: Order Summary & Payment Button */}
        <div className="p-7 sm:p-10 flex flex-col justify-between bg-[var(--color-card-bg)]">
          <div>
            <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--color-heading)' }}>Order Summary</h2>

            <div className="rounded-2xl p-5 mb-6 space-y-4 border border-[var(--color-border)]" style={{ backgroundColor: 'var(--color-accent-tint)' }}>
              <div className="flex justify-between items-center text-[var(--color-text-body)] text-sm sm:text-base">
                <span>{pkgDetails?.name || planName}</span>
                <span className="font-semibold" style={{ color: 'var(--color-heading)' }}>₹{baseAmount.toLocaleString('en-IN')}</span>
              </div>
              {gstRate > 0 && (
                <div className="flex justify-between items-center text-[var(--color-text-body)] text-sm sm:text-base">
                  <span>GST ({gstRate}%)</span>
                  <span className="font-semibold" style={{ color: 'var(--color-heading)' }}>₹{gstAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="pt-4 border-t border-[var(--color-border)] flex justify-between items-center">
                <span className="font-bold text-base sm:text-lg" style={{ color: 'var(--color-heading)' }}>Total Amount</span>
                <span className="font-extrabold text-2xl" style={{ color: 'var(--color-heading)' }}>
                  ₹{totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {paymentError ? (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm" style={{ color: 'var(--color-danger)' }}>
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span>{paymentError}</span>
              </div>
            ) : null}

            {paymentSuccess ? (
              <div className="mb-5 p-4 rounded-xl border flex flex-col gap-3 text-sm font-semibold" style={{ backgroundColor: 'var(--color-accent-tint)', borderColor: 'var(--color-primary)', color: 'var(--color-heading)' }}>
                <div className="flex items-center gap-3">
                  <CheckCircle2 size={20} style={{ color: 'var(--color-primary)' }} />
                  <span>Payment Verified! Activating your {planName} package...</span>
                </div>
                {(verifiedPackageKey === 'portfolio_generator' || normalizedKey.includes('portfolio')) && (
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = '/careers/portfolio';
                    }}
                    className="self-start px-4 py-2 rounded-lg text-white font-bold text-xs cursor-pointer bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)]"
                  >
                    View Portfolio
                  </button>
                )}
              </div>
            ) : null}
          </div>

          <div className="space-y-4">
            <button
              onClick={handlePayment}
              disabled={loading || totalAmount <= 0 || paymentSuccess}
              className="w-full py-4 text-white rounded-xl font-bold text-base sm:text-lg transition-all flex items-center justify-center gap-2.5 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer shadow-md bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)]"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Opening Razorpay...</span>
                </>
              ) : (
                <>
                  <Lock size={18} style={{ color: '#25B7B3' }} />
                  <span>Pay ₹{totalAmount.toLocaleString('en-IN')} Securely</span>
                </>
              )}
            </button>
            <p className="text-center text-xs text-slate-500">
              By proceeding, you agree to our Terms of Service and Privacy Policy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CandidateCheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#EAF8F7', color: '#142B50' }}>Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
