'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEmployerAuth } from '@/context/EmployerAuthContext';
import {
  Building2, Briefcase, Users, Plus, LogOut,
  MapPin, Clock, X, Check, AlertCircle, Search, User, FileText,
  Download, Edit2, LayoutDashboard, PlusCircle, Settings, HelpCircle,
  Bell, Shield, MessageSquare, ChevronDown, MoreHorizontal,
  Calendar, Trash2, Eye, CheckCircle2,
  Receipt, CreditCard, ArrowRight, ExternalLink, Zap, Loader2, Play, Pause
} from 'lucide-react';
import { Country, State, City } from 'country-state-city';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DEPARTMENTS, DEPARTMENT_ROLES, DEPARTMENT_PLACEHOLDERS, JOB_DOMAINS,
  EXPERIENCE_LEVELS, SALARY_NUMERIC_RANGES, DOMAIN_SKILLS_MAP,
  SALARY_RANGES, EXTRA_SKILLS
} from '@/lib/constants';
import { cleanLocation, cleanExperience, cleanSkills, cleanDisplayDate, parseJobDescription } from '@/lib/formatters';
import CandidateApplicationsView from '@/components/employer/CandidateApplicationsView';
import EditCompanyProfileView from '@/components/employer/EditCompanyProfileView';
import EmployerSettingsView from '@/components/employer/EmployerSettingsView';
import EmployerPlansView from '@/components/employer/EmployerPlansView';
import EmployerHelpSupportView from '@/components/employer/EmployerHelpSupportView';
import SupportChatModal from '@/components/employer/SupportChatModal';
import { generateInvoicePdf } from '@/lib/generateInvoicePdf';
import { PLAN_CONFIGS } from '@/app/api/employer/plans/route';
import IndeedJobPostWizard from '@/components/employer/IndeedJobPostWizard';
import EmployerInterviewsView from '@/components/employer/EmployerInterviewsView';
import EmployerHeaderActions from '@/components/employer/EmployerHeaderActions';

const getEmployerAuthHeaders = (extra?: Record<string, string>): Record<string, string> => {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('employer_token');
    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
};

const employerFetch = (url: string, init: RequestInit = {}) => {
  const existingHeaders =
    init.headers instanceof Headers
      ? Object.fromEntries(init.headers.entries())
      : Array.isArray(init.headers)
      ? Object.fromEntries(init.headers)
      : (init.headers as Record<string, string> | undefined);
  return fetch(url, {
    ...init,
    credentials: 'include',
    headers: getEmployerAuthHeaders(existingHeaders),
  });
};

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
        className={`w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm flex justify-between items-center cursor-pointer transition-colors ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${!selectedOption ? 'text-slate-400' : 'text-slate-900 font-medium'}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <svg className={`w-4 h-4 text-slate-400 transition-transform flex-shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
      </div>
      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-60 overflow-y-auto">
          <div className="sticky top-0 p-2 bg-white border-b border-slate-100">
            <input 
              type="text" 
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] text-slate-900"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          {filteredOptions.length > 0 ? filteredOptions.map((opt: any) => (
            <div 
              key={opt.value} 
              className="px-4 py-2.5 text-sm cursor-pointer hover:bg-slate-50 text-slate-800 transition-colors"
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

const SkillTagsInput = ({ value, onChange, placeholder }: any) => {
  const [input, setInput] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const skills = value ? value.split(',').map((s: string) => s.trim()).filter(Boolean) : [];

  const allSkills = Array.from(new Set([
    ...Object.values(DOMAIN_SKILLS_MAP).flatMap(s => s.split(',').map(x => x.trim())),
    ...EXTRA_SKILLS
  ]));

  const suggestions = allSkills.filter(s =>
    s.toLowerCase().includes(input.toLowerCase()) && !skills.map((s:string) => s.toLowerCase()).includes(s.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const addSkill = (skill: string) => {
    if (!skill.trim()) return;
    const clean = skill.trim();
    if (skills.map((s: string) => s.toLowerCase()).includes(clean.toLowerCase())) {
        setInput('');
        setIsOpen(false);
        return;
    }
    const newSkills = [...skills, clean];
    onChange(newSkills.join(', '));
    setInput('');
    setIsOpen(false);
  };

  const removeSkill = (skillToRemove: string) => {
    const newSkills = skills.filter((s: string) => s !== skillToRemove);
    onChange(newSkills.join(', '));
  };

  return (
    <div className="w-full relative" ref={containerRef}>
      <div 
        className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus-within:border-[#2563eb] flex flex-wrap gap-2 items-center transition-colors min-h-[48px] cursor-text"
        onClick={() => { setIsOpen(true); }}
      >
        {skills.map((skill: string, idx: number) => (
          <span key={idx} className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full flex items-center gap-1.5 font-medium text-xs border border-blue-100">
            {skill}
            <button type="button" onClick={(e) => { e.stopPropagation(); removeSkill(skill); }} className="hover:text-red-500 transition-colors"><X size={12} /></button>
          </span>
        ))}
        <input
          type="text"
          className="flex-1 min-w-[160px] outline-none bg-transparent text-slate-800 placeholder:text-slate-400 text-sm"
          placeholder={skills.length === 0 ? (placeholder || "Type a skill and press Enter") : ""}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addSkill(input);
            }
          }}
        />
      </div>

      {isOpen && input.trim() && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-48 overflow-y-auto">
          {suggestions.length > 0 ? (
            suggestions.slice(0, 10).map((s, idx) => (
              <div 
                key={idx}
                className="px-4 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200"
                onClick={() => addSkill(s)}
              >
                {s}
              </div>
            ))
          ) : (
            <div 
              className="px-4 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 text-[#4F46E5] font-medium"
              onClick={() => addSkill(input)}
            >
              Add &ldquo;{input}&rdquo;
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface Job {
  id: string;
  title: string;
  description: string;
  skills: any;
  experience: string;
  location: string;
  salaryRange: string;
  jobType: string;
  field: string;
  openings: number;
  status: string;
  isDraft?: boolean;
  scheduledAt?: string | null;
  createdAt: string;
  applicantsCount?: number;
}

const FIELDS = JOB_DOMAINS;
const getCurrencySymbol = (countryCode: string) => {
  if (countryCode === 'IN') return '₹';
  if (countryCode === 'US') return '$';
  if (countryCode === 'GB') return '£';
  if (countryCode === 'AE') return 'AED';
  return '₹';
};
const INPUT_CLS = 'w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-[#2563eb] transition-colors text-slate-900 placeholder:text-slate-400';

const loadRazorpayScript = () => {
  return new Promise<boolean>((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if ((window as any).Razorpay) return resolve(true);
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export default function EmployerDashboard() {
  const router = useRouter();
  const { employer, isLoading, logout } = useEmployerAuth();

  // Navigation sidebar state
  const [sidebarTab, setSidebarTab] = useState<'dashboard' | 'jobs' | 'applications' | 'interviews' | 'profile' | 'settings' | 'plans' | 'support'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState<'30' | '7' | 'today' | 'all'>('all');
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [actionMenuJobId, setActionMenuJobId] = useState<string | null>(null);
  const [jobsFilterStatus, setJobsFilterStatus] = useState<'all' | 'active' | 'paused' | 'draft' | 'closed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingDraftJob, setEditingDraftJob] = useState<any | null>(null);

  // Data states (Real data from DB)
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [recentApplications, setRecentApplications] = useState<any[]>([]);
  const [stats, setStats] = useState({
    activeJobs: 0,
    totalApplications: 0,
    shortlisted: 0,
    underReview: 0
  });

  // Modals & Action states
  const [showPostJob, setShowPostJob] = useState(false);
  const [showEditJob, setShowEditJob] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showSupportChatModal, setShowSupportChatModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewJobData, setPreviewJobData] = useState<any>(null);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [jobMatches, setJobMatches] = useState<any[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [deletingJobId, setDeletingJobId] = useState<string | null>(null);

  // Plans & Invoices state
  const [activePlan, setActivePlan] = useState<any>(null);
  const [plansLoading, setPlansLoading] = useState(false);
  const [dbCompanyPackages, setDbCompanyPackages] = useState<any[]>([]);
  const [showActivatePlanModal, setShowActivatePlanModal] = useState(false);
  const [activatingPlanName, setActivatingPlanName] = useState<string | null>(null);
  const [showInvoicesDrawer, setShowInvoicesDrawer] = useState(false);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [fillingJobId, setFillingJobId] = useState<string | null>(null);

  // Form states
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState('');
  const [postSuccess, setPostSuccess] = useState(false);
  const [editJob, setEditJob] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState(false);

  const [newJob, setNewJob] = useState({
    title: '', description: '', aboutJob: '', responsibilities: '', requirements: '', workMode: 'Hybrid',
    skills: '', experience: '', locCountry: 'IN', locState: '', locDistrict: '', locCity: '',
    salaryRange: '', salaryType: 'Annual', jobType: 'full-time', field: '', role: '', customField: '', customRole: '',
    openings: 1, scheduledAt: '', hrName: '', hrEmail: '', hrPhone: ''
  });

  // Close dropdowns on outside click
  useEffect(() => {
    const handleGlobalClick = () => {
      setDateDropdownOpen(false);
      setAccountDropdownOpen(false);
      setActionMenuJobId(null);
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, []);

  // Mega Job Fair Registration state
  const [mjfRegistration, setMjfRegistration] = useState<any>(null);
  const [showMjfPassModal, setShowMjfPassModal] = useState(false);

  // Authentication protection
  useEffect(() => {
    if (!isLoading && !employer) {
      router.push('/employer/login');
    }
  }, [employer, isLoading, router]);

  // Fetch Mega Job Fair registration status for logged in employer
  useEffect(() => {
    if (employer?.id) {
      employerFetch('/api/employer/jobfair/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.registered && data.registration) {
            setMjfRegistration(data.registration);
          }
        })
        .catch((err) => console.error('Error loading MJF status:', err));
    }
  }, [employer?.id]);

  // Fetch Dashboard Stats & Real Applications from API
  const fetchDashboardData = useCallback(async (range: string = dateFilter) => {
    try {
      const res = await employerFetch(`/api/employer/dashboard?range=${range}`);
      if (res.ok) {
        const data = await res.json();
        if (data.stats) {
          setStats({
            activeJobs: data.stats.activeJobs ?? 0,
            totalApplications: data.stats.totalApplications ?? 0,
            shortlisted: data.stats.shortlisted ?? 0,
            underReview: data.stats.underReview ?? 0
          });
        }
        if (Array.isArray(data.recentApplications)) {
          setRecentApplications(data.recentApplications);
        }
        if (Array.isArray(data.activeJobs)) {
          const seen = new Set<string>();
          const deduped = data.activeJobs.filter((j: any) => {
            const key = `${(j.title || '').trim().toLowerCase()}:::${j.status}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          setJobs(deduped);
        }
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    }
  }, [dateFilter]);

  // Fetch Employer Jobs
  const fetchJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const res = await employerFetch('/api/employer/jobs');
      if (res.ok) {
        const data = await res.json();
        const apiJobs = data.jobs || [];
        const seen = new Set<string>();
        const deduped = apiJobs.filter((j: any) => {
          const key = `${(j.title || '').trim().toLowerCase()}:::${j.status}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        setJobs(deduped);
      }
    } catch { /* ignore */ }
    setJobsLoading(false);
  }, []);

  // Fetch Active Subscription & Plan Quota
  const fetchActivePlan = useCallback(async () => {
    setPlansLoading(true);
    try {
      const res = await employerFetch('/api/employer/plans');
      if (res.ok) {
        const data = await res.json();
        setActivePlan(data.activeSubscription || null);
        if (Array.isArray(data.dbPackages) && data.dbPackages.length > 0) {
          setDbCompanyPackages(data.dbPackages);
        } else {
          // Direct fallback to public company packages endpoint
          const pkgRes = await fetch('/api/packages?type=company');
          if (pkgRes.ok) {
            const pkgData = await pkgRes.json();
            if (Array.isArray(pkgData)) {
              setDbCompanyPackages(pkgData);
            }
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch plan:', err);
    } finally {
      setPlansLoading(false);
    }
  }, []);

  // Fetch Invoices List
  const fetchInvoices = useCallback(async () => {
    setInvoicesLoading(true);
    try {
      const res = await employerFetch('/api/employer/invoices');
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.invoices || []);
      }
    } catch (err) {
      console.error('Failed to fetch invoices:', err);
    } finally {
      setInvoicesLoading(false);
    }
  }, []);

  // Check URL parameters for direct tab navigation & payment activation return
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'jobs' || tab === 'applications' || tab === 'dashboard' || tab === 'profile' || tab === 'settings' || tab === 'plans' || tab === 'support' || tab === 'help') {
        setSidebarTab(tab === 'help' ? 'support' : tab as any);
      }
      const action = params.get('action');
      if (action === 'post-job') {
        setEditingDraftJob(null);
        setShowPostJob(true);
      }
      if (action === 'help') setSidebarTab('support');
      if (action === 'chat') {
        setSidebarTab('support');
        setShowSupportChatModal(true);
      }
      if (action === 'invoices') setShowInvoicesDrawer(true);

      const isActivated = params.get('activated');
      if (isActivated === 'true') {
        fetchActivePlan();
        fetchInvoices();
        setShowInvoicesDrawer(true);
        setToastMessage('🎉 Payment Successful! Your plan is activated and your tax invoice is ready to download.');
        setTimeout(() => setToastMessage(null), 6000);
      }
    }
  }, [fetchActivePlan, fetchInvoices]);

  useEffect(() => {
    fetchDashboardData(dateFilter);
    fetchJobs();
    fetchActivePlan();
    fetchInvoices();
  }, [fetchDashboardData, fetchJobs, fetchActivePlan, fetchInvoices, dateFilter]);

  // Activate Plan -> Open Razorpay Checkout directly
  const handleActivatePlan = async (planName: string, customAmount?: number, packageId?: string) => {
    const prices: Record<string, number> = {
      'Trial Pack': 1,
      'Standard': 1,
      'Classified': 850,
      'Hot Vacancy': 1350
    };
    const baseAmount = customAmount !== undefined && customAmount !== null 
      ? Number(customAmount) 
      : (prices[planName] || 1);
    const gstAmount = Math.round(baseAmount * 0.18 * 100) / 100;
    const totalAmount = Math.round((baseAmount + gstAmount) * 100) / 100;

    setActivatingPlanName(planName);

    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        alert('Failed to load Razorpay payment gateway. Please check your internet connection.');
        setActivatingPlanName(null);
        return;
      }

      // 1. Create Razorpay order on server
      const res = await employerFetch('/api/employer/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: totalAmount, planName, packageId })
      });

      const order = await res.json();
      if (res.status === 401 || order.error === 'Not authenticated') {
        alert('Your company session has expired. Please sign in again to complete payment.');
        setActivatingPlanName(null);
        router.push(`/employer/login?redirect=${encodeURIComponent('/employer/dashboard?tab=plans')}`);
        return;
      }
      if (!res.ok || order.error) {
        alert(order.error || 'Failed to initiate payment.');
        setActivatingPlanName(null);
        return;
      }

      // 2. Open Razorpay Checkout modal
      const options = {
        key: order.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: 'INR',
        name: 'GoJobSync',
        description: `Subscription Payment for ${planName} Plan`,
        order_id: order.orderId,
        handler: async function (response: any) {
          try {
            // 3. Verify Payment & Activate Plan & Generate Tax Invoice
            const verifyRes = await employerFetch('/api/employer/checkout/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                planName,
                packageId,
                amount: baseAmount,
                gstAmount,
                totalAmount
              })
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setActivePlan(verifyData.subscription);
              setShowActivatePlanModal(false);
              await fetchActivePlan();
              await fetchInvoices();
              setShowInvoicesDrawer(true);
              setToastMessage(`🎉 Payment successful! ${planName} activated & official Tax Invoice is ready.`);
              setTimeout(() => setToastMessage(null), 6000);
            } else {
              alert('Payment verification failed: ' + (verifyData.error || 'Unknown error'));
            }
          } catch (err) {
            console.error('Payment verification error:', err);
            alert('Error verifying payment.');
          } finally {
            setActivatingPlanName(null);
          }
        },
        modal: {
          ondismiss: function () {
            setActivatingPlanName(null);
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
        alert(`Payment failed: ${response.error?.description || 'Transaction failed'}`);
        setActivatingPlanName(null);
      });
      rzp.open();
    } catch (err) {
      console.error('Checkout error:', err);
      alert('Error initiating checkout. Please try again.');
      setActivatingPlanName(null);
    }
  };

  // Download Invoice as PDF
  const handleDownloadInvoice = (inv: any) => {
    try {
      generateInvoicePdf({
        invoiceNumber: inv.invoiceNumber,
        companyName: inv.companyName || employer?.companyName || 'Employer',
        clientName: inv.companyName || employer?.companyName || 'Employer',
        type: 'Employer',
        email: inv.email || employer?.email || '',
        packageName: inv.packageName,
        amount: Number(inv.amount || 0),
        gstAmount: Number(inv.gstAmount || 0),
        totalAmount: Number(inv.totalAmount || 0),
        status: inv.status || 'paid',
        paidAt: inv.paidAt || new Date()
      });
    } catch (err) {
      console.error('PDF error:', err);
      alert('Failed to generate PDF invoice');
    }
  };

  // Fetch candidate matches for a job
  const fetchMatches = async (jobId: string) => {
    setMatchesLoading(true);
    setJobMatches([]);
    try {
      const res = await employerFetch(`/api/employer/jobs/${encodeURIComponent(jobId)}/matches`, {
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (res.ok) {
        const data = await res.json();
        setJobMatches(Array.isArray(data.matches) ? data.matches : []);
      } else {
        console.warn('Matches fetch returned non-200:', res.status);
        setJobMatches([]);
      }
    } catch (err) {
      console.error('Failed to fetch matches:', err);
      setJobMatches([]);
    } finally {
      setMatchesLoading(false);
    }
  };

  // Delete Job Handler
  const handleDeleteJob = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm('Are you sure you want to delete this job?')) return;
    setDeletingJobId(id);

    // Optimistically remove from state so the job disappears instantly
    const previousJobs = [...jobs];
    setJobs(prev => prev.filter(j => j.id !== id));

    try {
      const res = await employerFetch(`/api/employer/jobs?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });

      if (res.ok) {
        // Refresh background state
        fetchJobs();
        fetchDashboardData(dateFilter);
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Failed to delete job');
        // Rollback state if server rejected
        setJobs(previousJobs);
      }
    } catch (err: any) {
      console.error('Delete job error:', err);
      // Revert optimistic removal on network failure
      setJobs(previousJobs);
      alert('Unable to connect to server. Please check your internet connection and try again.');
    } finally {
      setDeletingJobId(null);
    }
  };

  // Mark as Filled Handler with 0ms Instant Optimistic Feedback
  const handleMarkFilled = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (fillingJobId === id) return; // Prevent double/multiple clicking

    const targetJob = jobs.find(j => j.id === id);
    if (!targetJob) return;

    if (targetJob.openings <= 0 || targetJob.status === 'closed') {
      setToastMessage('ℹ️ This job has already been marked as filled & closed.');
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }

    if (!window.confirm(`Mark 1 opening as filled for "${targetJob.title}"? (${targetJob.openings} opening${targetJob.openings > 1 ? 's' : ''} currently remaining)`)) {
      return;
    }

    setFillingJobId(id);

    // Instant optimistic update (0ms delay)
    setJobs(prevJobs =>
      prevJobs.map(j => {
        if (j.id === id) {
          const nextOpenings = Math.max(0, j.openings - 1);
          return {
            ...j,
            openings: nextOpenings,
            status: nextOpenings === 0 ? 'closed' : j.status
          };
        }
        return j;
      })
    );

    try {
      const res = await employerFetch(`/api/employer/jobs/${id}/fill`, { method: 'POST' });
      const data = await res.json();

      if (res.ok && data.success) {
        const remaining = data.newOpenings ?? 0;
        setToastMessage(`✅ Opening filled! ${remaining > 0 ? `${remaining} opening(s) remaining.` : 'All openings filled; job closed.'}`);
        setTimeout(() => setToastMessage(null), 4000);
        await fetchJobs();
        await fetchDashboardData(dateFilter);
      } else {
        await fetchJobs();
        setToastMessage(`⚠️ ${data?.error || 'Failed to update filled status'}`);
        setTimeout(() => setToastMessage(null), 5000);
      }
    } catch {
      await fetchJobs();
      setToastMessage('⚠️ Network error updating filled status');
      setTimeout(() => setToastMessage(null), 5000);
    } finally {
      setFillingJobId(null);
    }
  };

  // Open Edit Modal
  const openEditModal = (job: Job, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    let loc = { locCountry: 'IN', locState: '', locCity: '' };
    if (job.location && job.location.startsWith('{')) {
      try {
        const parsed = JSON.parse(job.location);
        loc = {
          locCountry: parsed.country || 'IN',
          locState: parsed.state || '',
          locCity: parsed.city || ''
        };
      } catch { /* ignore */ }
    }
    setEditJob({
      ...job,
      ...loc,
      skills: Array.isArray(job.skills) ? job.skills.join(', ') : (job.skills || '')
    });
    setEditError('');
    setEditSuccess(false);
    setShowEditJob(true);
  };

  // Check if employer has a valid active plan with remaining posts
  const hasActivePlanWithQuota = useMemo(() => {
    if (!activePlan) return false;
    if (activePlan.status !== 'active') return false;
    if (activePlan.jobsAllowed - activePlan.jobsUsed <= 0) return false;
    if (activePlan.expiresAt && new Date(activePlan.expiresAt) <= new Date()) return false;
    return true;
  }, [activePlan]);

  // Post Job Handler (Supports Publish & Draft)
  const handlePostJob = async (e?: React.FormEvent, isDraft = false) => {
    if (e) e.preventDefault();

    // If publishing, verify active hiring plan exists with remaining quota
    if (!isDraft) {
      if (!hasActivePlanWithQuota) {
        setShowActivatePlanModal(true);
        setPostError('You need an active hiring plan to publish jobs. Please choose and activate a plan.');
        return;
      }

      // Real-time server check to prevent any stale state bypass
      try {
        const planRes = await employerFetch('/api/employer/plans');
        if (planRes.ok) {
          const planData = await planRes.json();
          const sub = planData.activeSubscription;
          const isValid = sub && 
            sub.status === 'active' && 
            (sub.jobsAllowed - sub.jobsUsed > 0) &&
            (!sub.expiresAt || new Date(sub.expiresAt) > new Date());

          if (!isValid) {
            setActivePlan(null);
            setShowActivatePlanModal(true);
            setPostError('You need an active hiring plan to publish jobs. Please choose and activate a plan.');
            return;
          }
        }
      } catch { /* proceed */ }
    }

    setPosting(true);
    setPostError('');
    setPostSuccess(false);

    try {
      const locationObj = {
        country: Country.getCountryByCode(newJob.locCountry)?.name || newJob.locCountry,
        state: State.getStateByCodeAndCountry(newJob.locState, newJob.locCountry)?.name || newJob.locState,
        district: newJob.locDistrict,
        city: newJob.locCity
      };

      // Combine aboutJob, responsibilities, and requirements into formatted description
      let fullDescription = newJob.aboutJob || newJob.description || '';
      const respList = newJob.responsibilities ? newJob.responsibilities.split('\n').map(s => s.trim()).filter(Boolean) : [];
      const reqList = newJob.requirements ? newJob.requirements.split('\n').map(s => s.trim()).filter(Boolean) : [];

      if (respList.length > 0) {
        fullDescription += '\n\nResponsibilities:\n' + respList.map(r => `• ${r}`).join('\n');
      }
      if (reqList.length > 0) {
        fullDescription += '\n\nRequirements:\n' + reqList.map(r => `• ${r}`).join('\n');
      }

      const res = await employerFetch('/api/employer/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newJob,
          description: fullDescription || 'No description provided',
          isDraft,
          field: newJob.field === 'Other' ? newJob.customField : newJob.field,
          role: newJob.role === 'Other' ? newJob.customRole : newJob.role,
          location: JSON.stringify(locationObj),
          skills: newJob.skills ? newJob.skills.split(',').map((s: string) => s.trim()).filter(Boolean) : []
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setPostError(data.error || 'Failed to post job');
        if (
          res.status === 403 ||
          data.error?.toLowerCase().includes('plan') ||
          data.error?.toLowerCase().includes('subscription') ||
          data.error?.toLowerCase().includes('quota') ||
          data.error?.toLowerCase().includes('limit')
        ) {
          setShowActivatePlanModal(true);
        }
      } else {
        setPostSuccess(true);
        setShowPreviewModal(false);
        fetchJobs();
        fetchDashboardData(dateFilter);
        fetchActivePlan();
        setTimeout(() => {
          setShowPostJob(false);
          setPostSuccess(false);
          setNewJob({
            title: '', description: '', aboutJob: '', responsibilities: '', requirements: '', workMode: 'Hybrid',
            skills: '', experience: '', locCountry: 'IN', locState: '', locDistrict: '', locCity: '',
            salaryRange: '', salaryType: 'Annual', jobType: 'full-time', field: '', role: '', customField: '', customRole: '',
            openings: 1, scheduledAt: '', hrName: '', hrEmail: '', hrPhone: ''
          });
        }, 1200);
      }
    } catch {
      setPostError('Network error. Please try again.');
    }
    setPosting(false);
  };

  // Open Preview Modal for New Job
  const handleOpenPreview = () => {
    const locationStr = cleanLocation({
      country: Country.getCountryByCode(newJob.locCountry)?.name || newJob.locCountry,
      state: State.getStateByCodeAndCountry(newJob.locState, newJob.locCountry)?.name || newJob.locState,
      district: newJob.locDistrict,
      city: newJob.locCity
    });

    const respList = newJob.responsibilities 
      ? newJob.responsibilities.split('\n').map(s => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
      : [];
    const reqList = newJob.requirements 
      ? newJob.requirements.split('\n').map(s => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
      : [];
    const skillsList = newJob.skills 
      ? newJob.skills.split(',').map((s: string) => s.trim()).filter(Boolean)
      : [];

    setPreviewJobData({
      title: newJob.title || 'Software Engineer',
      companyName: employer?.companyName || 'Zoho Corporation',
      location: locationStr && locationStr !== 'Not specified' ? locationStr : 'Chennai, Tamil Nadu',
      jobType: newJob.jobType === 'full-time' ? 'Full Time' : (newJob.jobType === 'part-time' ? 'Part Time' : (newJob.jobType === 'contract' ? 'Contract' : 'Internship')),
      workMode: newJob.workMode || 'Hybrid',
      salaryRange: newJob.salaryRange ? `${newJob.salaryRange} / ${newJob.salaryType === 'Monthly' ? 'month' : 'year'}` : '₹8L – ₹12L / year',
      experience: newJob.experience || '2 – 5 years',
      about: newJob.aboutJob || newJob.description || 'We are looking for a Software Engineer to design, develop and maintain scalable applications. You will work with cross-functional teams to build innovative solutions that impact millions of users worldwide.',
      responsibilities: respList.length > 0 ? respList : [
        'Design and develop scalable backend services',
        'Collaborate with product and design teams',
        'Write clean, maintainable and well-tested code',
        'Participate in code reviews'
      ],
      requirements: reqList.length > 0 ? reqList : [
        "Bachelor's degree in Computer Science or related field",
        'Strong problem-solving skills',
        'Proficiency in Python or Java',
        'Good communication skills'
      ],
      skills: skillsList.length > 0 ? skillsList : ['Docker', 'AWS', 'Microservices'],
      isLivePreview: true
    });
    setShowPreviewModal(true);
  };

  // Preview Existing Job
  const handlePreviewExistingJob = (job: Job) => {
    const parsed = parseJobDescription(job.description);
    const skillsList = Array.isArray(job.skills) ? job.skills : cleanSkills(job.skills);

    setPreviewJobData({
      title: job.title,
      companyName: employer?.companyName || 'Zoho Corporation',
      location: cleanLocation(job.location),
      jobType: job.jobType === 'full-time' ? 'Full Time' : (job.jobType === 'part-time' ? 'Part Time' : (job.jobType === 'contract' ? 'Contract' : 'Internship')),
      workMode: 'Hybrid',
      salaryRange: job.salaryRange || 'Competitive',
      experience: cleanExperience(job.experience),
      about: parsed.about || job.description,
      responsibilities: parsed.responsibilities.length > 0 ? parsed.responsibilities : [
        'Deliver quality code and reliable solutions',
        'Collaborate with multi-disciplinary team members'
      ],
      requirements: parsed.requirements.length > 0 ? parsed.requirements : [
        'Relevant educational background or equivalent industry experience',
        'Demonstrated proficiency in required domain skills'
      ],
      skills: skillsList.length > 0 ? skillsList : ['Problem Solving', 'Communication'],
      isLivePreview: false
    });
    setShowPreviewModal(true);
  };

  // Update Job Handler
  const handleUpdateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditing(true);
    setEditError('');
    setEditSuccess(false);

    try {
      const locationObj = {
        country: Country.getCountryByCode(editJob.locCountry)?.name || editJob.locCountry,
        state: State.getStateByCodeAndCountry(editJob.locState, editJob.locCountry)?.name || editJob.locState,
        city: editJob.locCity
      };

      const res = await employerFetch('/api/employer/jobs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editJob.id,
          title: editJob.title,
          description: editJob.description,
          field: editJob.field,
          location: JSON.stringify(locationObj),
          jobType: editJob.jobType,
          salaryRange: editJob.salaryRange,
          experience: editJob.experience,
          skills: editJob.skills ? editJob.skills.split(',').map((s: string) => s.trim()).filter(Boolean) : [],
          openings: editJob.openings,
          status: editJob.status
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || 'Failed to update job');
      } else {
        setEditSuccess(true);
        fetchJobs();
        fetchDashboardData(dateFilter);
        setTimeout(() => {
          setShowEditJob(false);
          setEditSuccess(false);
        }, 1200);
      }
    } catch {
      setEditError('Network error. Please try again.');
    }
    setEditing(false);
  };

  // Real Applications
  const displayApplications = useMemo(() => {
    return recentApplications;
  }, [recentApplications]);

  // Real Active Jobs formatted cleanly
  const displayActiveJobs = useMemo(() => {
    return jobs.filter(j => j.status === 'active').map((j) => ({
      ...j,
      locationFormatted: cleanLocation(j.location) + (j.jobType ? ` • ${j.jobType === 'full-time' ? 'Hybrid' : j.jobType}` : ''),
      applicantsCount: j.applicantsCount ?? 0,
      displayDate: cleanDisplayDate(j.createdAt),
      displayStatus: 'Active'
    }));
  }, [jobs]);

  // Drafts & Paused Jobs helpers (Indeed Style)
  const draftJobs = useMemo(() => jobs.filter(j => j.isDraft || j.status === 'draft'), [jobs]);
  const pausedJobs = useMemo(() => jobs.filter(j => j.status === 'paused'), [jobs]);

  const handleResumeDraft = (draftJob: any) => {
    setEditingDraftJob(draftJob);
    setShowPostJob(true);
  };

  const handleToggleJobStatus = async (jobId: string, newStatus: 'active' | 'paused' | 'closed') => {
    const actionVerb = newStatus === 'paused' ? 'pause' : newStatus === 'active' ? 'reopen' : 'close';
    const confirmPrompt = newStatus === 'paused'
      ? 'Are you sure you want to pause this job? Paused jobs are hidden from jobseekers until reopened.'
      : newStatus === 'active'
      ? 'Are you sure you want to reopen this job? It will become active and visible to jobseekers.'
      : 'Are you sure you want to close this job?';

    if (!window.confirm(confirmPrompt)) {
      return;
    }

    setStatusUpdatingId(jobId);

    // Optimistically update the UI status immediately for smooth and instant feedback
    setJobs(prev => prev.map(j => (j.id === jobId ? { ...j, status: newStatus } : j)));

    try {
      const res = await employerFetch('/api/employer/jobs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: jobId, jobId, status: newStatus }),
      });

      const data = await res.json();

      if (res.ok && (data.success || data.job)) {
        const notifText = newStatus === 'paused'
          ? '⏸️ Job paused successfully. It is now hidden from jobseekers.'
          : newStatus === 'active'
          ? '▶️ Job reopened successfully. It is now active and receiving applicants!'
          : 'Job status updated to closed.';
        setToastMessage(notifText);
        setTimeout(() => setToastMessage(null), 4500);
        await fetchJobs();
        await fetchDashboardData(dateFilter);
      } else {
        await fetchJobs();
        const errText = data?.error || `Failed to ${actionVerb} job`;
        setToastMessage(`⚠️ ${errText}`);
        setTimeout(() => setToastMessage(null), 5000);
      }
    } catch (err: any) {
      await fetchJobs();
      setToastMessage('⚠️ Network error updating job status');
      setTimeout(() => setToastMessage(null), 5000);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // Filtered Jobs List for the 'jobs' tab
  const filteredJobsList = useMemo(() => {
    // Deduplicate jobs by unique title + status
    const seenJobKeys = new Set<string>();
    const uniqueJobs = jobs.filter(j => {
      const key = `${(j.title || '').trim().toLowerCase()}:::${j.status}`;
      if (seenJobKeys.has(key)) return false;
      seenJobKeys.add(key);
      return true;
    });

    return uniqueJobs.filter(j => {
      let matchesStatus = true;
      if (jobsFilterStatus === 'active') matchesStatus = !j.isDraft && j.status === 'active';
      else if (jobsFilterStatus === 'paused') matchesStatus = j.status === 'paused';
      else if (jobsFilterStatus === 'draft') matchesStatus = Boolean(j.isDraft || j.status === 'draft');
      else if (jobsFilterStatus === 'closed') matchesStatus = j.status === 'closed';

      if (!matchesStatus) return false;

      if (!searchQuery.trim()) return true;

      const terms = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
      const searchable = [
        j.title,
        j.field || '',
        cleanLocation(j.location),
        j.salaryRange || '',
        j.experience || '',
        j.jobType || '',
        j.description || ''
      ].join(' ').toLowerCase();

      return terms.every(t => searchable.includes(t));
    });
  }, [jobs, jobsFilterStatus, searchQuery]);

  // Dynamic greeting based on current local hour
  const greetingText = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const companyNameDisplay = employer?.companyName || 'THE JOBSYNC';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col md:flex-row font-sans selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* =========================================================================
          1. LEFT SIDEBAR NAVIGATION (Matching Screenshot 1 & 2)
          ========================================================================= */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200/90 flex flex-col justify-between transition-transform duration-200 ease-in-out md:static md:translate-x-0
        ${mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-0 -translate-x-full md:translate-x-0'}
      `}>
        <div>
          {/* Brand Logo Header */}
          <div className="h-20 flex items-center justify-between px-6 border-b border-slate-100">
            <Link href="/employer/dashboard" className="flex items-center gap-3 group">
              <img
                src="/loooo.jpeg"
                alt="GoJobSync Logo"
                className="w-9 h-9 object-contain rounded-full border border-slate-200 shadow-sm"
              />
              <span className="font-extrabold text-xl tracking-tight text-slate-900">
                GoJobSync
              </span>
            </Link>
            <button 
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1.5 font-medium text-sm">
            {/* Dashboard */}
            <button
              onClick={() => { setSidebarTab('dashboard'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left ${
                sidebarTab === 'dashboard'
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard size={20} className={sidebarTab === 'dashboard' ? 'text-[#4F46E5]' : 'text-slate-500'} />
              <span>Dashboard</span>
            </button>

            {/* Jobs */}
            <button
              onClick={() => { setSidebarTab('jobs'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left ${
                sidebarTab === 'jobs'
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Briefcase size={20} className={sidebarTab === 'jobs' ? 'text-[#4F46E5]' : 'text-slate-500'} />
              <span>Jobs</span>
            </button>

            {/* Post a Job */}
            <button
              onClick={() => { setEditingDraftJob(null); setShowPostJob(true); setMobileMenuOpen(false); }}
              className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            >
              <PlusCircle size={20} className="text-slate-500" />
              <span>Post a Job</span>
            </button>

            {/* Applications */}
            <button
              onClick={() => { setSidebarTab('applications'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left ${
                sidebarTab === 'applications'
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Users size={20} className={sidebarTab === 'applications' ? 'text-[#4F46E5]' : 'text-slate-500'} />
              <span>Applications</span>
            </button>

            {/* Interviews & Hiring Calendar */}
            <button
              onClick={() => { setSidebarTab('interviews'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left ${
                sidebarTab === 'interviews'
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Calendar size={20} className={sidebarTab === 'interviews' ? 'text-[#4F46E5]' : 'text-slate-500'} />
              <span>Interviews & Calendar</span>
            </button>

            {/* Company Profile */}
            <button
              onClick={() => { setSidebarTab('profile'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left ${
                sidebarTab === 'profile'
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Building2 size={20} className={sidebarTab === 'profile' ? 'text-[#4F46E5]' : 'text-slate-500'} />
              <span>Company Profile</span>
            </button>

            {/* Settings */}
            <button
              onClick={() => { setSidebarTab('settings'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left ${
                sidebarTab === 'settings'
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Settings size={20} className={sidebarTab === 'settings' ? 'text-[#4F46E5]' : 'text-slate-500'} />
              <span>Settings</span>
            </button>

            {/* Help & Support */}
            <button
              onClick={() => { setSidebarTab('support'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left ${
                sidebarTab === 'support'
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <HelpCircle size={20} className={sidebarTab === 'support' ? 'text-[#4F46E5]' : 'text-slate-500'} />
              <span>Help & Support</span>
            </button>

            {/* Explore Plans */}
            <button
              onClick={() => { setSidebarTab('plans'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left ${
                sidebarTab === 'plans'
                  ? 'bg-[#EEF2FF] text-[#4F46E5] font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <CreditCard size={20} className={sidebarTab === 'plans' ? 'text-[#4F46E5]' : 'text-slate-500'} />
              <span>Explore Plans</span>
            </button>
          </nav>
        </div>

        {/* Bottom Log Out */}
        <div className="p-4 border-t border-slate-100">
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-rose-500 font-semibold hover:bg-rose-50 transition-colors text-left"
          >
            <LogOut size={20} className="text-rose-500" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div 
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-30 md:hidden"
        />
      )}

      {/* Main Right Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        
        {/* =========================================================================
            2. TOP HEADER BAR (Matching Screenshot 1 & 2)
            ========================================================================= */}
        <header className="h-20 bg-white border-b border-slate-200/90 px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <button 
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              <LayoutDashboard size={20} />
            </button>

            {/* Search Bar */}
            <div className="relative max-w-md w-full">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder={sidebarTab === 'settings' ? 'Search settings, preferences...' : sidebarTab === 'plans' ? 'Search plans, packages...' : 'Search candidates, jobs...'} 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    router.push(`/employer/candidates?search=${encodeURIComponent(searchQuery.trim())}`);
                  }
                }}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200/90 rounded-xl text-xs focus:outline-none focus:border-[#4F46E5] focus:bg-white text-slate-800 transition-colors"
              />
            </div>
          </div>

          {/* Top Right Utilities */}
          <div className="flex items-center gap-4">
            {/* Real-time Messages Inbox & Notifications Center */}
            <EmployerHeaderActions onNavigateTab={(tab) => setSidebarTab(tab)} />

            <button 
              onClick={() => setShowProfile(true)}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50 transition-colors hidden sm:block"
              title="Verification Status"
            >
              <Shield size={19} className="text-[#4F46E5]" />
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <div 
                onClick={(e) => { e.stopPropagation(); setAccountDropdownOpen(!accountDropdownOpen); }}
                className="flex items-center gap-2.5 pl-2 cursor-pointer hover:opacity-90 select-none"
              >
                {employer?.logoUrl ? (
                  <img src={employer.logoUrl} alt="Logo" className="w-8 h-8 rounded-lg object-contain border border-slate-200" />
                ) : (
                  <div className="w-7 h-7 grid grid-cols-2 gap-0.5 p-0.5 rounded-md bg-slate-100">
                    <div className="bg-[#ef4444] rounded-[2px]" />
                    <div className="bg-[#10b981] rounded-[2px]" />
                    <div className="bg-[#0284c7] rounded-[2px]" />
                    <div className="bg-[#f59e0b] rounded-[2px]" />
                  </div>
                )}
                
                <div className="text-left hidden sm:block">
                  <div className="text-sm font-bold text-slate-900 leading-tight">
                    {companyNameDisplay}
                  </div>
                  <div className="text-[11px] text-slate-400 font-medium leading-tight">
                    Company Account
                  </div>
                </div>
                <ChevronDown size={14} className="text-slate-400" />
              </div>

              {/* Account Dropdown Menu */}
              {accountDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50 animate-fade-in">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <div className="text-sm font-bold text-slate-900">{companyNameDisplay}</div>
                    <div className="text-xs text-slate-500 truncate">{employer?.email || 'hr@company.com'}</div>
                  </div>
                  <button 
                    onClick={() => { setSidebarTab('profile'); setAccountDropdownOpen(false); }}
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Building2 size={14} /> Edit Company Profile
                  </button>
                  <button 
                    onClick={() => { setSidebarTab('plans'); setAccountDropdownOpen(false); }}
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <CheckCircle2 size={14} /> Packages & Subscriptions
                  </button>
                  <button 
                    onClick={() => { setSidebarTab('settings'); setAccountDropdownOpen(false); }}
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Settings size={14} /> Account Settings
                  </button>
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button 
                      onClick={() => logout()}
                      className="w-full px-4 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-semibold"
                    >
                      <LogOut size={14} /> Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* =========================================================================
            3. MAIN VIEW ROUTING (Dashboard vs Jobs Management)
            ========================================================================= */}
        <main className="p-4 md:p-8 max-w-7xl w-full mx-auto space-y-6">
          {sidebarTab === 'jobs' ? (
            /* =========================================================================
                DEDICATED JOBS MANAGEMENT VIEW
                ========================================================================= */
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Job Postings
                  </h1>
                  <p className="text-slate-500 text-sm mt-1">
                    Manage your job vacancies, review applicant flow, and update positions.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 self-start sm:self-auto">
                  <button
                    onClick={() => setShowInvoicesDrawer(true)}
                    className="px-4 py-2.5 bg-white border border-slate-200/90 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-2xs flex items-center gap-2 text-sm relative"
                    title="View Tax Invoices & Receipts"
                  >
                    <Receipt size={17} className="text-[#4F46E5]" />
                    <span>Invoices</span>
                    {invoices.length > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-black bg-[#EEF2FF] text-[#4F46E5] rounded-full">
                        {invoices.length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => { setEditingDraftJob(null); setShowPostJob(true); }}
                    className="px-5 py-2.5 bg-[#4F46E5] text-white font-bold rounded-xl hover:bg-[#4338CA] transition-colors shadow-sm shadow-indigo-500/20 flex items-center gap-2 text-sm"
                  >
                    <Plus size={18} /> Post a New Job
                  </button>
                </div>
              </div>

              {/* Active Plan Status Banner — Cosmic Dark Obsidian Theme */}
              <div className="bg-gradient-to-r from-[#0B0B14] via-[#1E1B4B] to-[#12121E] rounded-2xl p-5 md:p-6 text-white shadow-md relative overflow-hidden border border-indigo-950/40">
                <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-[#6366F1]/20 to-transparent pointer-events-none" />
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 bg-indigo-500/20 text-indigo-200 rounded-full border border-indigo-400/30">
                        Current Hiring Plan
                      </span>
                      {activePlan ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-400/30">
                          <CheckCircle2 size={12} /> Active Plan
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-400/30">
                          <AlertCircle size={12} /> No Active Plan
                        </span>
                      )}
                    </div>
                    <div className="text-xl md:text-2xl font-black flex items-center gap-2">
                      <span>{activePlan ? activePlan.planName : 'No Active Plan'}</span>
                      {activePlan && (
                        <span className="text-xs font-semibold text-indigo-300 bg-white/10 px-2 py-0.5 rounded-md">
                          ₹{activePlan.amount} + 18% GST
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-indigo-100/80 max-w-xl">
                      {activePlan ? (
                        <>
                          You have used <strong className="text-white font-bold">{activePlan.jobsUsed}</strong> of <strong className="text-white font-bold">{activePlan.jobsAllowed}</strong> job posts. 
                          {activePlan.jobsAllowed - activePlan.jobsUsed > 0 
                            ? ` (${activePlan.jobsAllowed - activePlan.jobsUsed} posts remaining)` 
                            : ' (Limit reached - activate a new plan to post more)'}
                          {activePlan.expiresAt && ` • Valid until ${new Date(activePlan.expiresAt).toLocaleDateString()}`}
                        </>
                      ) : (
                        'Activate a hiring plan to unlock job posting. Only the selected plan will be active, and a downloadable GST tax invoice will be generated automatically.'
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                    <button
                      onClick={() => setShowActivatePlanModal(true)}
                      className="px-4 py-2.5 bg-white text-indigo-950 font-extrabold rounded-xl text-xs hover:bg-indigo-50 transition-colors shadow-sm flex items-center gap-1.5"
                    >
                      <Zap size={14} className="text-[#4F46E5]" />
                      <span>{activePlan ? 'Switch / Activate Plan' : 'Activate a Plan'}</span>
                    </button>
                    <button
                      onClick={() => setShowInvoicesDrawer(true)}
                      className="px-4 py-2.5 bg-indigo-950/80 hover:bg-indigo-900/80 border border-indigo-500/30 text-indigo-100 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5"
                    >
                      <Receipt size={14} />
                      <span>Invoices & Receipts</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Indeed-Style Incomplete Draft Alert Banner */}
              {draftJobs.length > 0 && (
                <div className="relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100/60 p-4 sm:p-5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/30">
                        <AlertCircle className="w-6 h-6 animate-pulse" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-600 text-white shadow-2xs">
                            📝 Unfinished Draft
                          </span>
                          <h4 className="text-base font-extrabold text-slate-900">
                            &ldquo;{draftJobs[0].title || 'Untitled Draft'}&rdquo;
                          </h4>
                          {draftJobs.length > 1 && (
                            <button
                              onClick={() => setJobsFilterStatus('draft')}
                              className="text-xs font-bold text-amber-800 bg-amber-200/80 hover:bg-amber-300 px-2 py-0.5 rounded-full transition-colors"
                            >
                              +{draftJobs.length - 1} more draft{draftJobs.length > 2 ? 's' : ''}
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-amber-900/80 mt-1">
                          This job post was auto-saved as a draft. Finish posting now to publish this position and start receiving matched candidates, or delete it if not needed.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
                      <button
                        onClick={(e) => handleDeleteJob(draftJobs[0].id, e)}
                        disabled={deletingJobId === draftJobs[0].id}
                        className="px-3.5 py-2.5 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 hover:border-rose-300 font-bold text-xs rounded-xl transition-all shadow-2xs flex items-center gap-1.5 disabled:opacity-50"
                        title="Delete this draft"
                      >
                        <Trash2 size={14} />
                        <span>{deletingJobId === draftJobs[0].id ? 'Deleting...' : 'Delete Draft'}</span>
                      </button>
                      <button
                        onClick={() => handleResumeDraft(draftJobs[0])}
                        className="px-4 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-extrabold text-xs rounded-xl shadow-sm shadow-amber-500/25 transition-all flex items-center gap-1.5"
                      >
                        <span>Finish posting</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Indeed-Style Paused Job Alert Banner */}
              {pausedJobs.length > 0 && (
                <div className="bg-gradient-to-r from-slate-100 to-amber-50 border border-slate-300 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                      <Pause className="w-5 h-5 text-slate-700" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">
                          This job is paused: &ldquo;{pausedJobs[0].title}&rdquo;
                        </h4>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          Paused
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Paused jobs are hidden from jobseekers. Reopen anytime to continue receiving applicants.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleJobStatus(pausedJobs[0].id, 'active')}
                      disabled={statusUpdatingId === pausedJobs[0].id}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {statusUpdatingId === pausedJobs[0].id ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                      <span>{statusUpdatingId === pausedJobs[0].id ? 'Reopening...' : 'Reopen Job'}</span>
                    </button>
                    <button
                      onClick={() => handleToggleJobStatus(pausedJobs[0].id, 'closed')}
                      disabled={statusUpdatingId === pausedJobs[0].id}
                      className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      Close Job
                    </button>
                  </div>
                </div>
              )}

              {/* Filter tabs & Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setJobsFilterStatus('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${jobsFilterStatus === 'all' ? 'bg-[#EEF2FF] text-[#4F46E5]' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    All Jobs ({jobs.length})
                  </button>
                  <button
                    onClick={() => setJobsFilterStatus('active')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${jobsFilterStatus === 'active' ? 'bg-[#EEF2FF] text-[#4F46E5]' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    Active ({jobs.filter(j => !j.isDraft && j.status === 'active').length})
                  </button>
                  <button
                    onClick={() => setJobsFilterStatus('paused')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${jobsFilterStatus === 'paused' ? 'bg-[#EEF2FF] text-[#4F46E5]' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    Paused ({pausedJobs.length})
                  </button>
                  <button
                    onClick={() => setJobsFilterStatus('draft')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${jobsFilterStatus === 'draft' ? 'bg-[#EEF2FF] text-[#4F46E5]' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    Drafts ({draftJobs.length})
                  </button>
                  <button
                    onClick={() => setJobsFilterStatus('closed')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${jobsFilterStatus === 'closed' ? 'bg-[#EEF2FF] text-[#4F46E5]' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    Closed ({jobs.filter(j => j.status === 'closed').length})
                  </button>
                </div>

                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Filter by job title..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#4F46E5] w-full sm:w-64"
                  />
                </div>
              </div>

              {/* Full Jobs Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                        <th className="py-3.5 px-4">Job Title & Domain</th>
                        <th className="py-3.5 px-4">Location</th>
                        <th className="py-3.5 px-4">Openings</th>
                        <th className="py-3.5 px-4">Applicants</th>
                        <th className="py-3.5 px-4">Posted Date</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredJobsList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-400">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <Briefcase size={32} className="text-slate-300" />
                              <div className="font-semibold text-sm text-slate-600">No jobs found matching criteria</div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredJobsList.map((job) => (
                          <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-4 px-4">
                              <div className="font-bold text-sm text-slate-900">{job.title}</div>
                              <div className="text-xs text-slate-400 mt-0.5">{job.field || 'General'}</div>
                            </td>
                            <td className="py-4 px-4 text-xs text-slate-600 font-medium">
                              {cleanLocation(job.location)}
                            </td>
                            <td className="py-4 px-4 text-xs font-semibold text-slate-700">
                              {job.openings || 1}
                            </td>
                            <td className="py-4 px-4">
                              <div className="text-sm font-bold text-[#0284c7]">
                                {job.applicantsCount ?? 0} <span className="font-normal text-xs text-slate-500">applicants</span>
                              </div>
                            </td>
                            <td className="py-4 px-4 text-xs text-slate-500">
                              {cleanDisplayDate(job.createdAt)}
                            </td>
                            <td className="py-4 px-4">
                              {job.isDraft || job.status === 'draft' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-200 text-slate-700">
                                  📝 Draft
                                </span>
                              ) : job.status === 'paused' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                                  ⏸️ Paused
                                </span>
                              ) : job.status === 'active' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#dcfce7] text-[#15803d]">
                                  🟢 Active
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                                  Closed
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {job.isDraft || job.status === 'draft' ? (
                                  <>
                                    <button
                                      onClick={() => handleResumeDraft(job as any)}
                                      className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-2xs"
                                      title="Finish posting this draft"
                                    >
                                      <Edit2 size={12} /> Finish Draft
                                    </button>
                                    <button
                                      onClick={() => handlePreviewExistingJob(job as any)}
                                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                                      title="Preview Draft View"
                                    >
                                      <Eye size={12} className="text-[#4F46E5]" /> Preview
                                    </button>
                                    <button
                                      onClick={(e) => handleDeleteJob(job.id, e)}
                                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                      title="Delete Draft"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    {job.status === 'active' ? (
                                      <button
                                        onClick={() => handleToggleJobStatus(job.id, 'paused')}
                                        disabled={statusUpdatingId === job.id}
                                        className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                                        title="Pause Job"
                                      >
                                        {statusUpdatingId === job.id ? <Loader2 size={12} className="animate-spin" /> : <Pause size={12} />}
                                        <span>{statusUpdatingId === job.id ? 'Pausing...' : 'Pause'}</span>
                                      </button>
                                    ) : job.status === 'paused' ? (
                                      <button
                                        onClick={() => handleToggleJobStatus(job.id, 'active')}
                                        disabled={statusUpdatingId === job.id}
                                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                                        title="Reopen Job"
                                      >
                                        {statusUpdatingId === job.id ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                                        <span>{statusUpdatingId === job.id ? 'Reopening...' : 'Reopen'}</span>
                                      </button>
                                    ) : null}

                                    <button
                                      onClick={() => handlePreviewExistingJob(job as any)}
                                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                                      title="Preview Job View"
                                    >
                                      <Eye size={12} className="text-[#4F46E5]" /> Preview
                                    </button>
                                    <button
                                      onClick={() => {
                                        setSelectedJob(job as any);
                                        fetchMatches(job.id);
                                      }}
                                      className="px-3 py-1.5 bg-[#EEF2FF] text-[#4F46E5] hover:bg-indigo-100 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                                    >
                                      <Users size={12} /> Matches
                                    </button>
                                    <button
                                      onClick={(e) => openEditModal(job as any, e)}
                                      className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                                      title="Edit Job"
                                    >
                                      <Edit2 size={15} />
                                    </button>
                                    <button
                                      onClick={(e) => handleMarkFilled(job.id, e)}
                                      disabled={fillingJobId === job.id}
                                      className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                                      title="Mark 1 Opening as Filled"
                                    >
                                      {fillingJobId === job.id ? (
                                        <Loader2 size={15} className="animate-spin text-emerald-600" />
                                      ) : (
                                        <CheckCircle2 size={15} />
                                      )}
                                    </button>
                                    <button
                                      onClick={(e) => handleDeleteJob(job.id, e)}
                                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                      title="Delete Job"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : sidebarTab === 'applications' ? (
            /* =========================================================================
                DEDICATED CANDIDATE APPLICATIONS VIEW (Matching Screenshots 1-4)
                ========================================================================= */
            <CandidateApplicationsView externalSearchQuery={searchQuery} onSearchChange={setSearchQuery} />
          ) : sidebarTab === 'interviews' ? (
            /* =========================================================================
                DEDICATED INTERVIEWS & HIRING CALENDAR VIEW (Phase 4)
                ========================================================================= */
            <EmployerInterviewsView />
          ) : sidebarTab === 'profile' ? (
            /* =========================================================================
                DEDICATED EDIT COMPANY PROFILE VIEW (Matching User Screenshots)
                ========================================================================= */
            <EditCompanyProfileView />
          ) : sidebarTab === 'settings' ? (
            /* =========================================================================
                DEDICATED EMPLOYER SETTINGS VIEW (Matching User Screenshots 1-3)
                ========================================================================= */
            <EmployerSettingsView onNavigateToPlans={() => setSidebarTab('plans')} />
          ) : sidebarTab === 'plans' ? (
            /* =========================================================================
                DEDICATED EXPLORE PLANS VIEW (Matching User Screenshot)
                ========================================================================= */
            <EmployerPlansView 
              activePlanName={activePlan?.planName}
              onActivatePlan={handleActivatePlan}
              onOpenInvoices={() => setShowInvoicesDrawer(true)}
              dbPackages={dbCompanyPackages}
            />
          ) : sidebarTab === 'support' ? (
            /* =========================================================================
                DEDICATED EMPLOYER HELP & SUPPORT CENTER VIEW (Matching Screenshot 1)
                ========================================================================= */
            <EmployerHelpSupportView onOpenChat={() => setShowSupportChatModal(true)} />
          ) : (
            /* =========================================================================
                DASHBOARD OVERVIEW VIEW (Matching Screenshot)
                ========================================================================= */
            <>
              {/* Greeting & Time Filter Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                    <span>{greetingText}, {companyNameDisplay}!</span>
                    <span>👋</span>
                  </h1>
                  <p className="text-slate-500 text-sm mt-1">
                    Here&apos;s what&apos;s happening with your hiring.
                  </p>
                </div>

                {/* Date filter dropdown */}
                <div className="relative self-start sm:self-auto" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => setDateDropdownOpen(!dateDropdownOpen)}
                    className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
                  >
                    <Calendar size={14} className="text-slate-500" />
                    <span>
                      {dateFilter === 'today' ? 'Today' : dateFilter === '7' ? 'Last 7 days' : dateFilter === '30' ? 'Last 30 days' : 'All time'}
                    </span>
                    <ChevronDown size={14} className="text-slate-400" />
                  </button>

                  {dateDropdownOpen && (
                    <div className="absolute right-0 mt-1 w-36 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-30">
                      {[
                        { id: 'today', label: 'Today' },
                        { id: '7', label: 'Last 7 days' },
                        { id: '30', label: 'Last 30 days' },
                        { id: 'all', label: 'All time' }
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => {
                            setDateFilter(opt.id as any);
                            setDateDropdownOpen(false);
                            fetchDashboardData(opt.id);
                          }}
                          className={`w-full px-4 py-2 text-left text-xs transition-colors ${dateFilter === opt.id ? 'bg-[#EEF2FF] text-[#4F46E5] font-bold' : 'text-slate-600 hover:bg-slate-50'}`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ================= MEGA JOB FAIR 2026 OFFICIAL STALL PASS & BADGE ================= */}
              {mjfRegistration && (
                <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl border-2 border-sky-400/40 relative overflow-hidden space-y-6">
                  <div className="absolute right-0 top-0 w-80 h-full bg-radial from-sky-500/15 via-transparent to-transparent pointer-events-none" />

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 bg-amber-400/20 text-amber-300 rounded-full border border-amber-400/30 flex items-center gap-1.5">
                          <Shield size={13} />
                          Mega Job Fair 2026 Accredited Employer
                        </span>
                        <span className="text-[10px] font-mono font-black px-2.5 py-1 bg-sky-500/20 text-sky-300 rounded-full border border-sky-400/30">
                          TAG: {mjfRegistration.tagNumber}
                        </span>
                      </div>
                      <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                        {mjfRegistration.companyName} — Official Stall Pass
                      </h2>
                      <div className="flex items-center gap-4 text-xs text-slate-300 flex-wrap">
                        <div className="flex items-center gap-1.5 font-medium">
                          <MapPin size={14} className="text-rose-400 shrink-0" />
                          <span>{mjfRegistration.selectedVenue || 'Dr. M.G.R. Educational and Research Institute'}</span>
                        </div>
                        <span>•</span>
                        <div className="flex items-center gap-1.5 font-medium">
                          <Calendar size={14} className="text-sky-400 shrink-0" />
                          <span>{mjfRegistration.selectedEventDate || '12 December 2026'}</span>
                        </div>
                        <span>•</span>
                        {(mjfRegistration.isExpired || mjfRegistration.event?.status === 'completed') ? (
                          <div className="flex items-center gap-1.5 font-bold text-rose-400">
                            <AlertCircle size={14} />
                            <span>Event Concluded • Stall Tag Expired</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 font-medium text-emerald-400">
                            <CheckCircle2 size={14} />
                            <span>Booth Confirmed ({mjfRegistration.repCount || 2} Representatives)</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                      <button
                        onClick={() => setShowMjfPassModal(true)}
                        className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye size={15} />
                        <span>View Stall Pass</span>
                      </button>
                      <button
                        onClick={() => { setEditingDraftJob(null); setShowPostJob(true); }}
                        className="px-5 py-2.5 bg-gradient-to-r from-[#4F46E5] to-[#6366F1] hover:from-[#4338CA] hover:to-[#4F46E5] text-white font-black rounded-xl text-xs shadow-lg shadow-indigo-500/25 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus size={16} />
                        <span>Use Free Job Post ({mjfRegistration.freeJobsAllocated || 2} Included)</span>
                      </button>
                    </div>
                  </div>

                  {/* Highlights Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Accredited Delegates
                      </span>
                      <div className="font-bold text-white text-sm">
                        {Array.isArray(mjfRegistration.representatives) && mjfRegistration.representatives.length > 0
                          ? mjfRegistration.representatives.map((r: any) => r.name).join(', ')
                          : `${mjfRegistration.repCount || 2} Representatives`}
                      </div>
                      <span className="text-[10px] text-sky-300 block">Official ID Badges Ready</span>
                    </div>

                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Hiring Commitment
                      </span>
                      <div className="font-bold text-white text-sm">
                        {mjfRegistration.totalOpenings || 'Multiple'} Openings Across {mjfRegistration.domain || 'Domains'}
                      </div>
                      <span className="text-[10px] text-indigo-300 block">
                        {Array.isArray(mjfRegistration.jobRoles) ? `${mjfRegistration.jobRoles.length} Listed Roles` : 'Active Roles'}
                      </span>
                    </div>

                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Portal Privileges
                      </span>
                      <div className="font-bold text-emerald-400 text-sm flex items-center gap-1">
                        <Zap size={15} />
                        <span>2 FREE Job Posts Active</span>
                      </div>
                      <span className="text-[10px] text-emerald-300/80 block">
                        Direct reach to 50,000+ candidates
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Highlight Active Draft Alert Banner (Prominent notification for unfinished job drafts) */}
              {draftJobs.length > 0 && (
                <div className="relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100/60 p-4 sm:p-5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/30">
                        <AlertCircle className="w-6 h-6 animate-pulse" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-600 text-white shadow-2xs">
                            📝 Unfinished Draft
                          </span>
                          <h3 className="text-base font-extrabold text-slate-900">
                            &ldquo;{draftJobs[0].title || 'Untitled Draft'}&rdquo;
                          </h3>
                          {draftJobs.length > 1 && (
                            <button
                              onClick={() => { setSidebarTab('jobs'); setJobsFilterStatus('draft'); }}
                              className="text-xs font-bold text-amber-800 bg-amber-200/80 hover:bg-amber-300 px-2 py-0.5 rounded-full transition-colors"
                            >
                              +{draftJobs.length - 1} more draft{draftJobs.length > 2 ? 's' : ''} →
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-amber-900/80 mt-1">
                          This job post was auto-saved as a draft. Finish posting now to publish it and start receiving candidates, or delete it if you don&apos;t need it.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
                      <button
                        onClick={(e) => handleDeleteJob(draftJobs[0].id, e)}
                        disabled={deletingJobId === draftJobs[0].id}
                        className="px-3.5 py-2.5 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 hover:border-rose-300 font-bold text-xs rounded-xl transition-all shadow-2xs flex items-center gap-1.5 disabled:opacity-50"
                        title="Delete this draft"
                      >
                        <Trash2 size={14} />
                        <span>{deletingJobId === draftJobs[0].id ? 'Deleting...' : 'Delete Draft'}</span>
                      </button>
                      <button
                        onClick={() => handleResumeDraft(draftJobs[0])}
                        className="px-4 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-extrabold text-xs rounded-xl shadow-sm shadow-amber-500/25 transition-all flex items-center gap-1.5"
                      >
                        <span>Finish Posting</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 4 Stat Metric Cards (Real numbers) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
                {/* 1. Active Jobs */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center gap-4 hover:shadow-xs transition-all">
                  <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                    <Briefcase size={22} />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900 leading-none mb-1">
                      {stats.activeJobs}
                    </div>
                    <div className="text-xs font-medium text-slate-500">
                      Active Jobs
                    </div>
                  </div>
                </div>

                {/* 2. Total Applications */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center gap-4 hover:shadow-xs transition-all">
                  <div className="w-12 h-12 rounded-xl bg-[#eff6ff] text-[#3b82f6] flex items-center justify-center shrink-0">
                    <FileText size={22} />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900 leading-none mb-1">
                      {stats.totalApplications}
                    </div>
                    <div className="text-xs font-medium text-slate-500">
                      Total Applications
                    </div>
                  </div>
                </div>

                {/* 3. Shortlisted */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center gap-4 hover:shadow-xs transition-all">
                  <div className="w-12 h-12 rounded-xl bg-[#f0fdf4] text-[#22c55e] flex items-center justify-center shrink-0">
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900 leading-none mb-1">
                      {stats.shortlisted}
                    </div>
                    <div className="text-xs font-medium text-slate-500">
                      Shortlisted
                    </div>
                  </div>
                </div>

                {/* 4. Under Review */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center gap-4 hover:shadow-xs transition-all">
                  <div className="w-12 h-12 rounded-xl bg-[#faf5ff] text-[#a855f7] flex items-center justify-center shrink-0">
                    <Calendar size={22} />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900 leading-none mb-1">
                      {stats.underReview}
                    </div>
                    <div className="text-xs font-medium text-slate-500">
                      Under Review
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Applications Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6">
                <div className="flex items-center justify-between pb-5 border-b border-slate-100 mb-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    Recent Applications
                  </h2>
                  <button 
                    onClick={() => setSidebarTab('applications')}
                    className="text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] flex items-center gap-1 transition-colors"
                  >
                    <span>View all</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3.5 px-3">Candidate</th>
                        <th className="py-3.5 px-3">Job Title</th>
                        <th className="py-3.5 px-3">Applied On</th>
                        <th className="py-3.5 px-3 text-right sm:text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayApplications.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-12 text-center text-slate-400">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <FileText size={28} className="text-slate-300" />
                              <div className="font-semibold text-sm text-slate-600">No applications received yet for this period</div>
                              <div className="text-xs text-slate-400">Applications from registered candidates will appear here automatically.</div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        displayApplications.map((app, index) => (
                          <tr key={app.id || index} className="hover:bg-slate-50/70 transition-colors">
                            {/* Candidate Avatar & Name */}
                            <td className="py-4 px-3">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs shrink-0 overflow-hidden border border-slate-200">
                                  <span>{app.name?.[0]?.toUpperCase() || 'C'}</span>
                                </div>
                                <div>
                                  <div className="text-sm font-bold text-slate-900">
                                    {app.name}
                                  </div>
                                  <div className="text-xs text-slate-400">
                                    {cleanExperience(app.experience)}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Job Title */}
                            <td className="py-4 px-3">
                              <div className="text-sm font-bold text-slate-900">
                                {app.jobTitle}
                              </div>
                            </td>

                            {/* Applied On Date */}
                            <td className="py-4 px-3">
                              <div className="text-xs text-slate-500 font-medium">
                                {cleanDisplayDate(app.appliedAt)}
                              </div>
                            </td>

                            {/* Status Badges */}
                            <td className="py-4 px-3 text-right sm:text-left">
                              {app.status === 'Selected' ? (
                                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#dcfce7] text-[#15803d]">
                                  Selected
                                </span>
                              ) : app.status === 'Rejected' ? (
                                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#fee2e2] text-[#b91c1c]">
                                  Rejected
                                </span>
                              ) : app.status === 'Shortlisted' ? (
                                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#EEF2FF] text-[#4F46E5]">
                                  Shortlisted
                                </span>
                              ) : (
                                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#fef3c7] text-[#b45309]">
                                  Under Review
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Your Active Jobs Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6">
                <div className="flex items-center justify-between pb-5 border-b border-slate-100 mb-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    Your Active Jobs
                  </h2>
                  <button 
                    onClick={() => setSidebarTab('jobs')}
                    className="text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] flex items-center gap-1 transition-colors"
                  >
                    <span>View all</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3.5 px-3">Job Title</th>
                        <th className="py-3.5 px-3">Applications</th>
                        <th className="py-3.5 px-3">Posted On</th>
                        <th className="py-3.5 px-3">Status</th>
                        <th className="py-3.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayActiveJobs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-400">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <Briefcase size={28} className="text-slate-300" />
                              <div className="font-semibold text-sm text-slate-600">No active jobs posted yet</div>
                              <button
                                onClick={() => { setEditingDraftJob(null); setShowPostJob(true); }}
                                className="mt-2 px-4 py-2 bg-[#4F46E5] text-white text-xs font-bold rounded-xl hover:bg-[#4338CA] transition-colors shadow-sm shadow-indigo-500/20"
                              >
                                Post a Job
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        displayActiveJobs.map((job, index) => (
                          <tr key={job.id || index} className="hover:bg-slate-50/70 transition-colors">
                            {/* Job Title & Location */}
                            <td className="py-4 px-3">
                              <div>
                                <div 
                                  onClick={() => handlePreviewExistingJob(job as any)}
                                  className="text-sm font-bold text-slate-900 hover:text-[#4F46E5] transition-colors cursor-pointer flex items-center gap-1.5"
                                  title="Click to preview job details"
                                >
                                  {job.title}
                                </div>
                                <div className="text-xs text-slate-400 mt-0.5">
                                  {cleanLocation(job.location)}
                                </div>
                              </div>
                            </td>

                            {/* Applications count */}
                            <td className="py-4 px-3">
                              <div className="text-sm font-bold text-[#0284c7]">
                                {job.applicantsCount} <span className="font-medium text-slate-500 text-xs">applicants</span>
                              </div>
                            </td>

                            {/* Posted On Date */}
                            <td className="py-4 px-3">
                              <div className="text-xs text-slate-500 font-medium">
                                {cleanDisplayDate(job.createdAt)}
                              </div>
                            </td>

                            {/* Status */}
                            <td className="py-4 px-3">
                              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#dcfce7] text-[#15803d]">
                                Active
                              </span>
                            </td>

                            {/* Action 3-dots with dropdown */}
                            <td className="py-4 px-3 text-right relative" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => setActionMenuJobId(actionMenuJobId === job.id ? null : job.id)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                              >
                                <MoreHorizontal size={18} />
                              </button>

                              {actionMenuJobId === job.id && (
                                <div className="absolute right-3 top-10 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-30 text-left">
                                  {job.isDraft || job.status === 'draft' ? (
                                    <>
                                      <button
                                        onClick={() => {
                                          handleResumeDraft(job as any);
                                          setActionMenuJobId(null);
                                        }}
                                        className="w-full px-4 py-2 text-xs text-amber-700 hover:bg-amber-50 flex items-center gap-2 font-bold"
                                      >
                                        <Edit2 size={14} className="text-amber-600" /> Finish Draft
                                      </button>
                                      <button
                                        onClick={() => {
                                          handlePreviewExistingJob(job as any);
                                          setActionMenuJobId(null);
                                        }}
                                        className="w-full px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                                      >
                                        <Eye size={14} className="text-[#4F46E5]" /> Preview Draft
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        onClick={() => {
                                          handlePreviewExistingJob(job as any);
                                          setActionMenuJobId(null);
                                        }}
                                        className="w-full px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                                      >
                                        <Eye size={14} className="text-[#4F46E5]" /> Preview Job
                                      </button>
                                      <button
                                        onClick={() => {
                                          setSelectedJob(job as any);
                                          fetchMatches(job.id);
                                          setActionMenuJobId(null);
                                        }}
                                        className="w-full px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                      >
                                        <Users size={14} /> View Matches
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          openEditModal(job as any, e);
                                          setActionMenuJobId(null);
                                        }}
                                        className="w-full px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                      >
                                        <Edit2 size={14} /> Edit Job
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          handleMarkFilled(job.id, e);
                                          setActionMenuJobId(null);
                                        }}
                                        disabled={fillingJobId === job.id}
                                        className="w-full px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                                      >
                                        {fillingJobId === job.id ? (
                                          <Loader2 size={14} className="animate-spin text-emerald-600" />
                                        ) : (
                                          <CheckCircle2 size={14} />
                                        )}
                                        <span>{fillingJobId === job.id ? 'Updating...' : 'Mark as Filled'}</span>
                                      </button>
                                    </>
                                  )}
                                  <div className="border-t border-slate-100 my-1"></div>
                                  <button
                                    onClick={(e) => {
                                      handleDeleteJob(job.id, e);
                                      setActionMenuJobId(null);
                                    }}
                                    className="w-full px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium"
                                  >
                                    <Trash2 size={14} /> {job.isDraft || job.status === 'draft' ? 'Delete Draft' : 'Delete Job'}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* =========================================================================
          MODALS: Post Job, Edit Job, Job Matches ATS, Company Profile, Help
          ========================================================================= */}

      {/* Indeed-Style Multi-Step Job Posting Wizard */}
      <IndeedJobPostWizard
        key={editingDraftJob?.id ? `draft-${editingDraftJob.id}` : `new-job-${showPostJob ? 'open' : 'closed'}`}
        isOpen={showPostJob}
        onClose={() => {
          setShowPostJob(false);
          setEditingDraftJob(null);
          fetchJobs();
        }}
        onDeleteDraft={async (draftId) => {
          await handleDeleteJob(draftId);
          setShowPostJob(false);
          setEditingDraftJob(null);
        }}
        onSubmit={async (payload, isDraft) => {
          setPosting(true);
          setPostError('');
          try {
            const res = await employerFetch('/api/employer/jobs', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...payload,
                isDraft,
                id: payload.id || editingDraftJob?.id || undefined,
              }),
            });
            const data = await res.json();
            if (!res.ok) {
              setPostError(data.error || 'Failed to post job');
              if (
                res.status === 403 ||
                data.error?.toLowerCase().includes('plan') ||
                data.error?.toLowerCase().includes('subscription') ||
                data.error?.toLowerCase().includes('quota')
              ) {
                setShowActivatePlanModal(true);
              }
              throw new Error(data.error || 'Failed to post job');
            }
            await fetchJobs();
            await fetchDashboardData(dateFilter);
            await fetchActivePlan();
            setEditingDraftJob(null);
            setShowPostJob(false);
            if (isDraft) {
              setToastMessage('💾 Draft saved successfully! You can resume it anytime from the Drafts tab.');
            } else {
              setToastMessage('🎉 Job posted successfully! It is now live and accepting candidates.');
            }
            setTimeout(() => setToastMessage(null), 5000);
          } catch (err: any) {
            setPostError(err.message || 'Network error');
            throw err;
          } finally {
            setPosting(false);
          }
        }}
        posting={posting}
        postError={postError}
        activePlan={activePlan}
        companyName={employer?.companyName || 'Your Company'}
        initialData={editingDraftJob}
      />
      {/* Live Job Preview Modal - Matching User Screenshot 1 */}
      <AnimatePresence>
        {showPreviewModal && previewJobData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
              onClick={() => setShowPreviewModal(false)} 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }} 
              className="relative bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8 z-10"
            >
              {/* Close Button top right */}
              <button 
                onClick={() => setShowPreviewModal(false)} 
                className="absolute top-6 right-6 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title="Close Preview"
              >
                <X size={20} />
              </button>

              {/* Header: 4-square company logo + Title + Badges */}
              <div className="flex items-start gap-4 pr-10">
                {/* 4-square Zoho style vibrant company logo */}
                <div className="w-14 h-14 rounded-2xl grid grid-cols-2 gap-1 p-1 bg-white shadow-sm border border-slate-100 flex-shrink-0">
                  <div className="bg-[#ef4444] rounded-lg flex items-center justify-center text-white font-extrabold text-xs">
                    {(previewJobData.companyName || 'Z')[0] || 'Z'}
                  </div>
                  <div className="bg-[#10b981] rounded-lg flex items-center justify-center text-white font-extrabold text-xs">
                    {(previewJobData.companyName || 'O')[1] || 'O'}
                  </div>
                  <div className="bg-[#2563eb] rounded-lg flex items-center justify-center text-white font-extrabold text-xs">
                    {(previewJobData.companyName || 'H')[2] || 'H'}
                  </div>
                  <div className="bg-[#f59e0b] rounded-lg flex items-center justify-center text-white font-extrabold text-xs">
                    {(previewJobData.companyName || 'O')[3] || 'O'}
                  </div>
                </div>

                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-tight">
                    {previewJobData.title}
                  </h1>
                  <div className="text-sm font-semibold text-[#4F46E5] mt-1">
                    {previewJobData.companyName}
                  </div>
                </div>
              </div>

              {/* Badges Row */}
              <div className="flex flex-wrap items-center gap-2 pt-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/90 text-slate-700 text-xs font-semibold">
                  <MapPin size={13} className="text-slate-500" />
                  {previewJobData.location}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/90 text-slate-700 text-xs font-semibold">
                  <Briefcase size={13} className="text-slate-500" />
                  {previewJobData.jobType}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/90 text-slate-700 text-xs font-semibold">
                  <Building2 size={13} className="text-slate-500" />
                  {previewJobData.workMode}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/90 text-slate-700 text-xs font-semibold">
                  <span className="text-slate-500 font-bold">₹</span>
                  {previewJobData.salaryRange}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/90 text-slate-700 text-xs font-semibold">
                  <Clock size={13} className="text-slate-500" />
                  {previewJobData.experience}
                </span>
              </div>

              {/* Horizontal Divider */}
              <hr className="border-slate-100 my-6" />

              {/* About the Job */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 mb-2">About the Job</h3>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {previewJobData.about}
                  </p>
                </div>

                {/* Responsibilities */}
                {previewJobData.responsibilities?.length > 0 && (
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 mb-2.5">Responsibilities</h3>
                    <ul className="space-y-2 text-sm text-slate-600">
                      {previewJobData.responsibilities.map((r: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="text-slate-400 font-bold leading-5">•</span>
                          <span className="leading-5">{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Requirements */}
                {previewJobData.requirements?.length > 0 && (
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 mb-2.5">Requirements</h3>
                    <ul className="space-y-2 text-sm text-slate-600">
                      {previewJobData.requirements.map((r: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="text-slate-400 font-bold leading-5">•</span>
                          <span className="leading-5">{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Preferred Skills */}
                {previewJobData.skills?.length > 0 && (
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 mb-2.5">Preferred Skills</h3>
                    <ul className="space-y-2 text-sm text-slate-600">
                      {previewJobData.skills.map((s: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="text-slate-400 font-bold leading-5">•</span>
                          <span className="leading-5">{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Bottom Actions for Preview */}
              <div className="border-t border-slate-100 pt-6 mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-colors text-sm"
                >
                  ← Back to Edit
                </button>
                {previewJobData.isLivePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!hasActivePlanWithQuota) {
                        setShowActivatePlanModal(true);
                        return;
                      }
                      handlePostJob(undefined, false);
                    }}
                    disabled={posting}
                    className="px-6 py-2.5 bg-[#4F46E5] text-white font-bold rounded-xl hover:bg-[#4338CA] transition-colors text-sm flex items-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {posting ? 'Publishing...' : 'Publish Job →'}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Job Modal */}
      <AnimatePresence>
        {showEditJob && editJob && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowEditJob(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-6">
              <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">Edit Job Position</h3>
                <button onClick={() => setShowEditJob(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><X size={20} /></button>
              </div>

              {editSuccess ? (
                <div className="p-8 text-center text-emerald-600 font-bold">Job updated successfully!</div>
              ) : (
                <form onSubmit={handleUpdateJob} className="py-4 space-y-4">
                  {editError && <div className="p-3 bg-rose-50 text-rose-600 rounded-xl text-sm">{editError}</div>}
                  
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase">Job Title</label>
                    <input type="text" required value={editJob.title} onChange={e => setEditJob({ ...editJob, title: e.target.value })} className={INPUT_CLS} />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase">Description</label>
                    <textarea rows={3} required value={editJob.description} onChange={e => setEditJob({ ...editJob, description: e.target.value })} className={INPUT_CLS} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase">Openings</label>
                      <input type="number" min={1} required value={editJob.openings} onChange={e => setEditJob({ ...editJob, openings: parseInt(e.target.value) || 1 })} className={INPUT_CLS} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase">Status</label>
                      <select value={editJob.status} onChange={e => setEditJob({ ...editJob, status: e.target.value })} className={INPUT_CLS}>
                        <option value="active">Active</option>
                        <option value="closed">Closed / Filled</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                    <button type="button" onClick={() => setShowEditJob(false)} className="px-5 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs">Cancel</button>
                    <button type="submit" disabled={editing} className="px-6 py-2.5 bg-[#4F46E5] text-white font-bold rounded-xl text-xs hover:bg-[#4338CA] transition-colors disabled:opacity-50">{editing ? 'Saving...' : 'Save Changes'}</button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Selected Job Matches ATS Modal */}
      <AnimatePresence>
        {selectedJob && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setSelectedJob(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex justify-between items-start p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-indigo-50/30">
                <div className="space-y-1 pr-4">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EEF2FF] text-[#4F46E5]">
                    <Zap size={12} className="text-[#4F46E5]" />
                    AI ATS Match Engine
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                    Candidate Matches for {selectedJob.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Real-time AI ranking based on skills, headline, experience, and profile relevance
                  </p>
                </div>
                <button
                  onClick={() => setSelectedJob(null)}
                  className="p-2 hover:bg-slate-200/60 rounded-full text-slate-500 transition-colors"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-3 flex-1">
                {matchesLoading ? (
                  <div className="flex flex-col items-center justify-center py-16 space-y-4">
                    <div className="relative">
                      <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center">
                        <Loader2 className="w-7 h-7 text-[#4F46E5] animate-spin" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-[#4F46E5] rounded-full animate-ping" />
                    </div>
                    <div className="text-center space-y-1">
                      <div className="text-sm font-bold text-slate-800">Calculating top ATS candidate matches...</div>
                      <div className="text-xs text-slate-500">Scanning verified candidate profiles, skills, and experience criteria</div>
                    </div>
                  </div>
                ) : jobMatches.length === 0 ? (
                  <div className="text-center py-16 px-4 space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                      <Users size={24} />
                    </div>
                    <div className="text-sm font-semibold text-slate-700">No candidate matches found yet</div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      We couldn't find matching profiles for the specific keywords in this job yet. Try exploring our candidate database or updating the job skills.
                    </p>
                    <Link
                      href="/employer/candidates"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4F46E5] hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                    >
                      <Search size={14} /> Search All Candidates
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between pb-2 text-xs text-slate-500">
                      <span>Found <strong className="text-slate-800 font-bold">{jobMatches.length}</strong> top matching candidate profiles</span>
                      <span className="text-[11px] text-slate-400">Ranked by ATS Match %</span>
                    </div>

                    <div className="space-y-3">
                      {jobMatches.map((m: any, idx: number) => {
                        const score = Number(m.score || 75);
                        const matchedKws = Array.isArray(m.matchedKeywords) ? m.matchedKeywords : [];
                        const candidate = m.candidate || {};
                        const candidateSkills = (() => {
                          try {
                            const p = JSON.parse(candidate.skills || '[]');
                            return Array.isArray(p) ? p.slice(0, 4) : [];
                          } catch {
                            return (candidate.skills || '').split(',').slice(0, 4).map((s: string) => s.trim()).filter(Boolean);
                          }
                        })();

                        return (
                          <div
                            key={idx}
                            className="p-4 border border-slate-200/80 rounded-2xl bg-white hover:border-indigo-200 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                          >
                            <div className="space-y-2 flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-slate-900 group-hover:text-[#4F46E5] transition-colors">
                                  {candidate.name || 'Candidate'}
                                </span>
                                {candidate.experience && (
                                  <span className="text-[11px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md font-medium">
                                    {cleanExperience(candidate.experience)}
                                  </span>
                                )}
                              </div>

                              <div className="text-xs text-slate-600 line-clamp-1">
                                {candidate.headline || candidate.currentRole || candidate.summary || 'Professional Candidate'}
                              </div>

                              <div className="flex items-center gap-3 text-[11px] text-slate-400 flex-wrap">
                                {candidate.location && (
                                  <span className="flex items-center gap-1">
                                    <MapPin size={11} className="text-slate-400" />
                                    {cleanLocation(candidate.location)}
                                  </span>
                                )}
                                {candidate.currentCompany && (
                                  <span className="flex items-center gap-1">
                                    <Briefcase size={11} className="text-slate-400" />
                                    {candidate.currentCompany}
                                  </span>
                                )}
                              </div>

                              {/* Matched Keywords or Skills pill */}
                              {matchedKws.length > 0 ? (
                                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Matched:</span>
                                  {matchedKws.map((kw: string, kidx: number) => (
                                    <span key={kidx} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      ✓ {kw}
                                    </span>
                                  ))}
                                </div>
                              ) : candidateSkills.length > 0 ? (
                                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                                  {candidateSkills.map((sk: string, sidx: number) => (
                                    <span key={sidx} className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                      {sk}
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                            </div>

                            <div className="flex items-center sm:flex-col sm:items-end justify-between sm:justify-center gap-2.5 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                              <div className={`px-3 py-1 text-xs font-bold rounded-xl flex items-center gap-1 shadow-sm ${
                                score >= 80
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-[#EEF2FF] text-[#4F46E5] border border-indigo-100'
                              }`}>
                                <Zap size={12} className={score >= 80 ? 'text-emerald-600' : 'text-[#4F46E5]'} />
                                {score}% Match
                              </div>
                              <Link
                                href={`/employer/candidates/${candidate.id}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#4F46E5] hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow"
                              >
                                View Profile
                                <ArrowRight size={13} />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex justify-between items-center text-xs text-slate-500">
                <span>Direct profiles from GoJobSync verified candidate network</span>
                <button
                  onClick={() => setSelectedJob(null)}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl font-bold transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Company Profile Modal */}
      <AnimatePresence>
        {showProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowProfile(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-6">
              <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">Company Profile</h3>
                <button onClick={() => setShowProfile(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><X size={20} /></button>
              </div>

              <div className="py-5 space-y-4 text-sm">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Company Name</label>
                  <div className="text-base font-bold text-slate-900 mt-0.5">{employer?.companyName}</div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase">Industry</label>
                    <div className="font-medium text-slate-800 mt-0.5">{employer?.industry || 'IT & Services'}</div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase">GST Number</label>
                    <div className="font-medium text-slate-800 mt-0.5">{employer?.gstNumber || 'Not provided'}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase">Contact Email</label>
                    <div className="font-medium text-slate-800 mt-0.5">{employer?.email}</div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase">Phone</label>
                    <div className="font-medium text-slate-800 mt-0.5">{employer?.contactPhone || 'Not provided'}</div>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Address</label>
                  <div className="font-medium text-slate-800 mt-0.5">{cleanLocation(employer?.address)}</div>
                </div>
                {employer?.about && (
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase">About Company</label>
                    <div className="text-slate-600 mt-0.5 text-xs leading-relaxed">{employer.about}</div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button onClick={() => setShowProfile(false)} className="px-5 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs hover:bg-slate-200 transition-colors">Close</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Help Modal */}
      <AnimatePresence>
        {showHelpModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowHelpModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
              <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">Employer Support</h3>
                <button onClick={() => setShowHelpModal(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><X size={20} /></button>
              </div>
              <div className="py-4 space-y-3 text-sm text-slate-600">
                <p>Have questions about posting jobs or screening candidates?</p>
                <div className="bg-[#EEF2FF] text-indigo-900 border border-indigo-100 p-4 rounded-xl text-xs space-y-1">
                  <div className="font-bold">Contact Dedicated Account Representative:</div>
                  <div>Email: <a href="mailto:support@gojobsync.com" className="underline font-semibold text-[#4F46E5]">support@gojobsync.com</a></div>
                  <div>WhatsApp Support: +91 93630 19302</div>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button onClick={() => setShowHelpModal(false)} className="px-5 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs">Close</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Real-time Support Chat Modal (Matching Screenshot 2) */}
      <SupportChatModal
        isOpen={showSupportChatModal}
        onClose={() => setShowSupportChatModal(false)}
        ticketId="TKT-1081"
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-slate-700 max-w-md"
          >
            <CheckCircle2 size={18} className="text-indigo-400 shrink-0" />
            <span className="text-xs font-semibold">{toastMessage}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors ml-auto"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          INVOICES SIDE DRAWER ("invoice generate agi avagaluku side la show pananum athu avaga download panikanum")
          ========================================================================= */}
      <AnimatePresence>
        {showInvoicesDrawer && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
              onClick={() => setShowInvoicesDrawer(false)}
            />
            <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="w-screen max-w-md bg-white shadow-2xl flex flex-col pointer-events-auto border-l border-slate-200"
              >
                {/* Drawer Header */}
                <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#4F46E5]">
                      <Receipt size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">Tax Invoices</h3>
                      <p className="text-xs text-slate-500">Official GST receipts for your plans</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowInvoicesDrawer(false)}
                    className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Active Plan Pill */}
                {activePlan && (
                  <div className="px-5 py-3 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-indigo-900 font-semibold">
                      <CheckCircle2 size={15} className="text-[#4F46E5] shrink-0" />
                      <span>Current Plan: <strong className="text-indigo-950 font-black">{activePlan.planName}</strong></span>
                    </div>
                    <button
                      onClick={() => {
                        setShowInvoicesDrawer(false);
                        setShowActivatePlanModal(true);
                      }}
                      className="text-[#4F46E5] hover:text-[#4338CA] font-bold underline"
                    >
                      Switch Plan
                    </button>
                  </div>
                )}

                {/* Drawer Invoices List */}
                <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
                  {invoicesLoading ? (
                    <div className="py-20 text-center text-slate-400">
                      <Clock size={24} className="mx-auto mb-2 animate-spin text-[#4F46E5]" />
                      <div className="text-xs font-semibold">Loading your invoices...</div>
                    </div>
                  ) : invoices.length === 0 ? (
                    <div className="py-16 text-center text-slate-400">
                      <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-slate-400 border border-slate-200">
                        <Receipt size={26} />
                      </div>
                      <div className="font-bold text-sm text-slate-800">No invoices yet</div>
                      <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
                        Whenever you activate a hiring plan, a GST tax invoice is generated automatically and saved here.
                      </p>
                      <button
                        onClick={() => {
                          setShowInvoicesDrawer(false);
                          setShowActivatePlanModal(true);
                        }}
                        className="mt-5 px-4 py-2 bg-[#4F46E5] text-white rounded-xl text-xs font-bold hover:bg-[#4338CA] transition-colors shadow-sm shadow-indigo-500/20"
                      >
                        Explore Plans
                      </button>
                    </div>
                  ) : (
                    invoices.map((inv) => (
                      <div
                        key={inv.id || inv.invoiceNumber}
                        className="p-4 rounded-2xl border border-slate-200/90 hover:border-indigo-300 transition-all bg-white shadow-2xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-bold font-mono text-[#4F46E5]">
                              {inv.invoiceNumber}
                            </div>
                            <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                              {inv.packageName}
                            </div>
                          </div>
                          <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {inv.status || 'PAID'}
                          </span>
                        </div>

                        {/* Breakdown */}
                        <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1.5 border border-slate-100">
                          <div className="flex justify-between text-slate-600">
                            <span>Base Amount:</span>
                            <span className="font-semibold text-slate-900">₹{Number(inv.amount || 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>GST (18%):</span>
                            <span className="font-semibold text-slate-900">₹{Number(inv.gstAmount || 0).toLocaleString()}</span>
                          </div>
                          <div className="border-t border-slate-200 pt-1.5 flex justify-between font-extrabold text-slate-900">
                            <span>Total Paid:</span>
                            <span className="text-[#4F46E5] font-black">₹{Number(inv.totalAmount || 0).toLocaleString()}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                          <span>Paid on {inv.paidAt ? new Date(inv.paidAt).toLocaleDateString() : 'Recent'}</span>
                          <button
                            onClick={() => handleDownloadInvoice(inv)}
                            className="px-3.5 py-1.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer text-xs"
                          >
                            <Download size={13} />
                            <span>Download PDF</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Drawer Footer */}
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                  <button
                    onClick={() => {
                      setShowInvoicesDrawer(false);
                      setShowActivatePlanModal(true);
                    }}
                    className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] flex items-center gap-1"
                  >
                    <span>+ Activate another plan</span>
                  </button>
                  <button
                    onClick={() => setShowInvoicesDrawer(false)}
                    className="px-4 py-2 bg-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-300 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          ACTIVATE PLAN MODAL ("avaga etha plan ahh active pandragalo athu active aganum athu mattum")
          ========================================================================= */}
      <AnimatePresence>
        {showActivatePlanModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setShowActivatePlanModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            >
              {/* Header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-md">
                      Explore Plans
                    </span>
                    <span className="text-xs text-slate-400">&bull; Single Active Plan Enforced</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                    Explore &amp; Activate Hiring Plans
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Activate a plan to instantly publish your job postings. Your official GST tax invoice will be generated automatically.
                  </p>
                </div>
                <button
                  onClick={() => setShowActivatePlanModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Plans Grid */}
              <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {(dbCompanyPackages.length > 0 
                  ? [
                      ...dbCompanyPackages.map((pkg, idx) => {
                        const isTrial = Number(pkg.price) <= 10 || pkg.name.toLowerCase().includes('trial');
                        return {
                          id: pkg.id,
                          name: pkg.name,
                          price: Number(pkg.price),
                          posts: pkg.jobPosts || 1,
                          cv: pkg.resumeViews || 0,
                          validity: `${pkg.duration || 30} Days`,
                          desc: pkg.description || `${pkg.jobPosts || 1} job postings valid for ${pkg.duration || 30} days.`,
                          badge: isTrial ? 'Popular for Testing' : (idx === 0 ? 'Best Value' : (idx === 1 ? 'Recommended' : 'Hiring Package')),
                          color: isTrial ? 'border-indigo-300 bg-indigo-50/30' : (idx === 0 ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-200 hover:border-indigo-300')
                        };
                      }),
                      ...[
                        
                        {
                          id: undefined,
                          name: 'Standard',
                          price: 1,
                          posts: '1 + 1',
                          cv: 0,
                          validity: '30 Days',
                          desc: 'Budget-friendly plan with 1 paid + 1 free job posting.',
                          badge: 'Best Value',
                          color: 'border-indigo-300 bg-indigo-50/30'
                        },
                        {
                          id: undefined,
                          name: 'Classified',
                          price: 850,
                          posts: '3 + 1',
                          cv: 40,
                          validity: '30 Days',
                          desc: 'Standard recruitment pack with 3 paid + 1 free job postings and 40 CV views.',
                          badge: 'Recommended',
                          color: 'border-slate-200 hover:border-indigo-300'
                        },
                        {
                          id: undefined,
                          name: 'Hot Vacancy',
                          price: 1350,
                          posts: '4 + 1',
                          cv: 100,
                          validity: '30 Days',
                          desc: 'Maximum applicant velocity with 4 paid + 1 free job postings, boost & 100 CV views.',
                          badge: 'Maximum Reach',
                          color: 'border-slate-200 hover:border-indigo-300'
                        }
                      ].filter(def => !dbCompanyPackages.some(p => p.name.toLowerCase().trim() === def.name.toLowerCase().trim()))
                    ]
                  : [
                  
                  {
                    id: undefined,
                    name: 'Standard',
                    price: 1,
                    posts: '1 + 1',
                    cv: 0,
                    validity: '30 Days',
                    desc: 'Budget-friendly plan with 1 paid + 1 free job posting.',
                    badge: 'Best Value',
                    color: 'border-indigo-300 bg-indigo-50/30'
                  },
                  {
                    id: undefined,
                    name: 'Classified',
                    price: 850,
                    posts: '3 + 1',
                    cv: 40,
                    validity: '30 Days',
                    desc: 'Standard recruitment pack with 3 paid + 1 free job postings and 40 CV views.',
                    badge: 'Recommended',
                    color: 'border-slate-200 hover:border-indigo-300'
                  },
                  {
                    id: undefined,
                    name: 'Hot Vacancy',
                    price: 1350,
                    posts: '4 + 1',
                    cv: 100,
                    validity: '30 Days',
                    desc: 'Maximum applicant velocity with 4 paid + 1 free job postings, boost & 100 CV views.',
                    badge: 'Maximum Reach',
                    color: 'border-slate-200 hover:border-indigo-300'
                  }
                ]).map((plan) => {
                  const isCurrent = activePlan?.planName === plan.name && activePlan?.status === 'active';
                  const isActivating = activatingPlanName === plan.name;
                  const gst = Math.round(plan.price * 0.18 * 100) / 100;
                  const total = Math.round((plan.price + gst) * 100) / 100;

                  return (
                    <div
                      key={plan.name}
                      className={`rounded-2xl p-5 border-2 flex flex-col justify-between transition-all relative ${
                        isCurrent 
                          ? 'border-emerald-500 bg-emerald-50/30 shadow-md' 
                          : plan.color
                      }`}
                    >
                      {isCurrent && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                          <CheckCircle2 size={11} /> Current Active Plan
                        </div>
                      )}

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md">
                            {plan.badge}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-base font-extrabold text-slate-900">{plan.name}</h4>
                          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{plan.desc}</p>
                        </div>

                        {/* Price */}
                        <div className="pt-2 border-t border-slate-100">
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-black text-slate-900">₹{plan.price.toLocaleString()}</span>
                            <span className="text-xs text-slate-400 font-medium">/ {plan.validity}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            + 18% GST (₹{gst}) = <strong className="text-slate-800">₹{total}</strong>
                          </div>
                        </div>

                        {/* Key Features */}
                        <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
                          <div className="flex items-center gap-2">
                            <Check size={14} className="text-[#4F46E5] shrink-0" />
                            <span><strong>{plan.posts}</strong> Job Postings{String(plan.posts).includes('+') ? ' (1 Free)' : ''}</span>
                          </div>
                          {plan.cv > 0 && (
                            <div className="flex items-center gap-2">
                              <Check size={14} className="text-[#4F46E5] shrink-0" />
                              <span><strong>{plan.cv}</strong> Candidate CV Views</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <Check size={14} className="text-[#4F46E5] shrink-0" />
                            <span>{plan.validity} Validity</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Check size={14} className="text-[#4F46E5] shrink-0" />
                            <span>Instant GST Tax Invoice</span>
                          </div>
                        </div>
                      </div>

                      {/* Action Button */}
                      <div className="pt-5 mt-4 border-t border-slate-100">
                        <button
                          onClick={() => handleActivatePlan(plan.name, plan.price, plan.id)}
                          disabled={isActivating || !!activatingPlanName}
                          className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                            isCurrent
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-[#4F46E5] text-white hover:bg-[#4338CA]'
                          } ${activatingPlanName ? 'opacity-70 cursor-not-allowed' : ''}`}
                        >
                          {isActivating ? (
                            <>
                              <Clock size={14} className="animate-spin" />
                              <span>Opening Razorpay...</span>
                            </>
                          ) : (
                            <>
                              <CreditCard size={14} />
                              <span>{isCurrent ? `Renew & Pay (₹${total})` : `Pay ₹${total} & Activate`}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <div className="text-xs text-slate-500">
                  Tax invoice with GST breakdown will be immediately ready to download.
                </div>
                <button
                  onClick={() => setShowActivatePlanModal(false)}
                  className="px-5 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs hover:bg-slate-300 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= MEGA JOB FAIR PASS MODAL ================= */}
      <AnimatePresence>
        {showMjfPassModal && mjfRegistration && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 relative max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-gradient-to-br from-amber-500 to-orange-500 text-white rounded-xl">
                    <Zap size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 leading-tight">
                      Official Employer Stall Pass
                    </h3>
                    <span className="text-xs text-slate-500">
                      Mega Job Fair 2026 • Verified Company
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowMjfPassModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Printable Pass Container */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white border-2 border-sky-400/40 space-y-5">
                {(mjfRegistration.isExpired || mjfRegistration.event?.status === 'completed') && (
                  <div className="p-3 bg-rose-500/20 border border-rose-500/40 rounded-xl text-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle size={16} className="text-rose-400 shrink-0" />
                    <span>Notice: This Mega Job Fair event has concluded. Stall tag credentials are now expired and inactive for venue entry. Your 2 Free Job Postings remain active on your dashboard.</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-sky-400 block">
                      GoJobSync Mega Job Fair 2026
                    </span>
                    <h2 className="text-2xl font-black text-white">{mjfRegistration.companyName}</h2>
                    <span className="text-xs text-slate-300 block mt-0.5">{mjfRegistration.companyAddress}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Company Tag</span>
                    <span className={`font-mono font-black text-lg px-3 py-1 rounded-xl block ${
                      (mjfRegistration.isExpired || mjfRegistration.event?.status === 'completed')
                        ? 'text-rose-400 bg-rose-400/10 border border-rose-400/30 line-through'
                        : 'text-amber-400 bg-amber-400/10 border border-amber-400/30'
                    }`}>
                      {mjfRegistration.tagNumber}
                    </span>
                    {(mjfRegistration.isExpired || mjfRegistration.event?.status === 'completed') && (
                      <span className="text-[9px] font-black uppercase text-rose-400 block mt-0.5 tracking-wider">
                        EXPIRED
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">
                      Event Venue
                    </span>
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <MapPin size={14} className="text-rose-400 shrink-0" />
                      <span>{mjfRegistration.selectedVenue || 'Dr. M.G.R. Educational and Research Institute'}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">
                      Event Date & City
                    </span>
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <Calendar size={14} className="text-sky-400 shrink-0" />
                      <span>{mjfRegistration.selectedEventDate || '12 December 2026'} ({mjfRegistration.selectedCity || 'Chennai'})</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/10 pt-4">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block mb-2">
                    Accredited Representatives ({Array.isArray(mjfRegistration.representatives) ? mjfRegistration.representatives.length : 2})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {Array.isArray(mjfRegistration.representatives) &&
                      mjfRegistration.representatives.map((rep: any, idx: number) => (
                        <div key={idx} className="bg-white/5 border border-white/10 rounded-xl p-2.5 text-xs">
                          <span className="font-bold text-white block">{rep.name}</span>
                          <span className="text-[10px] text-slate-400">{rep.designation} • {rep.gender}</span>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-300">✓ 2 Free Job Postings Active</span>
                  <span className="text-slate-400 font-mono text-[11px]">{mjfRegistration.invoiceNumber || 'INV-MJF'}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => window.print()}
                  className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs hover:bg-slate-800 transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Download size={14} />
                  <span>Print Stall Pass</span>
                </button>
                <button
                  onClick={() => setShowMjfPassModal(false)}
                  className="px-5 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
