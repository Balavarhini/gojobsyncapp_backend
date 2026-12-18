'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import {
  Calendar,
  MapPin,
  Phone,
  CheckCircle,
  Building2,
  GraduationCap,
  FileText,
  User,
  Mail,
  Lock,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Zap,
  Check,
  ChevronDown,
  Upload,
} from 'lucide-react';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { validateEmail } from '@/lib/emailValidator';

export default function MegaJobFairRegisterPage() {
  const router = useRouter();
  const { candidate, refreshProfile } = useCandidateAuth();

  const [popupConfig, setPopupConfig] = useState<any>(null);
  const [locationsList, setLocationsList] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [colleges, setColleges] = useState<any[]>([]);

  // Registration Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    collegeName: '',
    degree: '',
    department: '',
    cgpa: '',
    passingYear: '',
    skills: '',
    experience: 'Fresher',
    location: '',
    resumeUrl: '',
  });

  // Pre-fill only actual saved candidate profile info if already logged in
  useEffect(() => {
    if (candidate) {
      setFormData((prev) => ({
        ...prev,
        name: candidate.name || prev.name,
        email: candidate.email || prev.email,
        phone: candidate.phone || prev.phone,
        collegeName: (candidate as any).collegeName || (candidate as any).educations?.[0]?.college || prev.collegeName,
        degree: (candidate as any).degree || (candidate as any).educations?.[0]?.degree || prev.degree,
        department: (candidate as any).department || prev.department,
        cgpa: (candidate as any).cgpa || (candidate as any).educations?.[0]?.cgpa || prev.cgpa,
        passingYear: (candidate as any).passingYear || (candidate as any).educations?.[0]?.year || prev.passingYear,
        location: candidate.location || prev.location,
        skills: candidate.skills
          ? typeof candidate.skills === 'string'
            ? candidate.skills.replace(/[[\]"]/g, '')
            : prev.skills
          : prev.skills,
        experience: candidate.experience || prev.experience,
      }));
    }
  }, [candidate]);

  const POPUP_CONFIG_CACHE_KEY = 'gjs_popup_config_cache';

  // Fetch Popup & Colleges Config with instant Local Cache
  useEffect(() => {
    // 1. Immediately read synchronously from local cache on mount (0ms latency)
    try {
      const cached = localStorage.getItem(POPUP_CONFIG_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed) {
          setPopupConfig(parsed);
          if (Array.isArray(parsed.locations) && parsed.locations.length > 0) {
            setLocationsList(parsed.locations);
            setSelectedLocation(parsed.locations[0]);
          }
        }
      }
    } catch {}

    // 2. Fetch latest config from server and update local cache
    fetch('/api/popup-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setPopupConfig(data);
          try {
            localStorage.setItem(POPUP_CONFIG_CACHE_KEY, JSON.stringify(data));
          } catch {}
          const locs =
            Array.isArray(data.locations) && data.locations.length > 0
              ? data.locations
              : [
                  {
                    id: 'loc-chennai',
                    city: 'Chennai',
                    venue: data.megaJobFairVenue || 'Dr. M.G.R. Educational and Research Institute',
                    eventDate: data.eventDate || '12 December 2026',
                    isComingSoon: false,
                    status: 'confirmed',
                    tagCode: 'MGR',
                    feeAmount: data.megaJobFairFee !== undefined ? Number(data.megaJobFairFee) : 0,
                  },
                  {
                    id: 'loc-coimbatore',
                    city: 'Coimbatore',
                    venue: 'Top Engineering College Campus',
                    eventDate: 'Coming Soon',
                    isComingSoon: true,
                    status: 'coming_soon',
                    tagCode: 'CBE',
                    feeAmount: data.megaJobFairFee !== undefined ? Number(data.megaJobFairFee) : 0,
                  },
                ];
          setLocationsList(locs);
          setSelectedLocation(locs[0]);
        }
      })
      .catch(() => {
        // Silently retain cached config if offline or dev server is restarting
      });

    fetch('/api/campus/colleges')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setColleges(data);
      })
      .catch(() => {});
  }, []);

  const eventTitle = popupConfig?.megaJobFairTitle || 'MEGA JOB FAIR 2026';
  const eventDate = popupConfig?.eventDate || '12 December 2026';
  const venue = popupConfig?.megaJobFairVenue || 'Dr. M.G.R. University';
  const helpline = popupConfig?.megaJobFairHelpline || '7305940312';
  const posterUrl = popupConfig?.posterImageUrl || '/images/jobfair/poster-1792568579095.png';
  const fee = popupConfig?.megaJobFairFee !== undefined ? Number(popupConfig.megaJobFairFee) : 0;
  const isClosed = popupConfig && popupConfig.megaJobFairJobseekerActive === false;
  const gstRate = 18;
  const gstAmount = Number(((fee * gstRate) / 100).toFixed(2));
  const totalAmount = Number((fee + gstAmount).toFixed(2));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isClosed) {
      alert('Online Student & Jobseeker registrations for Mega Job Fair 2026 are currently closed.');
      return;
    }

    if (!formData.name || !formData.email || !formData.phone) {
      alert('Please fill in your name, email, and phone number.');
      return;
    }

    const emailResult = validateEmail(formData.email);
    if (!emailResult.isValid) {
      alert(emailResult.error || 'Please enter a valid email address.');
      return;
    }

    if (!candidate && (!formData.password || formData.password.length < 6)) {
      alert('Please enter a password with at least 6 characters.');
      return;
    }

    if (fee > 0 && (typeof window === 'undefined' || !(window as any).Razorpay)) {
      alert('Payment gateway is loading. Please wait 2 seconds and try again.');
      return;
    }

    setLoading(true);

    try {
      // 1. Create Order & Candidate Account in backend
      const res = await fetch('/api/candidate/jobfair/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: candidate?.id || null,
          ...formData,
          selectedLocationId: selectedLocation?.id,
          selectedCity: selectedLocation?.city,
          selectedVenue: selectedLocation?.venue,
          selectedEventDate: selectedLocation?.eventDate,
          selectedTagCode: selectedLocation?.tagCode,
        }),
      });

      const orderData = await res.json();

      if (orderData.error) {
        alert(orderData.error);
        setLoading(false);
        return;
      }

      // Free Registration flow (No payment gateway)
      if (orderData.isFree) {
        if (!candidate) {
          localStorage.setItem(
            'candidate_user',
            JSON.stringify({
              id: orderData.candidateId,
              name: formData.name,
              email: formData.email,
              phone: formData.phone,
              skills: formData.skills,
              location: formData.location,
              hasResumePackage: false,
              hasPortfolioPackage: false,
              hasHrContactPackage: false,
              megaJobFairTag: orderData.tagNumber,
            })
          );
        }

        if (refreshProfile) {
          await refreshProfile();
        }

        alert(
          `🎉 Mega Job Fair Registration Confirmed!\nYour Official Tag Number is: ${orderData.tagNumber}\nYour Digital Entry Pass is ready in your profile!`
        );

        window.location.href = '/careers/mega-job-fair';
        return;
      }

      // 2. Launch Razorpay Checkout Modal
      const options = {
        key: orderData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: 'INR',
        name: 'GoJobSync',
        description: `${eventTitle} - ${selectedLocation?.city || 'Tamil Nadu'} Pass`,
        image: 'https://gojobsync.com/favicon.ico',
        order_id: orderData.orderId,
        handler: async function (response: any) {
          try {
            // 3. Verify Payment & Unlock Career Bundle
            const verifyRes = await fetch('/api/candidate/jobfair/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                candidateId: orderData.candidateId,
                collegeName: formData.collegeName,
                degree: formData.degree,
                department: formData.department,
                cgpa: formData.cgpa,
                passingYear: formData.passingYear,
                selectedLocationId: selectedLocation?.id,
                selectedCity: selectedLocation?.city,
                selectedVenue: selectedLocation?.venue,
                selectedEventDate: selectedLocation?.eventDate,
                selectedTagCode: selectedLocation?.tagCode,
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyData.success) {
              // Store session in localStorage if candidate wasn't already logged in
              if (!candidate) {
                localStorage.setItem(
                  'candidate_user',
                  JSON.stringify({
                    id: orderData.candidateId,
                    name: formData.name,
                    email: formData.email,
                    phone: formData.phone,
                    skills: formData.skills,
                    location: formData.location,
                    hasResumePackage: true,
                    hasPortfolioPackage: true,
                  })
                );
              }

              if (refreshProfile) {
                await refreshProfile();
              }

              alert(
                `🎉 Registration Confirmed!\nYour Official Tag Number is: ${verifyData.tagNumber}\nYour full Career Bundle is now unlocked!`
              );

              // Navigate directly to the Candidate Mega Job Fair Pass Dashboard
              window.location.href = '/careers/mega-job-fair';
            } else {
              alert(
                'Payment verification failed: ' + (verifyData.error || 'Please contact support')
              );
              setLoading(false);
            }
          } catch (err) {
            console.error('Verification error:', err);
            alert('An error occurred while confirming payment. Please contact support.');
            setLoading(false);
          }
        },
        prefill: {
          name: formData.name,
          email: formData.email,
          contact: formData.phone,
        },
        theme: {
          color: '#0077B6',
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      console.error('Order creation error:', err);
      alert('Failed to initiate payment: ' + (err.message || 'Unknown error'));
      setLoading(false);
    }
  };

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={() => setRazorpayLoaded(true)}
      />

      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-sky-50/30 to-slate-100 text-slate-900 py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
          {/* Top Navigation Row: Back Button & Brand */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.history.length > 1) {
                  router.back();
                } else {
                  router.push('/');
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white hover:bg-slate-50 active:scale-95 text-slate-700 hover:text-slate-900 text-xs sm:text-sm font-bold shadow-sm border border-slate-200 transition-all hover:-translate-x-0.5 cursor-pointer group"
            >
              <ArrowLeft size={16} className="text-slate-500 group-hover:text-slate-900 transition-transform group-hover:-translate-x-0.5" />
              <span>Back</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 hover:text-[#0077B6] shadow-sm border border-slate-200 transition-all"
            >
              <img
                src="/loooo.jpeg"
                alt="GoJobSync Logo"
                className="w-5 h-5 object-contain rounded-full border border-sky-200 shadow-xs"
              />
              <span className="hidden sm:inline font-extrabold tracking-wide text-slate-800">GoJobSync Home</span>
            </Link>
          </div>

          {/* Header Banner Section */}
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#03045E] via-[#0077B6] to-[#0096C7] text-white p-6 sm:p-10 shadow-2xl">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              {/* Left Info */}
              <div className="md:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined' && window.history.length > 1) {
                        router.back();
                      } else {
                        router.push('/');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 active:scale-95 text-white px-3 py-1 rounded-full text-xs font-bold backdrop-blur-sm transition-all hover:-translate-x-0.5 cursor-pointer border border-white/20 shadow-xs"
                    title="Go Back"
                  >
                    <ArrowLeft size={13} />
                    <span>Back</span>
                  </button>

                  <div className="inline-flex items-center gap-2 bg-amber-400 text-slate-950 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow">
                    <Zap size={14} className="fill-slate-950" />
                    Official Student & Jobseeker Registration
                  </div>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                  {eventTitle}
                </h1>

                <p className="text-sky-100 text-sm sm:text-base font-medium max-w-2xl">
                  {fee === 0 ? (
                    <>
                      500+ Top Tech &amp; Core Companies Hiring! <strong>Free Registration Active</strong> — Get your instant Official Entry Pass &amp; Candidate Tag ID for direct interview entry at venue!
                    </>
                  ) : (
                    <>
                      500+ Top Tech &amp; Core Companies Hiring! Register for just ₹{fee} and unlock your
                      complete <strong>Career Bundle</strong> (Dynamic Resume Builder + AI Mock
                      Interview + Personal Portfolio Website).
                    </>
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs sm:text-sm">
                  <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-xl backdrop-blur-sm">
                    <Calendar size={16} className="text-amber-300" />
                    <span className="font-bold">{eventDate}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-xl backdrop-blur-sm">
                    <MapPin size={16} className="text-rose-300" />
                    <span className="font-bold">{venue}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-xl backdrop-blur-sm">
                    <Phone size={16} className="text-emerald-300" />
                    <span className="font-bold">{helpline}</span>
                  </div>
                </div>
              </div>

              {/* Right Poster Thumbnail */}
              <div className="md:col-span-4 flex justify-center md:justify-end">
                <div className="relative w-48 sm:w-56 aspect-[1/1] rounded-2xl overflow-hidden shadow-2xl border-4 border-white/20 bg-slate-900 transform md:rotate-2 hover:rotate-0 transition-transform duration-300">
                  {posterUrl ? (
                    <img
                      src={posterUrl}
                      alt="Mega Job Fair 2026 Poster"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800/90 animate-pulse text-sky-200 p-4 text-center">
                      <div className="w-8 h-8 rounded-full border-2 border-sky-400 border-t-transparent animate-spin mb-2" />
                      <span className="text-[11px] font-bold text-sky-200">Loading Official Poster...</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Form and Pricing Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Form Column */}
            <div className="lg:col-span-8">
              <form
                onSubmit={handleSubmit}
                className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-200/80 space-y-8"
              >
                {isClosed && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3">
                    <span className="text-base">🔒</span>
                    <div>
                      <strong className="block text-sm font-bold text-rose-950">Online Student Registrations Closed</strong>
                      <span>Candidate pass registrations for this Mega Job Fair edition are currently closed. For enquiries or spot registration details, please contact helpline: <strong>{helpline}</strong>.</span>
                    </div>
                  </div>
                )}
                {/* Step 1: Location & City Selector */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-[#0077B6] to-[#00B4D8] text-white shadow-sm">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-slate-900">Select Job Fair City & Venue</h2>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-sky-100 text-[#0077B6]">
                          Step 1 of 3
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Choose which job fair location edition you wish to attend
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {locationsList.map((loc) => {
                      const isSelected = selectedLocation?.id === loc.id;
                      return (
                        <div
                          key={loc.id}
                          onClick={() => {
                            setSelectedLocation(loc);
                            if (loc.venue && !formData.collegeName.includes('(')) {
                              setFormData((prev) => ({
                                ...prev,
                                location: `${loc.city}, Tamil Nadu`,
                              }));
                            }
                          }}
                          className={`relative p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                            isSelected
                              ? 'border-[#0077B6] bg-sky-50/70 shadow-md ring-2 ring-[#0077B6]/20'
                              : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-slate-900 text-base">
                                  {loc.city}
                                </span>
                                <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                  {loc.tagCode}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 mt-1 font-medium flex items-center gap-1.5">
                                <Building2 size={13} className="text-[#0077B6] shrink-0" />
                                <span className="truncate">{loc.venue}</span>
                              </p>
                            </div>

                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'border-[#0077B6] bg-[#0077B6] text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isSelected && <Check size={12} strokeWidth={3} />}
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                            <div className="flex items-center gap-1.5 font-bold">
                              <Calendar size={13} className="text-[#0077B6]" />
                              <span
                                className={loc.isComingSoon ? 'text-amber-600' : 'text-slate-800'}
                              >
                                {loc.eventDate}
                              </span>
                            </div>

                            <span
                              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                loc.isComingSoon
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              }`}
                            >
                              {loc.isComingSoon ? '⏳ Coming Soon' : '✅ Confirmed'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: Candidate Account Details */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <div className="p-2 rounded-xl bg-sky-100 text-[#0077B6]">
                      <User size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">Personal Information</h2>
                      <p className="text-xs text-slate-500">
                        {candidate
                          ? 'Logged in with existing GoJobSync candidate account'
                          : 'Your account will be automatically created or linked for candidate access'}
                      </p>
                    </div>
                  </div>

                  {!candidate && (
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-sky-50/90 border border-sky-100 flex items-start gap-3">
                      <div className="p-1.5 rounded-xl bg-[#0077B6]/10 text-[#0077B6] shrink-0 mt-0.5">
                        <Zap size={16} />
                      </div>
                      <div className="text-xs text-slate-700 leading-relaxed">
                        <span className="font-bold text-[#0077B6]">Already registered on our Jobseeker Portal?</span>{' '}
                        You can enter your same login <span className="font-semibold text-slate-900">Email Address</span> and <span className="font-semibold text-slate-900">Password</span> below to proceed directly and complete your payment.
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                        placeholder="John Doe"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        disabled={!!candidate}
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6] disabled:bg-slate-100 disabled:cursor-not-allowed"
                        placeholder="john.doe@gmail.com"
                      />
                      {!candidate && (
                        <p className="mt-1 text-[11px] text-slate-500">
                          Existing Jobseeker user? Enter your registered email ID.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Mobile Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                        placeholder="9876543210"
                      />
                    </div>

                    {!candidate && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Set Account Password *
                          </label>
                          <span className="text-[10px] font-semibold text-[#0077B6] bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                            New / Existing
                          </span>
                        </div>
                        <input
                          type="password"
                          required
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                          placeholder="Min 6 characters or existing password"
                        />
                        <div className="mt-2 p-2.5 rounded-xl bg-sky-50/90 border border-sky-100 text-xs text-sky-950 flex items-start gap-2">
                          <Zap size={14} className="text-[#0077B6] shrink-0 mt-0.5" />
                          <p className="leading-snug text-[11px] text-slate-700">
                            <strong className="text-[#0077B6]">Already have a Jobseeker account?</strong> Enter your same login password to link your account and pay.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className={candidate ? 'sm:col-span-2' : ''}>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Current City / Location
                      </label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                        placeholder="Chennai, Tamil Nadu"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Academic Profile */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <div className="p-2 rounded-xl bg-indigo-100 text-indigo-600">
                      <GraduationCap size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">Academic Information</h2>
                      <p className="text-xs text-slate-500">
                        Companies at the job fair screen candidates based on college, degree, and
                        CGPA
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        College / University Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.collegeName}
                        onChange={(e) => setFormData({ ...formData, collegeName: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                        placeholder="e.g. Dr. M.G.R. Educational and Research Institute"
                      />
                      {colleges.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <span className="text-[11px] text-slate-400 font-medium">Quick pick:</span>
                          {colleges.slice(0, 4).map((c: any) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setFormData({ ...formData, collegeName: c.name })}
                              className="text-[11px] bg-slate-100 hover:bg-sky-100 text-slate-700 hover:text-[#0077B6] px-2 py-0.5 rounded-md transition-colors"
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Degree / Course
                        </label>
                        <select
                          value={formData.degree}
                          onChange={(e) => setFormData({ ...formData, degree: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6] bg-white"
                        >
                          <option value="B.E / B.Tech">B.E / B.Tech</option>
                          <option value="M.E / M.Tech">M.E / M.Tech</option>
                          <option value="BCA / MCA">BCA / MCA</option>
                          <option value="B.Sc / M.Sc">B.Sc / M.Sc</option>
                          <option value="B.Com / M.Com">B.Com / M.Com</option>
                          <option value="BBA / MBA">BBA / MBA</option>
                          <option value="Diploma">Diploma (Polytechnic)</option>
                          <option value="Arts & Science">Arts & Science</option>
                          <option value="Other">Other Degree</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Department / Branch
                        </label>
                        <input
                          type="text"
                          value={formData.department}
                          onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                          placeholder="e.g. Computer Science, Mechanical, ECE"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Year of Passing
                        </label>
                        <select
                          value={formData.passingYear}
                          onChange={(e) => setFormData({ ...formData, passingYear: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6] bg-white"
                        >
                          <option value="2027">2027 (Upcoming)</option>
                          <option value="2026">2026 (Final Year)</option>
                          <option value="2025">2025</option>
                          <option value="2024">2024</option>
                          <option value="2023">2023</option>
                          <option value="2022">2022 or earlier</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          CGPA / Percentage
                        </label>
                        <input
                          type="text"
                          value={formData.cgpa}
                          onChange={(e) => setFormData({ ...formData, cgpa: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                          placeholder="e.g. 8.2 CGPA or 80%"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Skills & Resume */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">Skills & Profile Link</h2>
                      <p className="text-xs text-slate-500">
                        Help recruiters match you with relevant tech and core domain openings
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Key Skills (Comma Separated)
                    </label>
                    <input
                      type="text"
                      value={formData.skills}
                      onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                      placeholder="e.g. React, Node.js, Python, AutoCad, Sales, Finance"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Experience Level
                      </label>
                      <select
                        value={formData.experience}
                        onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6] bg-white"
                      >
                        <option value="Fresher">Fresher (0 Years)</option>
                        <option value="0 - 1 Year">0 - 1 Year</option>
                        <option value="1 - 3 Years">1 - 3 Years</option>
                        <option value="3+ Years">3+ Years</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Resume Google Drive / Cloud URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={formData.resumeUrl}
                        onChange={(e) => setFormData({ ...formData, resumeUrl: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                        placeholder="https://drive.google.com/..."
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={loading || isClosed}
                  className={`w-full py-4 px-6 rounded-2xl text-white font-extrabold text-base shadow-xl flex items-center justify-center gap-3 transition-all transform active:scale-[0.99] ${
                    isClosed
                      ? 'bg-slate-400 cursor-not-allowed opacity-80'
                      : 'bg-gradient-to-r from-[#0077B6] via-[#0096C7] to-[#023E8A] hover:opacity-95 shadow-sky-600/25 cursor-pointer disabled:opacity-70'
                  }`}
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : isClosed ? (
                    <span>🔒 Registrations Currently Closed</span>
                  ) : (
                    <>
                      <span>
                        {fee === 0
                          ? 'Complete Free Registration (Instant Pass)'
                          : `Pay ₹${totalAmount.toFixed(2)} & Complete Registration`}
                      </span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Sidebar Pricing & Value Card */}
            <div className="lg:col-span-4 space-y-6">
              {/* Order Summary */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h3 className="font-extrabold text-slate-900 text-base">Registration Summary</h3>
                  <span className="text-xs font-black bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full">
                    {fee === 0 ? 'FREE PASS' : 'ALL-IN-ONE PASS'}
                  </span>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>{eventTitle} Digital Pass</span>
                    <span className="font-bold text-slate-900">
                      {fee === 0 ? <span className="text-emerald-600 font-black">FREE (₹0)</span> : `₹${fee.toFixed(2)}`}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-slate-600">
                    <span>Full Career Bundle Access</span>
                    <span className={`uppercase text-xs font-bold ${fee === 0 ? 'text-slate-400 font-semibold' : 'text-emerald-600 font-bold'}`}>
                      {fee === 0 ? 'Optional Upgrade (₹99)' : 'Included (Free)'}
                    </span>
                  </div>

                  {selectedLocation && (
                    <div className="p-3 rounded-2xl bg-sky-50 border border-sky-100 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#0077B6] block">
                        Selected Job Fair Edition
                      </span>
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-900 text-sm">
                          📍 {selectedLocation.city}
                        </span>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          selectedLocation.isComingSoon ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {selectedLocation.isComingSoon ? 'Coming Soon' : 'Confirmed'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 truncate">
                        {selectedLocation.venue}
                      </p>
                      <span className="text-xs font-bold text-[#0077B6] block pt-0.5">
                        📅 {selectedLocation.eventDate}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-slate-600">
                    <span>GST (18%)</span>
                    <span className="font-bold text-slate-900">
                      {fee === 0 ? '₹0.00' : `+₹${gstAmount.toFixed(2)}`}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-base font-black text-slate-900">
                    <span>{fee === 0 ? 'Registration Fee' : 'Total Amount (Incl. 18% GST)'}</span>
                    <span className="text-2xl text-[#0077B6]">
                      {fee === 0 ? (
                        <span className="text-emerald-600 font-black">FREE</span>
                      ) : (
                        `₹${totalAmount.toFixed(2)}`
                      )}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-sky-50 border border-sky-100 space-y-2.5">
                  <div className="text-xs font-black text-[#0077B6] uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle size={14} /> What You Receive Instantly:
                  </div>
                  <ul className="text-xs text-slate-700 space-y-2">
                    <li className="flex items-start gap-2">
                      <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                      <span><strong>Unique Digital Tag Number Pass</strong> for offline entry</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                      <span><strong>Dynamic ATS Resume Builder</strong> with unlimited PDF downloads</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                      <span><strong>AI Mock Interview Practice</strong> tailored to your target job</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                      <span><strong>Personal Portfolio Website</strong> hosted on GoJobSync</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                      <span>Official <strong>{fee === 0 ? 'Digital Confirmation Pass' : 'Tax Invoice Receipt'}</strong> delivered to your email</span>
                    </li>
                  </ul>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400 justify-center">
                  <ShieldCheck size={16} className="text-emerald-600" />
                  <span>
                    {fee === 0
                      ? 'Instant Confirmation • 100% Free Pass'
                      : '256-Bit SSL Encrypted Razorpay Checkout'}
                  </span>
                </div>
              </div>

              {/* Event Help Box */}
              <div className="bg-slate-900 text-white rounded-3xl p-6 space-y-3">
                <span className="text-amber-400 text-xs font-black uppercase tracking-wider block">
                  Need Help Registering?
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Have questions about the venue, date, or participating company streams? Call our
                  official helpline:
                </p>
                <div className="flex items-center gap-2 font-black text-white text-base">
                  <Phone size={18} className="text-emerald-400" />
                  <span>{helpline}</span>
                </div>
                <div className="text-[11px] text-slate-400 pt-1">
                  Venue: {venue} • {eventDate}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
