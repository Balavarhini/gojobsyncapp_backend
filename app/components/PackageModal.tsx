'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, Zap, Shield, Loader2, FileText, Globe } from 'lucide-react';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PackageModalProps {
  packageType: 'resume' | 'portfolio';
  candidateId: string;
  onClose: () => void;
  onSuccess: () => void;
}

const PACKAGE_CONFIG = {
  resume: {
    name: 'ATS Resume Package',
    planName: 'ATS Resume Check',
    price: 49,
    color: '#25B7B3',
    gradientFrom: '#142B50',
    gradientTo: '#203C70',
    icon: <FileText size={28} color="white" />,
    tagline: 'Get your ATS score, expert feedback & a professionally generated resume PDF',
    features: [
      'AI-powered ATS Score (0–100)',
      'Detailed keyword gap analysis',
      'Strength & improvement tips',
      'ATS-optimised resume PDF (90+ score template)',
      'PDF delivered to your email',
      'Auto-sync to your GoJobSync profile',
    ],
  },
  portfolio: {
    name: 'Portfolio Package',
    planName: 'Dynamic Portfolio',
    price: 49,
    color: '#25B7B3',
    gradientFrom: '#142B50',
    gradientTo: '#203C70',
    icon: <Globe size={28} color="white" />,
    tagline: 'Get a beautiful public portfolio URL to share with recruiters',
    features: [
      'Public portfolio URL (gojobsync.com/portfolio/you)',
      'Premium personal website design',
      'Skills, experience & project showcase',
      'SEO optimised — rank on Google',
      'Direct contact links for recruiters',
      'Lifetime access',
    ],
  },
} as const;

export default function PackageModal({ packageType, candidateId, onClose, onSuccess }: PackageModalProps) {
  const config = PACKAGE_CONFIG[packageType];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dbPackages, setDbPackages] = useState<any[]>([]);
  const [selectedDbPackageId, setSelectedDbPackageId] = useState<string>('default');

  useEffect(() => {
    // We use a self-invoking async function inside useState/useEffect to fetch
    fetch('/api/packages')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) {
          const candidatePkgs = d.filter((p: any) => p.packageType === 'candidate' && p.isActive);
          const matching = candidatePkgs.filter((p: any) => {
            const f = p.features || '[]';
            if (f.includes('__FOCUS__:all')) return true;
            
            if (packageType === 'resume') {
               return f.includes('__FOCUS__:resume') || f.includes('__FOCUS__:ats_resume');
            }
            if (packageType === 'portfolio') {
               return f.includes('__FOCUS__:portfolio');
            }
            return false;
          });
          setDbPackages(matching);
        }
      })
      .catch(console.error);
  }, [packageType]);

  const loadRazorpay = () => new Promise<boolean>(resolve => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  const handlePay = async () => {
    setLoading(true);
    setError('');

    try {
      const isLoaded = await loadRazorpay();
      if (!isLoaded) {
        setError('Failed to load payment gateway.');
        setLoading(false);
        return;
      }

      const isDefault = selectedDbPackageId === 'default';
      const selectedDbPackage = isDefault ? null : dbPackages.find(p => p.id === selectedDbPackageId);
      const finalPrice = selectedDbPackage ? selectedDbPackage.price : config.price;
      const finalPlanName = selectedDbPackage ? selectedDbPackage.name : config.planName;

      const res = await fetch('/api/candidate/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          amount: finalPrice, 
          planName: finalPlanName, 
          candidateId,
          packageId: isDefault ? undefined : selectedDbPackageId 
        })
      });
      
      const order = await res.json();
      
      if (order.error) {
        setError(order.error);
        setLoading(false);
        return;
      }

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: 'INR',
        name: 'The jobsync Candidates',
        description: `Payment for ${finalPlanName}`,
        order_id: order.orderId,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch('/api/candidate/checkout/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                candidateId
              })
            });
            
            const verifyData = await verifyRes.json();
            
            if (verifyData.success) {
              onSuccess();
            } else {
              setError('Payment verification failed: ' + (verifyData.error || 'Unknown error'));
              setLoading(false);
            }
          } catch (e) {
            setError('Error verifying payment.');
            setLoading(false);
          }
        },
        prefill: {
          name: '',
          email: '',
          contact: ''
        },
        modal: {
          ondismiss: function () {
            setError('Payment was cancelled. You can retry whenever you are ready.');
            setLoading(false);
          },
        },
        theme: {
          color: '#142B50'
        }
      };
      
      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        setError(`Payment Failed: ${response.error.description}`);
        setLoading(false);
      });
      rzp.open();
      
    } catch (error) {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        key="package-modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          backdropFilter: 'blur(12px)', background: 'rgba(1,10,24,0.8)',
        }}
        onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="w-full max-w-[480px] relative bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-xl shadow-[0_30px_80px_rgba(0,0,0,0.6)] max-h-[85vh] flex flex-col"
        >
          {/* Header gradient bar */}
          <div 
            className="shrink-0 p-5 sm:p-8 sm:pb-6"
            style={{ background: `linear-gradient(135deg, ${config.gradientFrom}, ${config.gradientTo})` }}
          >
            <button
              onClick={onClose}
              id={`package-modal-close-${packageType}`}
              className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 border-none rounded-full cursor-pointer text-white transition-colors z-10"
            >
              <X size={15} />
            </button>

            <div style={{
              width: 56, height: 56, borderRadius: 16,
              background: 'rgba(255,255,255,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: '0.875rem',
            }}>
              {config.icon}
            </div>

            <h2 style={{ color: 'white', fontWeight: 800, fontSize: '1.4rem', marginBottom: 4, letterSpacing: '-0.02em' }}>
              {config.name}
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.88rem', lineHeight: 1.5 }}>
              {config.tagline}
            </p>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-8 sm:pt-6 overflow-y-auto custom-scrollbar">
            {/* Features */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.5rem' }}>
              {config.features.map((f, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle size={15} color={config.color} fill={`${config.color}25`} />
                  <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.88rem' }}>{f}</span>
                </div>
              ))}
            </div>

            {/* Price Selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', margin: 0, fontWeight: 600 }}>Select a Plan:</p>
              
              {[
                { id: 'default', name: config.name, description: 'Standard Plan', price: config.price, isBundle: false },
                ...dbPackages.map(pkg => {
                  const isBundle = pkg.features && pkg.features.includes('__FOCUS__:all');
                  return { 
                    id: pkg.id, 
                    name: isBundle ? '⭐ ' + pkg.name : pkg.name, 
                    description: isBundle 
                        ? 'Unlock EVERYTHING: ATS Resume (5 scans), Dynamic Portfolio (Lifetime), and AI Mock Interview (3 times). Best Value!' 
                        : (pkg.description || 'Premium Package'), 
                    price: pkg.price,
                    isBundle 
                  };
                })
              ].map(pkg => (
                <label key={pkg.id} className="relative overflow-hidden flex items-center justify-between p-3 sm:p-4 rounded-xl cursor-pointer transition-all duration-200" style={{
                  background: pkg.isBundle 
                     ? (selectedDbPackageId === pkg.id ? 'rgba(250,204,21,0.1)' : 'rgba(250,204,21,0.05)') 
                     : (selectedDbPackageId === pkg.id ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.02)'),
                  border: `1px solid ${pkg.isBundle 
                     ? (selectedDbPackageId === pkg.id ? '#facc15' : 'rgba(250,204,21,0.3)') 
                     : (selectedDbPackageId === pkg.id ? config.color : 'rgba(255,255,255,0.1)')}`,
                }}>
                  {pkg.isBundle && (
                     <div style={{ position: 'absolute', top: 0, right: 0, background: '#facc15', color: 'black', fontSize: '0.65rem', fontWeight: 800, padding: '2px 8px', borderBottomLeftRadius: 8 }}>
                       BEST VALUE!
                     </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <input 
                      type="radio" 
                      name="plan" 
                      checked={selectedDbPackageId === pkg.id}
                      onChange={() => setSelectedDbPackageId(pkg.id)}
                      style={{ accentColor: pkg.isBundle ? '#facc15' : config.color, width: 16, height: 16 }}
                    />
                    <div>
                      <div style={{ color: pkg.isBundle ? '#facc15' : 'white', fontWeight: 600, fontSize: '0.95rem' }}>{pkg.name}</div>
                      <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', maxWidth: pkg.isBundle ? 260 : 220, lineHeight: 1.3, marginTop: 4 }}>{pkg.description}</div>
                    </div>
                  </div>
                  <div style={{ color: 'white', fontWeight: 800, fontSize: '1.25rem', paddingLeft: 10 }}>
                    ₹{pkg.price}
                  </div>
                </label>
              ))}
            </div>

            {/* Security note */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: '1rem' }}>
              <Shield size={13} color="rgba(255,255,255,0.3)" />
              <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.78rem' }}>
                Secured by Razorpay — 100% safe & encrypted
              </span>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
                borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1rem',
                color: '#ef4444', fontSize: '0.85rem',
              }}>
                {error}
              </div>
            )}

            {/* Pay button */}
            <button
              id={`package-pay-btn-${packageType}`}
              onClick={handlePay}
              disabled={loading}
              style={{
                width: '100%', padding: '1rem', borderRadius: 14,
                background: `linear-gradient(135deg, ${config.gradientFrom}, ${config.gradientTo})`,
                border: 'none', color: 'white', fontWeight: 800, fontSize: '1rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                opacity: loading ? 0.8 : 1,
                boxShadow: `0 8px 30px ${config.color}40`,
                transition: 'transform 0.2s',
              }}
              onMouseEnter={e => { if (!loading) (e.currentTarget.style.transform = 'translateY(-2px)'); }}
              onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              {loading ? (
                <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> Processing...</>
              ) : (
                <><Zap size={18} fill="white" /> Pay ₹{selectedDbPackageId === 'default' ? config.price : dbPackages.find(p => p.id === selectedDbPackageId)?.price} & Unlock Now</>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </AnimatePresence>
  );
}
