'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase,
  User,
  X,
  ArrowRight,
  Star,
  Sparkles,
  Calendar,
  MapPin,
  Phone,
  CheckCircle2,
  Building2,
  Layers,
} from 'lucide-react';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { useEmployerAuth } from '@/context/EmployerAuthContext';
import { useAuth } from '@/context/AuthContext';

interface PopupConfig {
  id?: string;
  standardPopupActive: boolean;
  megaJobFairActive: boolean;
  megaJobFairBannerActive?: boolean;
  megaJobFairTitle?: string;
  megaJobFairSubtitle?: string;
  megaJobFairVenue?: string;
  eventDate?: string;
  megaJobFairFee?: number;
  megaJobFairEmployerFee?: number;
  megaJobFairJobseekerActive?: boolean;
  megaJobFairEmployerActive?: boolean;
  megaJobFairHelpline?: string;
  megaJobFairWebsite?: string;
  posterImageUrl?: string;
  domains?: string;
  tagPrefix?: string;
  locations?: any[];
}

const POPUP_CONFIG_CACHE_KEY = 'gjs_popup_config_cache';

const DEFAULT_POPUP_FALLBACK: PopupConfig = {
  standardPopupActive: true,
  megaJobFairActive: true,
  megaJobFairTitle: 'MEGA JOB FAIR 2026',
  megaJobFairSubtitle: '500+ Companies | Tech & Non-Tech Domains',
  megaJobFairVenue: 'Dr. M.G.R. Educational and Research Institute',
  eventDate: '12 December 2026',
  megaJobFairFee: 99,
  megaJobFairEmployerFee: 499,
  megaJobFairJobseekerActive: true,
  megaJobFairEmployerActive: true,
  megaJobFairHelpline: '7305940312',
  megaJobFairWebsite: 'www.gojobsync.com',
  posterImageUrl: '/images/jobfair/poster-1792568579095.png',
  domains:
    'IT & Software, Engineering & Manufacturing, Automobile & Automotive Components, Logistics & Supply Chain, HR & Recruitment, Banking, Finance & Accounting, Sales & Marketing, BPO & Customer Support, Healthcare & Pharmaceuticals, Retail, FMCG & E-Commerce',
  locations: [
    {
      id: 'loc-chennai',
      city: 'Chennai',
      venue: 'Dr. M.G.R. Educational and Research Institute',
      eventDate: '12 December 2026',
      isComingSoon: false,
      status: 'confirmed',
      feeAmount: 99,
      tagCode: 'MGR',
    },
    {
      id: 'loc-coimbatore',
      city: 'Coimbatore',
      venue: 'Top Engineering College Campus',
      eventDate: 'Coming Soon',
      isComingSoon: true,
      status: 'coming_soon',
      feeAmount: 99,
      tagCode: 'CBE',
    },
  ],
};

export default function HomePopup() {
  const [mounted, setMounted] = useState(false);
  const [config, setConfig] = useState<PopupConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [currentPopup, setCurrentPopup] = useState<'megaJobFair' | 'standard' | null>(null);
  const userClosedRef = useRef(false);
  const router = useRouter();

  // Authentication states across all user types (Jobseeker, Employer, CRM Staff)
  const { candidate, isAuthenticated: isCandidateAuth } = useCandidateAuth();
  const { employer } = useEmployerAuth();
  const { user, isAuthenticated: isCrmAuth } = useAuth();

  const isUserLoggedIn = Boolean(
    candidate ||
    isCandidateAuth ||
    employer ||
    user ||
    isCrmAuth
  );

  const checkIsLoggedIn = () => {
    if (candidate || isCandidateAuth || employer || user || isCrmAuth) return true;
    if (typeof window !== 'undefined') {
      try {
        if (localStorage.getItem('crm_user') || localStorage.getItem('employer_token')) return true;
        const cookies = document.cookie || '';
        if (
          cookies.includes('candidate_token=') ||
          cookies.includes('token=') ||
          cookies.includes('employer_token=')
        ) {
          return true;
        }
      } catch {}
    }
    return false;
  };

  useEffect(() => {
    setMounted(true);

    // Clean up any legacy dismissal flag from sessionStorage
    try {
      sessionStorage.removeItem('gjs_home_popup_dismissed');
    } catch {}

    // Synchronously read local cache on client mount
    let initialConfig: PopupConfig | null = null;
    try {
      const cached = localStorage.getItem(POPUP_CONFIG_CACHE_KEY);
      if (cached) {
        initialConfig = JSON.parse(cached);
      }
    } catch {}

    const cfg = initialConfig || DEFAULT_POPUP_FALLBACK;
    setConfig(cfg);

    const loggedIn = checkIsLoggedIn();

    // Show popup on mount if active
    if (!userClosedRef.current) {
      if (cfg.megaJobFairActive) {
        setCurrentPopup('megaJobFair');
        setIsOpen(true);
      } else if (cfg.standardPopupActive && !loggedIn) {
        // Standard "Who are you? Jobseeker or Employer" is strictly for non-logged-in visitors
        setCurrentPopup('standard');
        setIsOpen(true);
      }
    }

    // Fetch latest configuration with zero delay in background
    fetch('/api/popup-config', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: PopupConfig | null) => {
        if (data) {
          setConfig(data);
          try {
            localStorage.setItem(POPUP_CONFIG_CACHE_KEY, JSON.stringify(data));
          } catch {}

          // If the user already closed the popup during this view, do NOT re-open
          if (userClosedRef.current) return;

          const isUserNowLoggedIn = checkIsLoggedIn();

          if (data.megaJobFairActive) {
            setCurrentPopup('megaJobFair');
            setIsOpen(true);
          } else if (data.standardPopupActive && !isUserNowLoggedIn) {
            setCurrentPopup('standard');
            setIsOpen(true);
          } else {
            setIsOpen(false);
          }
        }
      })
      .catch(() => {
        // Silently retain cached config if offline or dev server is restarting
      });
  }, [candidate, isCandidateAuth, employer, user, isCrmAuth]);

  const isLoggedIn = isUserLoggedIn || checkIsLoggedIn();

  if (
    !mounted ||
    !config ||
    (!config.megaJobFairActive && !config.standardPopupActive) ||
    (currentPopup === 'standard' && isLoggedIn)
  ) {
    return null;
  }

  // Mega Job Fair Registration Actions
  const handleJobseekerJobFair = () => {
    userClosedRef.current = true;
    setIsOpen(false);
    router.push('/careers/mega-job-fair/register');
  };

  const handleEmployerJobFair = () => {
    userClosedRef.current = true;
    setIsOpen(false);
    router.push('/employer/mega-job-fair/register');
  };

  // Close Mega Job Fair: close cleanly with single popup (no second popup)
  const handleCloseMegaJobFair = () => {
    userClosedRef.current = true;
    setIsOpen(false);
  };

  // Standard Popup Actions
  const handleStandardJobseeker = () => {
    userClosedRef.current = true;
    setIsOpen(false);
    router.push('/careers/register');
  };

  const handleStandardEmployer = () => {
    userClosedRef.current = true;
    setIsOpen(false);
    router.push('/post-job');
  };

  const handleCloseStandard = () => {
    userClosedRef.current = true;
    setIsOpen(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[999999] flex items-center justify-center p-3 sm:p-5"
          style={{ background: 'rgba(3, 7, 18, 0.75)', backdropFilter: 'blur(8px)' }}
        >
          <AnimatePresence mode="wait">
            {/* ================= MODE 1: MEGA JOB FAIR POPUP ================= */}
            {currentPopup === 'megaJobFair' && (
              <motion.div
                key="home-popup-mega-job-fair"
                initial={{ scale: 0.92, opacity: 0, y: 25 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.92, opacity: 0, y: 20 }}
                transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto overflow-x-hidden bg-white dark:bg-[#0B0D17] text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-sky-400/30 dark:border-white/10"
                style={{
                  boxShadow: '0 25px 60px -15px rgba(0, 119, 182, 0.35)',
                }}
              >
                {/* Close button */}
                <button
                  onClick={handleCloseMegaJobFair}
                  id="home-popup-close"
                  aria-label="Close popup"
                  className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full bg-slate-900/60 hover:bg-slate-900 text-white backdrop-blur-md transition-all z-50 cursor-pointer shadow-md"
                >
                <X size={18} />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Poster Visual Column */}
                <div className="md:col-span-5 bg-gradient-to-br from-white via-[#F0F7FF] to-[#E0F2FE] border-b md:border-b-0 md:border-r border-sky-100 p-6 flex flex-col items-center justify-center relative overflow-hidden text-center min-h-[280px] md:min-h-full">
                  {/* Soft homepage-matching slight blue glow circles */}
                  <div className="absolute -top-12 -left-12 w-52 h-52 bg-sky-300/25 blur-3xl rounded-full pointer-events-none" />
                  <div className="absolute -bottom-12 -right-12 w-52 h-52 bg-indigo-300/20 blur-3xl rounded-full pointer-events-none" />

                  {/* Stamp badge */}
                  <div className="relative z-10 mb-3">
                    <span className="inline-block bg-gradient-to-r from-rose-500 to-red-600 text-white text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-md border border-rose-400/30 animate-pulse">
                      ★ Official Announcement ★
                    </span>
                  </div>

                  {/* Real Poster Image Render */}
                  <div className="relative z-10 w-full max-w-[270px] aspect-[1/1] rounded-2xl overflow-hidden shadow-[0_18px_40px_-12px_rgba(0,119,182,0.22)] border-2 border-white ring-1 ring-sky-200/80 bg-white group">
                    <img
                      src={config.posterImageUrl || '/images/jobfair/poster-1792568579095.png'}
                      alt="Mega Job Fair 2026 Official Poster"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  {/* Helpline & Website footer */}
                  <div className="relative z-10 mt-4 text-slate-800 text-xs space-y-1">
                    <div className="flex items-center justify-center gap-1.5 font-bold">
                      <Phone size={13} className="text-[#0077B6]" />
                      <span>Helpline: {config.megaJobFairHelpline || '7305940312'}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-[#0077B6]">
                      {config.megaJobFairWebsite || 'www.gojobsync.com'}
                    </div>
                  </div>
                </div>

                {/* Details & Role Selection Column */}
                <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                  {/* Top Branding & Title */}
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <img
                        src="/loooo.jpeg"
                        alt="GoJobSync Logo"
                        className="w-5 h-5 object-contain rounded-full border border-sky-400/30 shadow-sm"
                      />
                      <span className="text-xs font-extrabold tracking-wider text-[#0077B6] uppercase">
                        GoJobSync Mega Event
                      </span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                      {config.megaJobFairTitle || 'MEGA JOB FAIR 2026'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-1">
                      {config.megaJobFairSubtitle || '500+ Companies | Tech & Non-Tech Domains'}
                    </p>
                  </div>

                  {/* Event Highlights Grid / Multi-Location Display */}
                  {config.locations && config.locations.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        <span className="flex items-center gap-1.5">
                          <MapPin size={13} className="text-[#0077B6]" />
                          Scheduled Locations & Dates
                        </span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold">
                          {config.locations.length} Cities
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {config.locations.map((loc: any, idx: number) => (
                          <div
                            key={loc.id || idx}
                            className="p-3 rounded-2xl bg-sky-50/70 dark:bg-white/5 border border-sky-100 dark:border-white/10 flex items-start gap-2.5"
                          >
                            <div className="p-1.5 rounded-lg bg-[#0077B6]/10 text-[#0077B6] dark:text-sky-400 shrink-0 mt-0.5">
                              <MapPin size={15} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-extrabold text-slate-900 dark:text-white text-xs truncate">
                                  {loc.city}
                                </span>
                                <span
                                  className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                    loc.isComingSoon
                                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  }`}
                                >
                                  {loc.isComingSoon ? 'Soon' : 'Confirmed'}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                                {loc.venue}
                              </span>
                              <span className="text-[11px] font-bold text-[#0077B6] dark:text-sky-400 block pt-0.5">
                                📅 {loc.eventDate}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-2xl bg-sky-50/80 dark:bg-white/5 border border-sky-100 dark:border-white/10 flex items-start gap-2.5">
                        <div className="p-2 rounded-xl bg-[#0077B6]/10 text-[#0077B6] dark:text-sky-400 shrink-0">
                          <Calendar size={18} />
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                            Date
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                            {config.eventDate || '12 December 2026'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-indigo-50/80 dark:bg-white/5 border border-indigo-100 dark:border-white/10 flex items-start gap-2.5">
                        <div className="p-2 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                          <MapPin size={18} />
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                            Venue
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate block">
                            {config.megaJobFairVenue || 'Dr. M.G.R. University'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Sectors Preview Pill Box */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      <Building2 size={14} className="text-[#0077B6]" />
                      <span>500+ Companies Across 10 Domains:</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {config.domains ||
                        'IT & Software, Engineering, Automobile, Logistics, HR, Finance, Sales, BPO, Healthcare, Retail'}
                    </p>
                  </div>

                  {/* Special Offer Callout */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-sky-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {(config.megaJobFairFee ?? 99) === 0 ? (
                          <>
                            Official <strong>Entry Pass &amp; Candidate Tag ID</strong> Included
                          </>
                        ) : (
                          <>
                            Registration includes <strong>Full Career Bundle Unlock</strong>
                          </>
                        )}
                      </span>
                    </div>
                    <span className="bg-emerald-600 text-white text-xs font-black px-2.5 py-1 rounded-xl shrink-0 shadow-sm">
                      {(config.megaJobFairFee ?? 99) === 0 ? 'FREE REGISTRATION' : `₹${config.megaJobFairFee ?? 99} + 18% GST`}
                    </span>
                  </div>

                  {/* Action Buttons: Choose Role */}
                  {(() => {
                    const isJobseekerActive = config.megaJobFairJobseekerActive !== false;
                    const isEmployerActive = config.megaJobFairEmployerActive !== false;

                    if (!isJobseekerActive && !isEmployerActive) {
                      return (
                        <div className="p-4 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-center space-y-1">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                            🔒 Registrations Temporarily Closed
                          </span>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            Online registrations for Jobseekers and Employers are currently paused. For enquiries, call Helpline: <strong>{config.megaJobFairHelpline || '9003096078'}</strong>
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2.5 pt-1">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center">
                          {isJobseekerActive && isEmployerActive ? 'Choose Your Registration' : isJobseekerActive ? 'Jobseeker Registration Open' : 'Company Booth Registration Open'}
                        </span>

                        <div className={`grid gap-3 ${isJobseekerActive && isEmployerActive ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                          {/* Jobseeker Button */}
                          {isJobseekerActive && (
                            <button
                              onClick={handleJobseekerJobFair}
                              id="mjf-register-jobseeker"
                              className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-[#0077B6] to-[#0096C7] hover:from-[#023E8A] hover:to-[#0077B6] text-white font-bold shadow-lg shadow-sky-600/25 transition-all transform active:scale-95 cursor-pointer text-left"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-white/20 text-white shrink-0">
                                  <User size={18} />
                                </div>
                                <div>
                                  <span className="block text-xs font-extrabold leading-tight">
                                    I'm a Jobseeker
                                  </span>
                                  <span className="block text-[10px] text-sky-100 font-medium">
                                    {(config.megaJobFairFee ?? 99) === 0 ? 'Get Free Entry Pass & Tag ID' : `Get Pass & Bundle (₹${config.megaJobFairFee ?? 99} + 18% GST)`}
                                  </span>
                                </div>
                              </div>
                              <ArrowRight size={16} />
                            </button>
                          )}

                          {/* Employer Button */}
                          {isEmployerActive && (
                            <button
                              onClick={handleEmployerJobFair}
                              id="mjf-register-employer"
                              className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-900 dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/20 text-white font-bold border border-slate-700/50 transition-all transform active:scale-95 cursor-pointer text-left"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                                  <Briefcase size={18} />
                                </div>
                                <div>
                                  <span className="block text-xs font-extrabold leading-tight text-white">
                                    I'm an Employer / Company
                                  </span>
                                  <span className="block text-[10px] text-amber-300 font-medium">
                                    {(config.megaJobFairEmployerFee ?? 499) === 0
                                      ? 'Free Company Registration • 2 Free Job Posts'
                                      : `Booth From ₹${config.megaJobFairEmployerFee ?? 499} + GST • 2 Free Job Posts`}
                                  </span>
                                </div>
                              </div>
                              <ArrowRight size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= MODE 2: CLASSIC WELCOME POPUP ================= */}
          {currentPopup === 'standard' && !isLoggedIn && (
            <motion.div
              key="home-popup-standard-welcome"
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="relative w-full max-w-2xl max-h-[95vh] overflow-y-auto overflow-x-hidden bg-white/95 dark:bg-[#12121E]/95 backdrop-blur-xl border border-[#2563EB]/20 dark:border-white/10 shadow-2xl rounded-3xl p-8"
            >
              {/* Close button */}
              <button
                onClick={handleCloseStandard}
                id="home-popup-close-standard"
                aria-label="Close popup"
                className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors z-50 cursor-pointer"
              >
                <X size={18} />
              </button>

              {/* Header */}
              <div className="text-center mb-8">
                <div className="flex items-center justify-center gap-2.5 mb-4">
                  <img
                    src="/loooo.jpeg"
                    alt="GoJobSync Logo"
                    className="w-9 h-9 object-contain rounded-full border border-slate-200 dark:border-white/10 shadow-sm"
                  />
                  <span className="text-slate-900 dark:text-white font-extrabold text-xl tracking-tight">
                    GoJob<span className="text-[#0077B6]">Sync</span>
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
                  Welcome! Who are you?
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Tell us who you are so we can tailor your experience.
                </p>
              </div>

              {/* Role cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Jobseeker Card */}
                <motion.button
                  id="home-popup-jobseeker"
                  onClick={handleStandardJobseeker}
                  whileHover={{
                    scale: 1.02,
                    borderColor: '#0077B6',
                    boxShadow: '0 4px 12px rgba(0, 119, 182, 0.15)',
                  }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-white dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/10 rounded-2xl p-6 text-left flex flex-col gap-3 transition-all cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-sky-100 dark:bg-sky-500/20 text-[#0284c7] dark:text-sky-400 flex items-center justify-center">
                    <User size={24} />
                  </div>

                  <div>
                    <span className="font-bold text-slate-900 dark:text-white text-base">
                      I'm a Jobseeker
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      Find jobs, get resume scores & boost your career
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 bg-sky-50 dark:bg-sky-500/10 text-[#0284c7] dark:text-sky-400 px-2.5 py-1 rounded-full text-xs font-semibold w-fit">
                    <Star size={12} className="fill-[#0284c7] dark:fill-sky-400" />
                    Free ATS Resume
                  </div>

                  <div className="text-[#0284c7] dark:text-sky-400 font-bold text-xs flex items-center justify-end gap-1 mt-auto pt-2">
                    Get Started <ArrowRight size={14} />
                  </div>
                </motion.button>

                {/* Employer Card */}
                <motion.button
                  id="home-popup-employer"
                  onClick={handleStandardEmployer}
                  whileHover={{
                    scale: 1.02,
                    borderColor: '#334155',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.1)',
                  }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-white dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/10 rounded-2xl p-6 text-left flex flex-col gap-3 transition-all cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 flex items-center justify-center">
                    <Briefcase size={24} />
                  </div>

                  <div>
                    <span className="font-bold text-slate-900 dark:text-white text-base">
                      I'm an Employer
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      Post jobs, discover top talent & hire faster
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-full text-xs font-semibold w-fit">
                    <Star size={12} className="fill-slate-700 dark:fill-slate-300" />
                    Post Jobs & Find Talent
                  </div>

                  <div className="text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-end gap-1 mt-auto pt-2">
                    Get Started <ArrowRight size={14} />
                  </div>
                </motion.button>
              </div>

              {/* Footer note */}
              <p className="text-slate-500 dark:text-slate-400 text-center mt-6 text-xs">
                Already have an account?{' '}
                <button
                  onClick={() => {
                    setIsOpen(false);
                    router.push('/careers/login');
                  }}
                  className="text-[#0284c7] dark:text-sky-400 font-bold hover:underline cursor-pointer"
                >
                  Sign In
                </button>
              </p>
            </motion.div>
          )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
