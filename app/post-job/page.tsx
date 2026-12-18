'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { COUNTRIES } from '@/lib/countries';
import { State, City } from 'country-state-city';
import { 
  ArrowLeft, CheckCircle2, Circle, Eye, EyeOff, Check, Search, MapPin, Users, Loader2, Building2,
  Play, ShieldCheck, CreditCard, LayoutDashboard, Briefcase, ChevronRight, ChevronLeft, X, Video, HelpCircle, CheckCircle, ExternalLink, Zap, ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Footer from '@/components/landing/Footer';
import Navbar from '@/components/landing/Navbar';
import { INDUSTRIES } from '@/lib/constants';
import { useEmployerAuth } from '@/context/EmployerAuthContext';

const SearchableSelect = ({ options, value, onChange, placeholder, disabled = false, required = false }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt: any) => opt.label.toLowerCase().includes(search.toLowerCase()));
  const selectedOption = options.find((opt: any) => opt.value === value);

  return (
    <div className="relative" ref={dropdownRef}>
      <div 
        className={`w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm flex justify-between items-center cursor-pointer transition-colors dark:text-[#F8FAFC] ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${!selectedOption && required ? 'text-slate-400' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span>{selectedOption ? selectedOption.label : placeholder}</span>
        <svg className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
      </div>
      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          <div className="sticky top-0 p-2 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700">
            <input 
              type="text" 
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] text-slate-900 dark:text-[#F8FAFC]"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          {filteredOptions.length > 0 ? filteredOptions.map((opt: any) => (
            <div 
              key={opt.value} 
              className="px-4 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-[#F8FAFC]"
              onClick={() => {
                onChange(opt.value);
                setIsOpen(false);
                setSearch("");
              }}
            >
              {opt.label}
            </div>
          )) : (
            <div className="px-4 py-3 text-sm text-slate-500 text-center">No results found</div>
          )}
        </div>
      )}
    </div>
  );
};

export default function EmployerRegistration() {
  const router = useRouter();
  const { login: employerLogin, employer, logout: employerLogout } = useEmployerAuth();
  const [isWizardActive, setIsWizardActive] = useState(false);
  const [activeTab, setActiveTab] = useState<'enquiry' | 'register'>('register');

  // Auto-open wizard if linked with registration param
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (
        params.get('register') === '1' ||
        params.get('signup') === '1' ||
        params.get('mode') === 'register'
      ) {
        setIsWizardActive(true);
      }
    }
  }, []);

  // Video & Step-by-step Walkthrough Modal
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [guideModalTab, setGuideModalTab] = useState<'video' | 'steps'>('video');
  const [currentGuideSlide, setCurrentGuideSlide] = useState(0);
  const [customVideoUrl, setCustomVideoUrl] = useState('');
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleCloseVideoModal = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setShowVideoModal(false);
  };

  // Company Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form State
  const [selectedCountryCode, setSelectedCountryCode] = useState('IN');
  const [selectedStateCode, setSelectedStateCode] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [address, setAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [industry, setIndustry] = useState('');
  const [customIndustry, setCustomIndustry] = useState('');
  const [about, setAbout] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [username, setUsername] = useState('');
  const [useEmailAsUsername, setUseEmailAsUsername] = useState(false);
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);

  // OTP State
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpSuccess, setOtpSuccess] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Resend countdown timer
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  const prevStep = () => {
    if (step === 1) {
      setIsWizardActive(false);
    } else {
      setStep((s) => Math.max(s - 1, 1));
    }
  };

  // Step 2 Continue → Send OTP
  const handleStep2Continue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workEmail) {
      setOtpError('Please enter your work email in Step 1 first.');
      return;
    }
    setOtpLoading(true);
    setOtpError('');
    setOtpSuccess('');
    try {
      const res = await fetch('/api/employer/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: workEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || 'Failed to send OTP. Please try again.');
        setOtpLoading(false);
        return;
      }
      setOtp(['', '', '', '', '', '']);
      setResendCountdown(60);
      setStep(3);
    } catch {
      setOtpError('Network error. Please check your connection.');
    }
    setOtpLoading(false);
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCountdown > 0 || !workEmail) return;
    setOtpLoading(true);
    setOtpError('');
    try {
      const res = await fetch('/api/employer/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: workEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || 'Failed to resend OTP.');
      } else {
        setOtp(['', '', '', '', '', '']);
        setResendCountdown(60);
        setOtpSuccess('OTP resent! Please check your inbox.');
      }
    } catch {
      setOtpError('Network error. Please try again.');
    }
    setOtpLoading(false);
  };

  // Verify OTP
  const handleVerifyOtp = async () => {
    const otpCode = otp.join('');
    if (otpCode.length < 6) {
      setOtpError('Please enter the complete 6-digit OTP.');
      return;
    }
    setVerifyLoading(true);
    setOtpError('');
    try {
      // 1. Verify OTP
      const verifyRes = await fetch('/api/employer/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: workEmail, otp: otpCode }),
      });
      const verifyData = await verifyRes.json();

      if (!verifyRes.ok) {
        setOtpError(verifyData.error || 'Invalid OTP. Please try again.');
        setVerifyLoading(false);
        return;
      }

      // 2. Register User
      const countryData = COUNTRIES.find(c => c.code === selectedCountryCode) || COUNTRIES[0];
      const fullContactPhone = `${countryData.dialCode} ${contactPhone}`.trim();

      const resolvedIndustry = industry === 'Other' ? customIndustry.trim() : industry;

      const registerRes = await fetch('/api/employer/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName, gstNumber, address: `${address}, ${selectedCity}, ${State.getStateByCodeAndCountry(selectedStateCode, selectedCountryCode)?.name || selectedStateCode}`, contactPerson, contactPhone: fullContactPhone,
          country: selectedCountryCode, email: workEmail, password, industry: resolvedIndustry, about
        }),
      });
      const registerData = await registerRes.json();

      if (!registerRes.ok) {
        setOtpError(registerData.error || 'Registration failed. Email might already exist.');
        setVerifyLoading(false);
        return;
      }

      if (registerData.token && typeof window !== 'undefined') {
        localStorage.setItem('employer_token', registerData.token);
      }

      // 3. Optional secondary login check
      try {
        const loginRes = await fetch('/api/employer/login', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: workEmail, password }),
        });
        const loginData = await loginRes.json();
        if (loginData.token && typeof window !== 'undefined') {
          localStorage.setItem('employer_token', loginData.token);
        }
      } catch (e) {
        // Ignored as register already sets session
      }

      // 4. Success - redirect
      setIsWizardActive(false);
      window.location.href = '/employer/dashboard';

    } catch {
      setOtpError('Network error. Please try again.');
    }
    setVerifyLoading(false);
  };

  // Password Validation
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  const hasLength = password.length >= 8 && password.length <= 40;

  const handleOtpChange = (index: number, value: string) => {
    if (!/^[0-9]?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setOtpError('');
    // Auto-focus next input
    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const timelineSteps = [
    { num: 1, label: 'Fill company details & GST info' },
    { num: 2, label: 'Set your login credentials' },
    { num: 3, label: 'Verify OTP & agree to terms' },
    { num: 4, label: 'Access your recruiter dashboard' },
  ];

  const activelyHiring = [
    {
      initials: 'TN', color: 'bg-blue-100 text-blue-700',
      name: 'TechNova Solutions', industry: 'Information Technology • Software',
      employees: '2,400+ Employees', location: 'Chennai',
      skills: ['React', 'Node.js', 'Cloud'], jobs: 24, featured: true
    },
    {
      initials: 'FC', color: 'bg-orange-100 text-orange-700',
      name: 'Finbridge Capital', industry: 'Banking & Finance • FinTech',
      employees: '850 Employees', location: 'Mumbai',
      skills: ['Finance', 'Risk', 'Analytics'], jobs: 11, featured: false
    },
    {
      initials: 'MC', color: 'bg-green-100 text-green-700',
      name: 'MediCore Health', industry: 'Healthcare • Pharmaceuticals',
      employees: '5,200+ Employees', location: 'Bangalore',
      skills: ['Clinical', 'R&D', 'Biotech'], jobs: 18, featured: true
    },
    {
      initials: 'SC', color: 'bg-pink-100 text-pink-700',
      name: 'SwiftCommerce', industry: 'E-Commerce • Retail Tech',
      employees: '1,100 Employees', location: 'Hyderabad',
      skills: ['Operations', 'Logistics', 'Product'], jobs: 9, featured: false
    },
    {
      initials: 'AM', color: 'bg-gray-200 text-gray-700',
      name: 'Axiom Manufacturing', industry: 'Manufacturing • Engineering',
      employees: '3,800 Employees', location: 'Chennai',
      skills: ['Mechanical', 'QA', 'Supply Chain'], jobs: 7, featured: false
    },
    {
      initials: 'EP', color: 'bg-purple-100 text-purple-700',
      name: 'EduPath Learning', industry: 'Education • Ed-Tech',
      employees: '620 Employees', location: 'Delhi',
      skills: ['Teaching', 'Curriculum', 'Content'], jobs: 15, featured: false
    }
  ];

  const employerStepsData = [
    {
      step: 1,
      title: "Register & Verify Company",
      shortTitle: "1. Register & Verify",
      badge: "Quick 2-Min Setup",
      tagline: "Create your verified employer profile with work email & GST",
      icon: Building2,
      color: "from-blue-600 to-cyan-500",
      accentBg: "bg-blue-500/10 text-blue-600 dark:text-cyan-400 border-blue-500/20",
      description: "Provide your registered company name, industry, GST / Tax ID, and official work email. Verify instantly using a secure 6-digit OTP sent to your inbox — no paperwork delays.",
      bulletPoints: [
        "Instant OTP verification via corporate email",
        "GSTIN / Tax ID verified automatically for compliant invoices",
        "Secure encrypted password credentials",
        "Immediate activation — no waiting period"
      ],
      mockupTitle: "Company Setup & OTP Verification",
      mockupSub: "Fast, paperless onboarding with corporate email verification"
    },
    {
      step: 2,
      title: "Recruiter Dashboard Console",
      shortTitle: "2. Recruiter Console",
      badge: "Full Hiring Control",
      tagline: "Dedicated control center for applicants, pipelines & candidates",
      icon: LayoutDashboard,
      color: "from-indigo-600 to-blue-600",
      accentBg: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
      description: "Access your centralized recruitment dashboard to post openings, view applicant resumes, filter by skills and experience, and manage your hiring pipeline in real-time.",
      bulletPoints: [
        "Live applicant tracking system (ATS) pipeline",
        "Direct candidate resume view & download",
        "Filter by skills, years of experience, and expected salary",
        "Track interview schedules and shortlist status"
      ],
      mockupTitle: "Recruiter Command Center",
      mockupSub: "Track applications, filter candidates, and monitor jobs live"
    },
    {
      step: 3,
      title: "Choose Plan & Pay via Razorpay",
      shortTitle: "3. Choose Plan & Pay",
      badge: "Transparent Pricing",
      tagline: "Instant job posting quota activation with automated GST tax invoices",
      icon: CreditCard,
      color: "from-purple-600 to-indigo-600",
      accentBg: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
      description: "Choose a flexible employer package (Standard, Classified, or Hot Vacancy) matching your hiring needs. Pay securely through Razorpay with Instant GST Invoice download.",
      bulletPoints: [
        "100% secure Razorpay gateway (Cards, UPI, NetBanking)",
        "Automated downloadable GST Tax Invoice for company claims",
        "Instant credit allocation — job post goes live immediately",
        "Zero auto-debit traps or lock-in contracts"
      ],
      mockupTitle: "Secure Razorpay Checkout",
      mockupSub: "Choose transparent plans with instant GST input tax credits"
    },
    {
      step: 4,
      title: "Publish Job & Receive Qualified Resumes",
      shortTitle: "4. Post & Hire",
      badge: "Instant Talent Flow",
      tagline: "Live to 10,000+ active candidates with AI-powered candidate matching",
      icon: Briefcase,
      color: "from-emerald-600 to-teal-500",
      accentBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
      description: "Create vacancies in minutes with our role templates and AI JD generator. Matching candidate applications start landing on your dashboard instantly.",
      bulletPoints: [
        "AI-assisted job description and requirements builder",
        "Instant distribution to 10,000+ active job seekers",
        "Email & SMS alerts sent to matched candidates",
        "Direct candidate chat and interview call scheduling"
      ],
      mockupTitle: "Live Job Listing & Applications",
      mockupSub: "AI-matched candidate resumes delivered directly to your inbox"
    }
  ];

  return (
    <main className="font-sans flex flex-col relative overflow-x-hidden bg-[#F8FAFC] dark:bg-[#0B0B14] transition-colors duration-300 min-h-screen">

      {!isWizardActive ? (
        <section className="flex-1 relative flex flex-col pb-24">
          <Navbar />

          <div className="relative flex-1 w-full px-4 sm:px-6 lg:px-8 pb-16 max-w-7xl mx-auto z-10 mt-24 sm:mt-28">
            {/* Grid Background */}
            <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{ backgroundImage: `linear-gradient(rgba(0, 119, 182, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 119, 182, 0.05) 1px, transparent 1px)`, backgroundSize: '40px 40px' }} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start relative z-10">
              
              {/* LEFT COLUMN: 4-Step Interactive Guide & Video Tour (col-span-7) */}
              <div className="lg:col-span-7 xl:col-span-7 space-y-6">
                
                {/* Header Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 dark:bg-blue-500/20 border border-blue-500/20 text-[#2563EB] dark:text-[#60A5FA] text-xs font-bold uppercase tracking-wider shadow-xs">
                  <Briefcase size={14} className="text-[#2563EB]" />
                  <span>GoJobSync for Employers & Recruiters</span>
                </div>

                <div className="space-y-3">
                  <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-[#F8FAFC] tracking-tight leading-[1.12]">
                    Hire Top Talent in <br className="hidden sm:inline" />
                    <span className="bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#60A5FA] bg-clip-text text-transparent">
                      4 Simple Steps
                    </span>
                  </h1>
                  <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl font-normal">
                    Everything you need to scale your hiring. Complete instant OTP verification, activate your job credits via Razorpay, and receive verified candidate resumes in under 5 minutes.
                  </p>
                </div>

                {/* Video CTA & Interactive Guide Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => { setShowVideoModal(true); setGuideModalTab('video'); }}
                    className="group px-5 py-3 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white font-bold text-sm shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:-translate-y-0.5 transition-all flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="w-6 h-6 rounded-full bg-white/20 group-hover:scale-110 flex items-center justify-center transition-transform">
                      <Play size={12} fill="white" className="ml-0.5" />
                    </div>
                    <span>Watch 1-Min Walkthrough Video</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setShowVideoModal(true); setGuideModalTab('steps'); }}
                    className="px-5 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#2563EB] text-slate-800 dark:text-slate-200 font-bold text-sm shadow-xs hover:-translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <HelpCircle size={16} className="text-[#2563EB] dark:text-[#60A5FA]" />
                    <span>View Step-by-Step Screenshots</span>
                  </button>
                </div>

                {/* 4 Interactive Step Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                  {employerStepsData.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          setCurrentGuideSlide(idx);
                          setGuideModalTab('steps');
                          setShowVideoModal(true);
                        }}
                        className="group relative p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 hover:border-[#2563EB]/60 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 cursor-pointer flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2.5">
                            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white shadow-md shadow-blue-500/10 group-hover:scale-105 transition-transform`}>
                              <Icon size={18} />
                            </div>
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              STEP 0{item.step}
                            </span>
                          </div>
                          <h4 className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors mb-1">
                            {item.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                            {item.description}
                          </p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                          <span className="text-slate-400 dark:text-slate-500">{item.badge}</span>
                          <span className="flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                            Details &rarr;
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Video Preview Teaser Banner */}
                <div
                  onClick={() => { setShowVideoModal(true); setGuideModalTab('video'); }}
                  className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 cursor-pointer group shadow-lg hover:shadow-blue-500/15 transition-all duration-300"
                >
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-600/20 via-transparent to-transparent pointer-events-none" />
                  <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-lg shadow-blue-500/40 group-hover:scale-110 transition-transform">
                        <Play size={22} fill="white" className="ml-0.5 animate-pulse" />
                        <span className="absolute -top-1 -right-1 flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
                        </span>
                      </div>
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-[10px] uppercase font-black text-cyan-300 tracking-wider mb-0.5">
                          <span>Video Tutorial • 60 Seconds</span>
                        </div>
                        <h4 className="font-extrabold text-base text-white group-hover:text-cyan-200 transition-colors">
                          How to post a job & hire on GoJobSync
                        </h4>
                        <p className="text-xs text-slate-300/80">
                          Complete step-by-step walkthrough for HRs and Founders
                        </p>
                      </div>
                    </div>
                    <span className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/15 shrink-0 transition-colors">
                      Watch Video &rarr;
                    </span>
                  </div>
                </div>

                {/* Trust Footer Badges */}
                <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-emerald-500" />
                    <span><strong>500+</strong> Trusted Companies</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-emerald-500" />
                    <span><strong>10,000+</strong> Verified Candidates</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-emerald-500" />
                    <span>Instant GST Tax Invoices</span>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Tabbed Login / Profile Enquiry Card (col-span-5) */}
              <div className="lg:col-span-5 xl:col-span-5 w-full flex justify-center lg:sticky lg:top-28">
                <div className="w-full max-w-[460px] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden text-slate-900 dark:text-[#F8FAFC] border border-slate-200/80 dark:border-slate-800">
                  
                  {/* Top Guide Help Link Pill */}
                  <div className="px-6 py-2.5 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border-b border-blue-100 dark:border-blue-900/40 flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">New to recruiting here?</span>
                    <button
                      type="button"
                      onClick={() => { setShowVideoModal(true); setGuideModalTab('video'); }}
                      className="text-[#2563EB] dark:text-[#60A5FA] font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Play size={10} fill="currentColor" /> Watch 60s Guide
                    </button>
                  </div>

                  <div className="flex border-b border-slate-200 dark:border-slate-800">
                    <button onClick={() => setActiveTab('enquiry')} className={`flex-1 py-5 text-sm font-bold transition-colors ${activeTab === 'enquiry' ? 'text-[#2563EB] border-b-2 border-[#2563EB]' : 'text-slate-400 hover:text-slate-600'}`}>
                      Profile Enquiry
                    </button>
                    <button onClick={() => setActiveTab('register')} className={`flex-1 py-5 text-sm font-bold transition-colors ${activeTab === 'register' ? 'text-[#2563EB] border-b-2 border-[#2563EB]' : 'text-slate-400 hover:text-slate-600'}`}>
                      Register / Log in
                    </button>
                  </div>

                  <div className="p-8">
                    <AnimatePresence mode="wait">
                      {activeTab === 'enquiry' ? (
                        <motion.div
                          key="enquiry"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.2 }}
                        >
                          <span className="text-[10px] font-bold tracking-widest text-[#2563EB] uppercase block mb-2">For Employers</span>
                          <h3 className="text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-2">Post Jobs & Find Talent</h3>
                          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Connect with millions of candidates. Tell us about your hiring needs.</p>

                          <form className="space-y-4">
                            <div>
                              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Company Name</label>
                              <input type="text" placeholder="e.g. Infosys, TCS, Zoho" className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Work Email</label>
                              <input type="email" placeholder="mrjobsync@gmail.com" className="w-full px-4 py-3 bg-[#CAF0F8]/30/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Phone Number</label>
                              <input type="tel" placeholder="+91 XXXXX XXXXX" className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                            </div>

                            <div className="pt-2 space-y-3">
                              <button type="button" className="w-full py-3.5 bg-gradient-to-r from-[#2563EB] to-[#60A5FA] hover:from-sky-600 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-sky-500/25 transition-all">Request a Demo</button>
                              <button type="button" onClick={() => setActiveTab('register')} className="w-full py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold rounded-xl transition-all">Sign In to Account</button>
                            </div>
                          </form>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="register"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.2 }}
                        >
                          <span className="text-[10px] font-bold tracking-widest text-[#2563EB] uppercase block mb-2">For Companies</span>
                          <h3 className="text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-2">Company Login</h3>
                          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Sign in to manage your job postings and candidate applications.</p>

                          {employer ? (
                            <div className="text-center py-4 space-y-4">
                              <div className="w-14 h-14 mx-auto bg-blue-50 dark:bg-blue-950/40 rounded-2xl flex items-center justify-center text-[#2563EB] dark:text-[#60A5FA] border border-blue-100 dark:border-blue-900/50 shadow-inner">
                                <Building2 size={28} />
                              </div>
                              <div>
                                <span className="text-[10px] font-bold tracking-widest text-emerald-600 dark:text-emerald-400 uppercase block mb-1">
                                  Active Session
                                </span>
                                <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
                                  {employer.companyName || 'Verified Company'}
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  {employer.email}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => { window.location.href = '/employer/dashboard'; }}
                                className="w-full py-3.5 flex items-center justify-center gap-2 bg-gradient-to-r from-[#2563EB] to-[#60A5FA] hover:from-sky-600 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-sky-500/25 transition-all text-sm cursor-pointer"
                              >
                                <span>Go to Recruiter Dashboard</span>
                                <ArrowRight size={16} />
                              </button>
                              <div className="pt-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (employerLogout) await employerLogout();
                                  }}
                                  className="text-xs font-semibold text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 cursor-pointer"
                                >
                                  Switch account / Sign out
                                </button>
                              </div>
                            </div>
                          ) : (
                            <form className="space-y-4" onSubmit={async (e) => {
                              e.preventDefault();
                              setLoginError('');
                              setLoginLoading(true);
                              try {
                                const result = await employerLogin(loginEmail, loginPassword);
                                if (result.success) {
                                  window.location.href = '/employer/dashboard';
                                  return;
                                } else {
                                  setLoginError(result.error || 'Invalid email or password');
                                }
                              } catch (err) {
                                setLoginError('Something went wrong. Please try again.');
                              }
                              setLoginLoading(false);
                            }}>
                              <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
                                <input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required placeholder="you@company.com" className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
                                <div className="relative">
                                  <input type={showLoginPassword ? "text" : "password"} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required placeholder="••••••••••••" className="w-full px-4 py-3 pr-10 bg-[#CAF0F8]/30/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                                  <button
                                    type="button"
                                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                                  >
                                    {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                  </button>
                                </div>
                              </div>

                              {loginError && (
                                <div className="text-red-500 text-xs font-bold bg-red-50 dark:bg-red-950/30 p-2 rounded-lg border border-red-200 dark:border-red-900">
                                  {loginError}
                                </div>
                              )}

                              <div className="pt-2">
                                <button type="submit" disabled={loginLoading} className="w-full py-3.5 flex items-center justify-center gap-2 bg-gradient-to-r from-[#2563EB] to-[#60A5FA] hover:from-sky-600 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-sky-500/25 transition-all mb-4 disabled:opacity-70 cursor-pointer">
                                  {loginLoading && <Loader2 size={16} className="animate-spin" />}
                                  Sign In
                                </button>
                              </div>
                            </form>
                          )}

                          <div className="text-center mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                            <span className="text-xs text-slate-500 dark:text-slate-400">New to GoJobSync? </span>
                            <button onClick={() => setIsWizardActive(true)} className="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer">Create account &rarr;</button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>
      ) : (
        <section className="relative flex w-full min-h-screen">
          {/* OTP Modal Overlay */}
          <AnimatePresence>
            {step === 3 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
              >
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-8 max-w-md w-full border border-slate-200 dark:border-slate-800"
                >
                  <h3 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] mb-2">Verify your email</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 leading-relaxed">
                    A 6-digit OTP has been sent to{' '}
                    <span className="font-semibold text-[#03045E] dark:text-[#60A5FA]">{workEmail}</span>.
                    Enter it below to verify your account.
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '16px' }}>
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => { otpInputRefs.current[idx] = el; }}
                        type="text"
                        inputMode="numeric"
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        maxLength={1}
                        style={{
                          width: '48px',
                          height: '56px',
                          textAlign: 'center',
                          fontSize: '22px',
                          fontWeight: '700',
                          background: '#ffffff',
                          color: '#0f172a',
                          border: digit ? '2px solid #0ea5e9' : '2px solid #cbd5e1',
                          borderRadius: '12px',
                          outline: 'none',
                          boxShadow: digit ? '0 0 0 3px rgba(14,165,233,0.15)' : 'none',
                          transition: 'border-color 0.15s, box-shadow 0.15s',
                          caretColor: '#00B4D8',
                        }}
                        onFocus={(e) => {
                          e.target.style.border = '2px solid #0ea5e9';
                          e.target.style.boxShadow = '0 0 0 3px rgba(14,165,233,0.2)';
                        }}
                        onBlur={(e) => {
                          e.target.style.border = digit ? '2px solid #0ea5e9' : '2px solid #cbd5e1';
                          e.target.style.boxShadow = digit ? '0 0 0 3px rgba(14,165,233,0.1)' : 'none';
                        }}
                      />
                    ))}
                  </div>

                  {otpError && (
                    <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl px-4 py-2.5 text-red-600 dark:text-red-400 text-sm font-medium mb-4">
                      {otpError}
                    </div>
                  )}
                  {otpSuccess && (
                    <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 rounded-xl px-4 py-2.5 text-green-700 dark:text-green-400 text-sm font-medium mb-4">
                      {otpSuccess}
                    </div>
                  )}

                  <div className="text-center text-sm font-medium text-slate-500 dark:text-slate-400 mb-6">
                    {resendCountdown > 0 ? (
                      <>Resend in <span className="text-slate-700 dark:text-slate-300 font-bold">{String(Math.floor(resendCountdown / 60)).padStart(2, '0')}:{String(resendCountdown % 60).padStart(2, '0')}</span></>
                    ) : (
                      <button
                        onClick={handleResendOtp}
                        disabled={otpLoading}
                        className="text-[#03045E] dark:text-[#60A5FA] font-bold hover:underline disabled:opacity-50"
                      >
                        {otpLoading ? 'Sending...' : 'Resend OTP'}
                      </button>
                    )}
                  </div>

                  <button
                    onClick={handleVerifyOtp}
                    disabled={verifyLoading || otp.join('').length < 6}
                    className="w-full py-3.5 bg-gradient-to-r from-[#2563EB] to-[#60A5FA] hover:from-sky-600 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-sky-500/25 transition-all mb-3 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {verifyLoading ? 'Verifying...' : 'Verify OTP'}
                  </button>
                  <button
                    onClick={prevStep}
                    className="w-full py-3.5 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
                  >
                    Back
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* TOP NAVBAR */}
          <header className="absolute top-0 left-0 w-full h-20 px-6 sm:px-10 flex items-center justify-between z-10 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md">
            <Link href="/" className="flex items-center gap-3">
              <img src="/loooo.jpeg" alt="The jobsync Logo" className="h-10 w-10 object-contain rounded-full shadow-sm" />
              <div className="flex flex-col">
                <span className="font-extrabold text-lg text-[#03045E] dark:text-[#F8FAFC] leading-none tracking-tight">The jobsync</span>
                <span className="text-[10px] font-bold text-[#2563EB] dark:text-[#60A5FA] tracking-widest uppercase mt-0.5">Recruitment System</span>
              </div>
            </Link>
            <div className="flex items-center gap-6">
              <button 
                type="button"
                onClick={() => { setShowVideoModal(true); setGuideModalTab('video'); }} 
                className="hidden md:flex items-center gap-1.5 text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
              >
                <Play size={11} fill="currentColor" /> Watch Video Guide
              </button>
              <button onClick={() => setIsWizardActive(false)} className="hidden sm:flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-lg bg-white dark:bg-slate-900 shadow-sm">
                <ArrowLeft size={16} />
                Back
              </button>
              <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Already registered? <button onClick={() => { setIsWizardActive(false); setActiveTab('register'); }} className="text-[#03045E] dark:text-[#60A5FA] font-bold hover:underline">Sign In &rarr;</button>
              </div>
            </div>
          </header>

          {/* LEFT COLUMN - CONTENT */}
          <div className="hidden lg:flex w-[45%] flex-col pt-32 pb-12 px-12 xl:px-20 border-r border-slate-200 dark:border-slate-800 relative z-0 overflow-hidden">
            {/* Glowing Orb Background */}
            <div className="absolute top-1/2 left-0 w-96 h-96 bg-[#2563EB]/10 blur-[100px] rounded-full -translate-y-1/2 -z-10 animate-pulse"></div>

            <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none" style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)', backgroundSize: '30px 30px' }}></div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 bg-[#90E0EF]/30 dark:bg-[#2563EB]/10 border border-sky-200 dark:border-[#2563EB]/20 py-1.5 px-4 rounded-full text-[11px] font-bold tracking-widest text-sky-700 dark:text-[#60A5FA] mb-6 w-max shadow-sm"
            >
              <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse"></span>
              EMPLOYER PORTAL
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl xl:text-6xl font-extrabold text-slate-900 dark:text-[#F8FAFC] leading-[1.1] mb-6 tracking-tight"
            >
              Hire smarter,<br />
              <span className="bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">grow faster</span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed mb-12 max-w-md font-medium"
            >
              Post jobs, access millions of verified candidates, and manage your entire recruitment pipeline — all from one powerful dashboard.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="flex gap-6 mb-16 py-8 border-y border-slate-200 dark:border-slate-800"
            >
              <div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-1">12K+</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold tracking-widest uppercase">Companies</div>
              </div>
              <div className="w-px bg-slate-200 dark:bg-slate-800"></div>
              <div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-1">3.2L+</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold tracking-widest uppercase">Open Roles</div>
              </div>
              <div className="w-px bg-slate-200 dark:bg-slate-800"></div>
              <div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-1">98%</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold tracking-widest uppercase">Response Rate</div>
              </div>
            </motion.div>

            <div className="space-y-8 relative">
              <div className="absolute left-[15px] top-4 bottom-4 w-0.5 bg-slate-200 dark:bg-slate-800 -z-10"></div>

              {timelineSteps.map((s, idx) => {
                const isCompleted = step > s.num;
                const isCurrent = step === s.num;

                return (
                  <div key={idx} className="flex items-center gap-5">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${isCompleted ? 'bg-[#2563EB] text-white' :
                        isCurrent ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 ring-4 ring-sky-500/20' :
                          'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}>
                      {isCompleted ? <Check size={16} strokeWidth={3} /> : s.num}
                    </div>
                    <span className={`text-sm font-medium transition-colors ${isCurrent || isCompleted ? 'text-slate-900 dark:text-[#F8FAFC]' : 'text-slate-500 dark:text-slate-500'}`}>
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>

          </div>

          {/* RIGHT COLUMN - FORM WIZARD */}
          <div className="flex-1 flex flex-col pt-24 lg:pt-32 pb-12 px-6 sm:px-12 items-center justify-start overflow-y-auto">
            <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.2)] border border-slate-100 dark:border-slate-800 overflow-hidden relative">

              {/* Top Progress Line */}
              <div className="absolute top-0 left-0 h-1 bg-slate-100 dark:bg-slate-800 w-full">
                <motion.div
                  className="h-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA]"
                  initial={{ width: '33%' }}
                  animate={{ width: `${(step / 3) * 100}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>

              <div className="p-8 sm:p-12">

                <div className="flex items-center justify-between mb-12 relative px-4">
                  <div className="absolute left-[15%] right-[15%] top-1/2 -translate-y-1/2 h-0.5 bg-slate-200 dark:bg-slate-700 -z-10"></div>
                  <div className="absolute left-[15%] right-[15%] top-1/2 -translate-y-1/2 h-0.5 bg-green-500 -z-10 origin-left transition-transform duration-500" style={{ transform: `scaleX(${step === 1 ? 0 : step === 2 ? 0.5 : 1})` }}></div>

                  {/* Step 1 */}
                  <div className="flex flex-col items-center gap-2 bg-white dark:bg-slate-900 px-2">
                    {step > 1 ? (
                      <CheckCircle2 size={32} className="text-green-500 fill-green-50" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-bold text-sm">1</div>
                    )}
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${step >= 1 ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`}>Company</span>
                  </div>
                  {/* Step 2 */}
                  <div className="flex flex-col items-center gap-2 bg-white dark:bg-slate-900 px-2">
                    {step > 2 ? (
                      <CheckCircle2 size={32} className="text-green-500 fill-green-50" />
                    ) : step === 2 ? (
                      <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-bold text-sm ring-4 ring-slate-100 dark:ring-slate-800">2</div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center font-bold text-sm">2</div>
                    )}
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${step >= 2 ? 'text-slate-900 dark:text-[#F8FAFC]' : 'text-slate-400'}`}>Credentials</span>
                  </div>
                  {/* Step 3 */}
                  <div className="flex flex-col items-center gap-2 bg-white dark:bg-slate-900 px-2">
                    {step === 3 ? (
                      <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-bold text-sm ring-4 ring-slate-100 dark:ring-slate-800">3</div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center font-bold text-sm">3</div>
                    )}
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${step === 3 ? 'text-slate-900 dark:text-[#F8FAFC]' : 'text-slate-400'}`}>OTP & Terms</span>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {step === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: 20, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="mb-8">
                        <span className="text-xs font-bold tracking-widest text-slate-400 dark:text-slate-500 uppercase block mb-2">Step 1 of 3</span>
                        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-2">Company Information</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Fill in your business details. This information will appear on your employer profile.</p>
                      </div>

                      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); setStep((s) => Math.min(s + 1, 3)); }}>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Company Name *</label>
                          <input type="text" placeholder="e.g. Infosys, TCS, Zoho" required value={companyName} onChange={e => setCompanyName(e.target.value)} className="w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Country *</label>
                            <SearchableSelect 
                              options={COUNTRIES.map(c => ({ value: c.code, label: `${c.flag} ${c.name}` }))}
                              value={selectedCountryCode}
                              onChange={(val: string) => { setSelectedCountryCode(val); setSelectedStateCode(''); setSelectedCity(''); }}
                              placeholder="Select Country"
                              required={true}
                            />
                          </div>
                          <div>
                            {(() => {
                              const countryData = COUNTRIES.find(c => c.code === selectedCountryCode) || COUNTRIES[0];
                              return (
                                <>
                                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">{countryData.taxLabel} *</label>
                                  <input type="text" placeholder={countryData.taxPlaceholder} required value={gstNumber} onChange={e => setGstNumber(e.target.value)} className="w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">State / Province *</label>
                            <SearchableSelect 
                              options={selectedCountryCode ? State.getStatesOfCountry(selectedCountryCode).map(s => ({ value: s.isoCode, label: s.name })) : []}
                              value={selectedStateCode}
                              onChange={(val: string) => { setSelectedStateCode(val); setSelectedCity(''); }}
                              placeholder="Select State"
                              disabled={!selectedCountryCode}
                              required={true}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">City / District *</label>
                            <SearchableSelect 
                              options={selectedStateCode ? City.getCitiesOfState(selectedCountryCode, selectedStateCode).map(c => ({ value: c.name, label: c.name })) : []}
                              value={selectedCity}
                              onChange={(val: string) => setSelectedCity(val)}
                              placeholder="Select City/District"
                              disabled={!selectedStateCode}
                              required={true}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Specific Address *</label>
                          <input type="text" placeholder="Street address, PIN" required value={address} onChange={e => setAddress(e.target.value)} className="w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Contact Person *</label>
                            <input type="text" placeholder="Full name" required value={contactPerson} onChange={e => setContactPerson(e.target.value)} className="w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Contact Number *</label>
                            {(() => {
                              const countryData = COUNTRIES.find(c => c.code === selectedCountryCode) || COUNTRIES[0];
                              const maxLen = {'IN': 10, 'US': 10, 'GB': 11, 'AE': 9, 'AU': 9, 'SG': 8, 'CA': 10, 'MY': 10}[countryData.code] || 15;
                              return (
                                <div className="flex w-full border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden focus-within:border-[#2563EB] dark:focus-within:border-[#2563EB] transition-colors bg-white dark:bg-slate-800">
                                  <div className="flex items-center justify-center px-3 bg-slate-50 dark:bg-slate-800/50 border-r border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-medium">
                                    <span className="mr-1.5 text-base leading-none">{countryData.flag}</span>
                                    <span>{countryData.dialCode}</span>
                                  </div>
                                  <input type="tel" maxLength={maxLen} placeholder="Mobile number" required value={contactPhone} onChange={e => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, maxLen))} className="flex-1 px-3 py-3.5 bg-transparent text-sm focus:outline-none dark:text-[#F8FAFC]" />
                                </div>
                              );
                            })()}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Work Email *</label>
                          <input
                            type="email"
                            placeholder="you@company.com"
                            required
                            value={workEmail}
                            onChange={(e) => setWorkEmail(e.target.value)}
                            className="w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Nature of Company *</label>
                          <select
                            value={industry}
                            onChange={e => {
                              setIndustry(e.target.value);
                              if (e.target.value !== 'Other') setCustomIndustry('');
                            }}
                            required
                            className="w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC] appearance-none"
                            style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center', backgroundSize: '1.2em' }}
                          >
                            <option value="" disabled>Select nature of business</option>
                            {INDUSTRIES.map((ind) => (
                              <option key={ind} value={ind}>{ind}</option>
                            ))}
                          </select>
                          {industry === 'Other' && (
                            <input
                              type="text"
                              placeholder="Please specify your company's nature of work *"
                              required
                              value={customIndustry}
                              onChange={e => setCustomIndustry(e.target.value)}
                              className="mt-2.5 w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-blue-300 dark:border-blue-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]"
                            />
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">About the Company *</label>
                          <textarea rows={3} value={about} onChange={e => setAbout(e.target.value)} placeholder="Briefly describe your company — culture, mission, what you do..." required className="w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors resize-none dark:text-[#F8FAFC]"></textarea>
                        </div>

                        <button type="submit" className="w-full mt-6 py-4 bg-[#03045E] hover:bg-[#172554] text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2">
                          Save & Continue <ArrowLeft size={16} className="rotate-180" />
                        </button>

                        <div className="text-center mt-6">
                          <span className="text-sm text-slate-500 dark:text-slate-400">Already registered? </span>
                          <button type="button" onClick={() => { setIsWizardActive(false); setActiveTab('register'); }} className="text-sm font-bold text-slate-900 dark:text-[#F8FAFC] hover:underline">Sign In &rarr;</button>
                        </div>
                      </form>
                    </motion.div>
                  )}

                  {step >= 2 && (
                    <motion.div
                      key="step2"
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: 20, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="mb-8">
                        <span className="text-xs font-bold tracking-widest text-slate-400 dark:text-slate-500 uppercase block mb-2">Step 2 of 3</span>
                        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC] mb-2">Set Login Credentials</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Choose a username and strong password for your account.</p>
                      </div>

                      <form className="space-y-6" onSubmit={handleStep2Continue}>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Username *</label>
                          <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="Choose a unique username" required className="w-full px-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]" />
                          <div className="flex items-center gap-2 mt-3">
                            <input type="checkbox" id="use-email" checked={useEmailAsUsername} onChange={(e) => {
                              setUseEmailAsUsername(e.target.checked);
                              if (e.target.checked) setUsername(workEmail);
                              else setUsername('');
                            }} className="w-4 h-4 rounded border-slate-300 text-[#03045E] focus:ring-sky-600" />
                            <label htmlFor="use-email" className="text-sm text-slate-600 dark:text-slate-400">Use email as username (<span className="font-medium text-slate-900 dark:text-[#F8FAFC]">{workEmail || 'enter email in step 1'}</span>)</label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Password *</label>
                          <div className="relative">
                            <input
                              type={showPassword ? "text" : "password"}
                              placeholder="••••••••••••"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              required
                              className="w-full pl-4 pr-12 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]"
                            />
                            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>

                          {/* Password Requirements Grid */}
                          <div className="grid grid-cols-2 gap-y-2 mt-4">
                            <div className={`flex items-center gap-1.5 text-xs font-medium ${hasLowercase ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`}>
                              <Check size={14} /> Lowercase letter
                            </div>
                            <div className={`flex items-center gap-1.5 text-xs font-medium ${hasUppercase ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`}>
                              <Check size={14} /> Uppercase letter
                            </div>
                            <div className={`flex items-center gap-1.5 text-xs font-medium ${hasNumber ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`}>
                              <Check size={14} /> Number
                            </div>
                            <div className={`flex items-center gap-1.5 text-xs font-medium ${hasSpecial ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`}>
                              <Check size={14} /> Special character
                            </div>
                            <div className={`flex items-center gap-1.5 text-xs font-medium ${hasLength ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`}>
                              <Check size={14} /> 8-40 characters
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Confirm Password *</label>
                          <div className="relative">
                            <input
                              type={showConfirmPassword ? "text" : "password"}
                              placeholder="Re-enter password"
                              required
                              className="w-full pl-4 pr-12 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#2563EB] dark:focus:border-[#2563EB] transition-colors dark:text-[#F8FAFC]"
                            />
                            <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                        </div>

                        <div className="pt-4 space-y-3">
                          {otpError && (
                            <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl px-4 py-3 text-red-600 dark:text-red-400 text-sm font-medium">
                              {otpError}
                            </div>
                          )}
                          <button
                            type="submit"
                            disabled={otpLoading}
                            className="w-full py-4 bg-[#03045E] hover:bg-[#172554] text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                          >
                            {otpLoading ? 'Sending OTP...' : <><span>Continue</span><ArrowLeft size={16} className="rotate-180" /></>}
                          </button>
                          <button type="button" onClick={prevStep} className="w-full py-4 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
                            <ArrowLeft size={16} /> Back
                          </button>
                        </div>

                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>

              </div>
            </div>
          </div>
        </section>
      )}



      {/* ======================================================== */}
      {/* VIDEO & STEP-BY-STEP VISUAL GUIDE POPUP MODAL            */}
      {/* ======================================================== */}
      <AnimatePresence>
        {showVideoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6"
            onClick={(e) => { if (e.target === e.currentTarget) handleCloseVideoModal(); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ duration: 0.25 }}
              className="relative w-full max-w-4xl max-h-[92vh] bg-white dark:bg-[#11111E] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden text-slate-900 dark:text-[#F8FAFC]"
            >
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] flex items-center justify-center text-white shadow-sm shrink-0">
                    <Video size={18} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-[#F8FAFC] leading-tight">
                      Employer Guide: How to Post a Job
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Step-by-step roadmap from registration to hiring top candidates
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseVideoModal}
                  className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Navigation Tabs (Video vs 4 Steps) */}
              <div className="flex items-center justify-center gap-2 p-3 bg-slate-100/70 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setGuideModalTab('video')}
                  className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    guideModalTab === 'video'
                      ? 'bg-[#2563EB] text-white shadow-md'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <Play size={14} fill={guideModalTab === 'video' ? 'white' : 'currentColor'} />
                  <span>Watch Walkthrough Video</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGuideModalTab('steps')}
                  className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    guideModalTab === 'steps'
                      ? 'bg-[#2563EB] text-white shadow-md'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <LayoutDashboard size={14} />
                  <span>4-Step Visual Roadmap</span>
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                {guideModalTab === 'video' ? (
                  <div className="space-y-4">
                    {/* Responsive Video Container */}
                    <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl flex items-center justify-center">
                      <video
                        ref={videoRef}
                        controls
                        autoPlay
                        playsInline
                        poster="/hero-meeting.jpg"
                        src={customVideoUrl || "/employer-guide.mp4"}
                        className="w-full h-full object-contain bg-slate-950"
                        onPlay={() => setIsVideoPlaying(true)}
                        onPause={() => setIsVideoPlaying(false)}
                      >
                        <source src={customVideoUrl || "/employer-guide.mp4"} type="video/mp4" />
                        Your browser does not support the video tag.
                      </video>
                    </div>

                    {/* Video Timestamps & Quick Highlights */}
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="block text-[11px] font-black text-[#2563EB] dark:text-[#60A5FA]">00:10</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Company & OTP</span>
                      </div>
                      <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="block text-[11px] font-black text-[#2563EB] dark:text-[#60A5FA]">00:25</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Recruiter Console</span>
                      </div>
                      <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="block text-[11px] font-black text-[#2563EB] dark:text-[#60A5FA]">00:40</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Razorpay Plans</span>
                      </div>
                      <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="block text-[11px] font-black text-[#2563EB] dark:text-[#60A5FA]">00:55</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Publish Live Job</span>
                      </div>
                    </div>

                    {/* Bottom CTA in Modal */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Ready to start hiring? Register your company in 2 minutes.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleCloseVideoModal();
                          setIsWizardActive(true);
                        }}
                        className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white font-bold text-xs shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Create Company Account Now</span>
                        <ArrowLeft size={14} className="rotate-180" />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Step-by-Step Interactive Slide Tab */
                  <div className="space-y-6">
                    {/* Step Selector Pills */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {employerStepsData.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCurrentGuideSlide(idx)}
                          className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                            currentGuideSlide === idx
                              ? 'bg-blue-50 dark:bg-blue-950/40 border-[#2563EB] shadow-xs'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                          }`}
                        >
                          <span className={`block text-[10px] font-extrabold uppercase ${currentGuideSlide === idx ? 'text-[#2563EB] dark:text-[#60A5FA]' : 'text-slate-400'}`}>
                            Step 0{item.step}
                          </span>
                          <span className="block text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                            {item.shortTitle}
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Current Step Detailed Card */}
                    {(() => {
                      const cur = employerStepsData[currentGuideSlide];
                      const Icon = cur.icon;
                      return (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                          {/* Left details (md:col-span-7) */}
                          <div className="md:col-span-7 space-y-4 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center gap-2.5 mb-2">
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#2563EB] text-white">
                                  STEP 0{cur.step} of 04
                                </span>
                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${cur.accentBg}`}>
                                  {cur.badge}
                                </span>
                              </div>
                              <h4 className="text-xl font-black text-slate-900 dark:text-[#F8FAFC] leading-snug">
                                {cur.title}
                              </h4>
                              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-2 font-medium">
                                {cur.description}
                              </p>

                              {/* Bullet points */}
                              <div className="space-y-2 mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                                {cur.bulletPoints.map((pt, pIdx) => (
                                  <div key={pIdx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                                    <CheckCircle size={15} className="text-emerald-500 shrink-0 mt-0.5" />
                                    <span>{pt}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Slide Navigation */}
                            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => setCurrentGuideSlide(s => Math.max(0, s - 1))}
                                disabled={currentGuideSlide === 0}
                                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                              >
                                <ChevronLeft size={14} /> Previous Step
                              </button>
                              {currentGuideSlide < 3 ? (
                                <button
                                  type="button"
                                  onClick={() => setCurrentGuideSlide(s => Math.min(3, s + 1))}
                                  className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-xs font-bold text-white shadow-sm flex items-center gap-1.5 cursor-pointer"
                                >
                                  Next Step <ChevronRight size={14} />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleCloseVideoModal();
                                    setIsWizardActive(true);
                                  }}
                                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-xs font-bold text-white shadow-sm flex items-center gap-1.5 cursor-pointer"
                                >
                                  Start Hiring Now <ArrowLeft size={14} className="rotate-180" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Right Simulated Graphic Preview (md:col-span-5) */}
                          <div className="md:col-span-5 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between shadow-inner">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                                <span className="text-[10px] font-mono text-slate-400">UI PREVIEW</span>
                                <span className="flex gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full bg-red-400/80"></span>
                                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80"></span>
                                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80"></span>
                                </span>
                              </div>

                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#60A5FA] flex items-center justify-center text-white shadow-md mx-auto">
                                <Icon size={24} />
                              </div>

                              <div className="text-center">
                                <h5 className="font-extrabold text-sm text-slate-900 dark:text-white">
                                  {cur.mockupTitle}
                                </h5>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                  {cur.mockupSub}
                                </p>
                              </div>

                              {/* Graphic card preview specifics per step */}
                              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-left space-y-1.5">
                                {cur.step === 1 && (
                                  <>
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300">✅ Company: <strong>Acme Technologies</strong></div>
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300">🔒 Email OTP: <strong>Sent to work email</strong></div>
                                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">✓ 6-Digit OTP Verified</div>
                                  </>
                                )}
                                {cur.step === 2 && (
                                  <>
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300">📊 Recruiter Workspace: <strong>Active</strong></div>
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300">👥 Candidate Pool: <strong>10,000+ Ready</strong></div>
                                    <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold">⚡ Real-time Applicant Tracking</div>
                                  </>
                                )}
                                {cur.step === 3 && (
                                  <>
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300">💳 Gateway: <strong>Razorpay Encrypted 256-bit</strong></div>
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300">🧾 Tax Invoice: <strong>Instant PDF Download</strong></div>
                                    <div className="text-[11px] text-purple-600 dark:text-purple-400 font-bold">⚡ Zero Setup or Maintenance Fees</div>
                                  </>
                                )}
                                {cur.step === 4 && (
                                  <>
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300">📢 Status: <strong>Published & Live</strong></div>
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300">🎯 Candidate Matching: <strong>Active</strong></div>
                                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">🚀 Applications Landing Immediately</div>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="pt-3 text-center">
                              <span className="text-[10px] text-slate-400 font-medium">
                                Step {cur.step} of 4 • GoJobSync Recruitment Engine
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GLOBAL FOOTER */}
      <Footer />

    </main>
  );
}
