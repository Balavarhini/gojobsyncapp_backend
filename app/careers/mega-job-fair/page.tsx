'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import CandidateDashboardLayout from '../DashboardLayout';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { generateJobFairPassPdf } from '@/lib/generateJobFairPassPdf';
import {
  Ticket,
  Calendar,
  MapPin,
  CheckCircle,
  FileText,
  Printer,
  ArrowRight,
  User,
  GraduationCap,
  Download,
  ExternalLink,
  Zap,
  Globe,
  Mic,
  ShieldCheck,
  Building2,
  Clock,
  Phone,
  AlertTriangle,
  Loader2,
  FileDown,
} from 'lucide-react';
import Link from 'next/link';

export default function CandidateMegaJobFairPassPage() {
  const { candidate, isLoading } = useCandidateAuth();
  const router = useRouter();

  const [passData, setPassData] = useState<any>(null);
  const [loadingPass, setLoadingPass] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (candidate) {
      fetch(`/api/candidate/jobfair/my-pass?candidateId=${candidate.id}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          setPassData(data);
          setLoadingPass(false);
        })
        .catch(() => setLoadingPass(false));
    } else if (!isLoading) {
      setLoadingPass(false);
    }
  }, [candidate, isLoading]);

  const handlePrint = () => {
    window.print();
  };

  const isRegistered = passData?.registered;
  const isExpired =
    passData?.isExpired ||
    passData?.eventStatus === 'completed' ||
    passData?.registration?.jobFairEvent?.status === 'completed';
  const reg = passData?.registration;
  const cfg = passData?.eventConfig;

  let snap: any = {};
  if (reg?.profileSnapshot) {
    try {
      snap = JSON.parse(reg.profileSnapshot);
    } catch {}
  }

  const isFree = Boolean(
    reg?.paymentStatus === 'free' ||
    snap?.isFree === true ||
    (reg?.amount !== undefined && (Number(reg.amount) === 0 || String(reg.amount).trim() === '0')) ||
    (typeof reg?.invoiceNumber === 'string' && reg.invoiceNumber.toUpperCase().includes('FREE'))
  );

  const candidateCity = snap?.selectedCity || null;
  const candidateVenue = snap?.selectedVenue || reg?.collegeName || cfg?.megaJobFairVenue || 'Dr. M.G.R. Educational and Research Institute';
  const candidateDate = snap?.selectedEventDate || cfg?.eventDate || '12 December 2026';
  const locations: any[] = cfg?.locations || [];

  const eventTitle = cfg?.megaJobFairTitle || 'MEGA JOB FAIR 2026';
  const helpline = cfg?.megaJobFairHelpline || '9003096078';
  const fee = cfg?.megaJobFairFee ?? 99;
  const hasBundle = Boolean((candidate as any)?.hasResumePackage || (candidate as any)?.hasPortfolioPackage);

  const handleDownloadPdf = () => {
    if (!reg) return;
    try {
      setDownloadingPdf(true);
      generateJobFairPassPdf({
        candidateName: candidate?.name || 'Candidate',
        candidateEmail: candidate?.email || '',
        candidatePhone: candidate?.phone || reg?.candidateAccount?.phone || '',
        tagNumber: reg.tagNumber,
        collegeName: reg.collegeName || 'Dr. M.G.R. Educational and Research Institute',
        degree: reg.degree,
        department: reg.department,
        cgpa: reg.cgpa,
        passingYear: reg.passingYear,
        eventTitle,
        eventDate: candidateDate,
        eventTime: '09:00 AM - 05:00 PM',
        venue: candidateVenue,
        city: candidateCity,
        invoiceNumber: reg.invoiceNumber,
        amount: isFree ? 0 : reg.amount,
        isFreeRegistration: isFree,
        paymentStatus: reg.paymentStatus,
        registeredAt: reg.registeredAt,
        helpline,
        isExpired,
      });
    } catch (err) {
      console.error('Failed to generate pass PDF:', err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <CandidateDashboardLayout>
      <div className="p-4 sm:p-8 max-w-5xl mx-auto space-y-8">
        {/* Title Header - Hidden in Print */}
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-[#0077B6] to-[#00B4D8] text-white rounded-2xl shadow-lg shadow-sky-500/20">
              <Ticket size={28} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Mega Job Fair 2026 Entry Pass
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
                Official digital event credential, venue instructions, and Career Bundle tools
              </p>
            </div>
          </div>

          {isRegistered && (
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-600/25 transition-all cursor-pointer disabled:opacity-75"
                title="Download single-page vector Admit Card PDF"
              >
                {downloadingPdf ? (
                  <Loader2 size={16} className="animate-spin text-white" />
                ) : (
                  <FileDown size={16} />
                )}
                <span>Download Pass PDF</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm shadow hover:opacity-90 transition-all cursor-pointer"
                title="Print this pass to paper or Save as PDF"
              >
                <Printer size={16} />
                <span>Print Pass</span>
              </button>
            </div>
          )}
        </div>

        {loadingPass ? (
          <div className="p-16 flex items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0077B6]"></div>
          </div>
        ) : isRegistered ? (
          /* ================= REGISTERED PASS VIEW ================= */
          <div className="space-y-8">
            {/* The Official Digital Badge Card */}
            <div
              id="jobfair-digital-pass"
              className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#03045E] via-[#0077B6] to-[#0096C7] text-white p-6 sm:p-10 shadow-2xl border-4 border-white/20 print:p-8 print:shadow-none print:border-2 print:border-[#0077B6] print:rounded-2xl"
            >
              {/* Background glowing rings - hidden in print */}
              <div className="no-print absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
              <div className="no-print absolute bottom-0 left-0 w-80 h-80 bg-black/20 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

              <div className="relative z-10 space-y-6">
                {/* Header row */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/20">
                  <div className="flex items-center gap-3">
                    <img
                      src="/loooo.jpeg"
                      alt="GoJobSync Logo"
                      className="w-12 h-12 object-contain rounded-xl bg-white p-1 shadow-sm"
                    />
                    <div>
                      <span className="text-[10px] tracking-widest uppercase font-black text-sky-200 block">
                        Official Candidate Entry Credential &amp; Hall Ticket
                      </span>
                      <span className="text-xl font-black text-white">{eventTitle}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isExpired ? (
                      <span className="bg-rose-500 text-white font-black text-xs uppercase px-3.5 py-1.5 rounded-full shadow-md flex items-center gap-1.5 border border-rose-300">
                        <AlertTriangle size={14} />
                        EVENT CONCLUDED • PASS EXPIRED
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        {isFree && (
                          <span className="bg-white/20 text-white border border-white/30 font-black text-xs uppercase px-3 py-1 rounded-full shadow-sm">
                            FREE PASS
                          </span>
                        )}
                        <span className="bg-emerald-400 text-slate-950 font-black text-xs uppercase px-3 py-1 rounded-full shadow-sm flex items-center gap-1.5">
                          <CheckCircle size={14} className="fill-slate-950 text-emerald-400" />
                          ENTRY CONFIRMED
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Central Pass Details */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  {/* Left Column: Student Details */}
                  <div className="md:col-span-7 space-y-4">
                    <div>
                      <span className="text-[11px] font-bold text-sky-200 uppercase tracking-wider block">
                        Candidate Name
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                        {candidate?.name || 'Candidate'}
                      </h2>
                      <p className="text-xs text-sky-100 font-medium">{candidate?.email}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-sm print:bg-white/15">
                        <span className="text-sky-200 block text-[10px] font-bold uppercase">
                          College / Institute
                        </span>
                        <span className="font-extrabold text-white truncate block">
                          {reg.collegeName || 'Dr. M.G.R. Educational and Research Institute'}
                        </span>
                      </div>

                      <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-sm print:bg-white/15">
                        <span className="text-sky-200 block text-[10px] font-bold uppercase">
                          Degree &amp; Stream
                        </span>
                        <span className="font-extrabold text-white truncate block">
                          {reg.degree || 'B.E / B.Tech'} • {reg.department || 'Engineering'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                      <span className="flex items-center gap-1.5 text-sky-100">
                        <Calendar size={14} className="text-amber-300" />
                        <strong>{candidateDate}</strong>
                      </span>
                      <span className="flex items-center gap-1.5 text-sky-100">
                        <MapPin size={14} className="text-rose-300" />
                        <strong>{candidateVenue} {candidateCity ? `(${candidateCity})` : ''}</strong>
                      </span>
                      <span className="flex items-center gap-1.5 text-sky-100">
                        <Clock size={14} className="text-emerald-300" />
                        09:00 AM - 05:00 PM
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Unique Tag Number Pass */}
                  <div className={`md:col-span-5 bg-white text-slate-900 p-6 rounded-3xl shadow-xl flex flex-col items-center justify-center text-center space-y-3 border-2 ${isExpired ? 'border-rose-400 bg-rose-50/20' : 'border-amber-300'}`}>
                    <span className={`text-[11px] font-black uppercase tracking-widest ${isExpired ? 'text-rose-600' : 'text-[#0077B6]'}`}>
                      {isExpired ? 'Tag Number (Event Concluded)' : 'Official Event Tag Number'}
                    </span>

                    <div className={`w-full py-3 px-4 rounded-2xl border-2 border-dashed font-mono text-2xl sm:text-3xl font-black tracking-wider shadow-inner ${
                      isExpired
                        ? 'border-rose-400 text-rose-700 bg-rose-100/60 line-through opacity-85'
                        : 'border-[#0077B6] text-[#0077B6] bg-slate-50'
                    }`}>
                      {reg.tagNumber}
                    </div>

                    {isExpired ? (
                      <span className="text-[11px] font-black uppercase tracking-wider text-rose-600 bg-rose-100 border border-rose-300 px-3 py-1 rounded-full">
                        ⚠️ EXPIRED • NOT VALID AT GATE
                      </span>
                    ) : (
                      <>
                        {/* Barcode representation */}
                        <div className="w-full flex justify-center items-center gap-1 h-8 opacity-80 pt-1">
                          {[14, 28, 10, 24, 18, 32, 12, 22, 16, 26, 30, 14, 20, 28, 12, 18].map(
                            (h, i) => (
                              <div
                                key={i}
                                className="bg-slate-900 rounded-sm"
                                style={{ width: i % 3 === 0 ? '4px' : '2px', height: `${h}px` }}
                              />
                            )
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 font-semibold block">
                          Present at gate &amp; interview booths
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Gate Entry Instructions (Visible both on screen and print) */}
                <div className="p-4 rounded-2xl bg-white/10 border border-white/20 text-xs text-sky-100 space-y-1.5 print:bg-white/15">
                  <p className="font-black text-amber-200 text-xs uppercase tracking-wider">
                    📋 Gate Entry Instructions for Candidates:
                  </p>
                  <p className="leading-relaxed">
                    1. <strong>Mandatory Check-in:</strong> Carry this printed pass along with your College ID card or Government Photo ID.
                  </p>
                  <p className="leading-relaxed">
                    2. <strong>Resume Copies:</strong> Bring at least 5 to 10 printed copies of your resume for company interviews.
                  </p>
                  <p className="leading-relaxed">
                    3. <strong>Reporting Time:</strong> 08:30 AM (Gates open at 08:30 AM). Professional formal attire is mandatory.
                  </p>
                </div>

                {/* Footer notes & Invoice */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/20 text-xs">
                  <div className="flex items-center gap-2 text-sky-100">
                    <ShieldCheck size={16} className="text-emerald-300" />
                    <span>
                      Registered on {new Date(reg.registeredAt).toLocaleDateString()} • {isFree ? 'Pass Ref:' : 'Invoice:'}{' '}
                      {reg.invoiceNumber || (isFree ? 'CINV-MJF-FREE' : 'Paid')} (
                      {isFree ? 'Free Pass • ₹0' : `₹${Number(reg.amount ?? 116.82).toFixed(2)}`}
                      )
                    </span>
                  </div>

                  <span className="text-amber-200 font-bold flex items-center gap-1">
                    <Phone size={13} /> Helpline: {helpline}
                  </span>
                </div>
              </div>
            </div>

            {/* Career Bundle Section - Hidden in Print */}
            <div className="no-print bg-white dark:bg-[#121626] rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 dark:border-white/10 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Zap size={20} className="text-amber-500" />
                    {hasBundle ? 'Your Unlocked Career Bundle Tools' : 'Career Preparation Tools (Optional Upgrade)'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {hasBundle
                      ? 'Activated for your candidate account — prepare your resume and interview before the fair!'
                      : 'Your official Event Pass & Tag ID is active! You can optionally upgrade to unlock ATS Resume Builder, AI Mock Interviews, and Portfolio Website.'}
                  </p>
                </div>
                {hasBundle ? (
                  <span className="text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-3 py-1 rounded-full uppercase">
                    UNLOCKED
                  </span>
                ) : (
                  <span className="text-xs font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 px-3 py-1 rounded-full uppercase">
                    OPTIONAL UPGRADE (₹99)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Tool 1: ATS Resume Builder */}
                <Link
                  href="/careers/ats-resume"
                  className="group p-5 rounded-2xl bg-gradient-to-br from-sky-50 to-blue-50/50 dark:from-white/5 dark:to-white/[0.02] border border-sky-100 dark:border-white/10 hover:border-[#0077B6] transition-all flex flex-col justify-between space-y-4 hover:shadow-md"
                >
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-[#0077B6] text-white flex items-center justify-center shadow-md shadow-sky-600/20">
                      <FileText size={20} />
                    </div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base group-hover:text-[#0077B6] transition-colors">
                      Dynamic ATS Resume Builder
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Build an ATS-optimized professional resume with real-time scoring and unlimited PDF downloads.
                    </p>
                  </div>
                  <div className="text-xs font-bold text-[#0077B6] flex items-center gap-1 pt-2">
                    Open Resume Builder <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>

                {/* Tool 2: AI Mock Interview */}
                <Link
                  href="/careers/mock-interview"
                  className="group p-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50/50 dark:from-white/5 dark:to-white/[0.02] border border-indigo-100 dark:border-white/10 hover:border-indigo-600 transition-all flex flex-col justify-between space-y-4 hover:shadow-md"
                >
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
                      <Mic size={20} />
                    </div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base group-hover:text-indigo-600 transition-colors">
                      AI Mock Interview Practice
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Practice real domain interview questions with AI feedback before meeting recruiters.
                    </p>
                  </div>
                  <div className="text-xs font-bold text-indigo-600 flex items-center gap-1 pt-2">
                    Start Mock Interview <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>

                {/* Tool 3: Personal Portfolio Website */}
                <Link
                  href="/careers/my-website"
                  className="group p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/50 dark:from-white/5 dark:to-white/[0.02] border border-emerald-100 dark:border-white/10 hover:border-emerald-600 transition-all flex flex-col justify-between space-y-4 hover:shadow-md"
                >
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
                      <Globe size={20} />
                    </div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base group-hover:text-emerald-600 transition-colors">
                      Live Portfolio Website
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Showcase your projects, certificates, and code links directly to hiring managers.
                    </p>
                  </div>
                  <div className="text-xs font-bold text-emerald-600 flex items-center gap-1 pt-2">
                    View My Portfolio <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              </div>
            </div>

            {/* Other Job Fair Locations - Hidden in Print */}
            {locations.length > 0 && (
              <div className="no-print bg-white dark:bg-[#121626] rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 dark:border-white/10 space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin size={20} className="text-[#0077B6]" />
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">
                    All Scheduled Job Fair Locations &amp; Editions
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {locations.map((loc: any, idx: number) => (
                    <div
                      key={loc.id || idx}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-slate-900 dark:text-white text-base">
                          {loc.city}
                        </span>
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                            loc.isComingSoon
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {loc.isComingSoon ? 'Coming Soon' : 'Confirmed'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                        📍 {loc.venue}
                      </p>
                      <p className="text-xs font-bold text-[#0077B6] dark:text-sky-400 flex items-center gap-1.5 pt-1">
                        <Calendar size={13} /> {loc.eventDate}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ================= UNREGISTERED INVITATION VIEW ================= */
          <div className="space-y-8">
            <div className="bg-white dark:bg-[#121626] rounded-3xl p-8 sm:p-12 shadow-sm border border-slate-200/80 dark:border-white/10 text-center max-w-3xl mx-auto space-y-6">
              <div className="w-20 h-20 bg-sky-100 dark:bg-sky-500/20 text-[#0077B6] dark:text-sky-400 rounded-3xl mx-auto flex items-center justify-center shadow-lg">
                <Ticket size={40} />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-500 bg-amber-50 dark:bg-amber-950/50 px-3 py-1 rounded-full">
                  Upcoming Flagship Event
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  Register for {eventTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
                  500+ top companies across multiple cities. Get your official entry Tag ID and unlock your complete Career Bundle for just ₹{fee} (+ 18% GST).
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => router.push('/careers/mega-job-fair/register')}
                  className="px-8 py-4 bg-gradient-to-r from-[#0077B6] to-[#0096C7] hover:opacity-90 text-white font-extrabold text-sm rounded-2xl shadow-xl shadow-sky-600/25 transition-all transform active:scale-95 cursor-pointer inline-flex items-center gap-2"
                >
                  <span>Register Now (₹{fee} + 18% GST)</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>

            {/* Multi-Location Schedule Cards */}
            {locations.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-xl flex items-center gap-2">
                    <MapPin size={22} className="text-[#0077B6]" />
                    Job Fair Locations &amp; Dates
                  </h3>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Select your city during registration
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {locations.map((loc: any, idx: number) => (
                    <div
                      key={loc.id || idx}
                      className="p-6 rounded-3xl bg-white dark:bg-[#121626] border-2 border-slate-200 dark:border-white/10 hover:border-[#0077B6] dark:hover:border-sky-500 transition-all shadow-sm space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-black text-xl text-slate-900 dark:text-white">
                            {loc.city}
                          </span>
                          <span
                            className={`text-xs font-black uppercase px-2.5 py-1 rounded-full ${
                              loc.isComingSoon
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                            }`}
                          >
                            {loc.isComingSoon ? '⏳ Coming Soon (Pre-Reg)' : '✅ Confirmed Edition'}
                          </span>
                        </div>

                        <p className="text-sm text-slate-600 dark:text-slate-300 font-medium flex items-center gap-1.5">
                          <Building2 size={15} className="text-[#0077B6] shrink-0" />
                          <span>{loc.venue}</span>
                        </p>

                        <p className="text-xs font-bold text-slate-700 dark:text-slate-400 flex items-center gap-1.5">
                          <Calendar size={14} className="text-[#0077B6]" />
                          <span>Event Date: <strong className={loc.isComingSoon ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}>{loc.eventDate}</strong></span>
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                          Tag Prefix: <strong className="font-mono text-slate-800 dark:text-slate-200">{loc.tagCode}</strong>
                        </span>
                        <button
                          onClick={() => router.push('/careers/mega-job-fair/register')}
                          className="px-4 py-2 bg-gradient-to-r from-[#0077B6] to-[#0096C7] hover:opacity-90 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-1.5 transition-all"
                        >
                          <span>{loc.isComingSoon ? 'Pre-Register' : 'Register Now'}</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Global Print Media Styles to guarantee 1 single A4 Page */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          body, html {
            background: white !important;
            color: black !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print,
          header,
          footer,
          nav,
          .candidate-mobile-header,
          .candidate-bottom-nav,
          .candidate-sidebar {
            display: none !important;
          }
          .candidate-main {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }
          #jobfair-digital-pass {
            margin: 0 auto !important;
            width: 100% !important;
            max-width: 190mm !important;
            border: 3px solid #0077B6 !important;
            border-radius: 20px !important;
            box-shadow: none !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </CandidateDashboardLayout>
  );
}
