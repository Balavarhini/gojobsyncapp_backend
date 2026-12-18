'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  Users,
  Zap,
  Target,
  MessageSquare,
  Check,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Download,
  Filter,
  RotateCcw,
  Briefcase,
  MapPin,
  Mail,
  Phone,
  FileText,
  ExternalLink,
  GraduationCap,
  Calendar,
  Send,
  MessageCircle,
  Building2,
  Clock,
  Award,
  Headphones,
  CheckCircle2,
  ArrowLeft,
  Globe,
  Printer,
  CalendarCheck2
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { openResumeSafe, downloadResumeSafe } from '@/lib/resume';
import { cleanLocation, cleanEducation, cleanExperience } from '@/lib/formatters';
import { useEmployerAuth } from '@/context/EmployerAuthContext';

// Inline SVGs for Github and Linkedin for guaranteed rendering
const GithubIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

const LinkedinIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9h2.79v8.37H6.46v-8.37M7.86 6.75a1.64 1.64 0 1 0 0 3.28 1.64 1.64 0 0 0 0-3.28z" />
  </svg>
);

export interface ApplicationItem {
  id: string;
  candidateAccountId: string;
  requirementId: string;
  // User's 15 Requested Columns
  jobTitle: string;
  appliedAt: string;
  appliedDateFormatted: string;
  name: string;
  photoUrl?: string | null;
  profileScore: string;
  scoreNumber: number;
  email: string;
  phone: string;
  currentLocation: string;
  preferredLocation: string;
  totalExperience: string;
  currentCompany: string;
  currentDesignation: string;
  annualSalary: string;
  noticePeriod: string;
  support: string;
  resumeUrl?: string | null;
  // Status & Actions
  status: 'under_review' | 'shortlisted' | 'interview_scheduled' | 'selected' | 'rejected';
  displayStatus: string;
  skills: string[];
  education: string;
  coverNote?: string | null;
  headline?: string;
  summary?: string;
  languages?: string;
  isVerified?: boolean;
  experienceRaw?: string;
  educationRaw?: string;
  portfolioUrl?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  leetcodeUrl?: string | null;
  preferredRoles?: string | null;
  isActive?: boolean;
  activeStatusText?: string;
  lastLoginAt?: string | null;
}

interface ApplicationsStats {
  total: number;
  active?: number;
  underReview: number;
  shortlisted: number;
  selected: number;
  rejected: number;
  interviewScheduled: number;
}

interface JobOption {
  id: string;
  title: string;
  count: number;
}

export interface CandidateApplicationsViewProps {
  initialSearch?: string;
  externalSearchQuery?: string;
  onSearchChange?: (q: string) => void;
}

export default function CandidateApplicationsView({
  initialSearch = '',
  externalSearchQuery,
  onSearchChange
}: CandidateApplicationsViewProps = {}) {
  const { employer } = useEmployerAuth();
  const searchParams = useSearchParams();
  const urlSearch = searchParams?.get('search') || '';

  // Master candidate applications dataset loaded from API (instant in-memory filtering)
  const [allApplications, setAllApplications] = useState<ApplicationItem[]>([]);
  const [serverJobs, setServerJobs] = useState<JobOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Synchronized metric counters computed directly from allApplications in real-time
  const stats = useMemo<ApplicationsStats>(() => {
    let total = allApplications.length;
    let active = 0;
    let underReview = 0;
    let shortlisted = 0;
    let selected = 0;
    let rejected = 0;
    let interviewScheduled = 0;

    for (const a of allApplications) {
      if (a.isActive) active++;
      if (a.status === 'selected') selected++;
      else if (a.status === 'rejected') rejected++;
      else if (a.status === 'interview_scheduled') {
        interviewScheduled++;
        shortlisted++;
      } else if (a.status === 'shortlisted') {
        shortlisted++;
      } else if (a.status === 'under_review') {
        underReview++;
      }
    }

    return { total, active, underReview, shortlisted, selected, rejected, interviewScheduled };
  }, [allApplications]);

  // Jobs dropdown options computed from master applications + server metadata
  const jobs = useMemo<JobOption[]>(() => {
    if (serverJobs.length > 0) return serverJobs;
    const titleCountMap = new Map<string, { id: string; count: number }>();
    allApplications.forEach(a => {
      const title = a.jobTitle?.trim() || 'Job Opening';
      const existing = titleCountMap.get(title);
      if (existing) {
        existing.count++;
      } else {
        titleCountMap.set(title, { id: a.requirementId || title, count: 1 });
      }
    });
    return Array.from(titleCountMap.entries()).map(([title, val]) => ({
      id: val.id,
      title,
      count: val.count
    }));
  }, [allApplications, serverJobs]);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery !== undefined ? externalSearchQuery : (initialSearch || urlSearch || ''));
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [experienceFilter, setExperienceFilter] = useState<string>('all');

  // Synchronize when external search query updates (from parent navbar)
  useEffect(() => {
    if (externalSearchQuery !== undefined && externalSearchQuery !== searchQuery) {
      setSearchQuery(externalSearchQuery);
      setPage(1);
    }
  }, [externalSearchQuery]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setPage(1);
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  // Dual-Tab Switcher State: 'applied' (Direct Job Applicants) vs 'ai_matched' (AI-Matched Talent Pool)
  const [activeMainTab, setActiveMainTab] = useState<'applied' | 'ai_matched'>('applied');

  // Status feedback toast banner
  const [statusFeedback, setStatusFeedback] = useState<{ message: string; type: 'shortlisted' | 'selected' | 'rejected' | 'default' } | null>(null);

  const activeSubFromContext = useMemo(() => {
    const subs = employer?.subscriptions;
    if (!Array.isArray(subs) || subs.length === 0) return null;
    const now = Date.now();
    return subs.find((s: any) => s?.status === 'active' && new Date(s.expiresAt).getTime() > now) || subs[0];
  }, [employer?.subscriptions]);

  // AI Matched Candidates States
  const [aiCandidates, setAiCandidates] = useState<any[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPlanLoaded, setAiPlanLoaded] = useState(() => Boolean(activeSubFromContext));
  const [aiPlanInfo, setAiPlanInfo] = useState<{
    planName: string;
    cvQuota: number;
    cvUsed: number;
    cvRemaining: number;
    selectedJob: any;
    jobs: any[];
    totalMatchedInPool: number;
    candidatesCount: number;
  }>(() => {
    if (activeSubFromContext) {
      const quota = Number(activeSubFromContext.resumeViewsAllowed) > 0
        ? Number(activeSubFromContext.resumeViewsAllowed)
        : 40;
      const used = Number(activeSubFromContext.resumeViewsUsed) || 0;
      return {
        planName: activeSubFromContext.planName || 'Active Plan',
        cvQuota: quota,
        cvUsed: used,
        cvRemaining: Math.max(0, quota - used),
        selectedJob: null,
        jobs: [],
        totalMatchedInPool: 0,
        candidatesCount: 0,
      };
    }
    return {
      planName: '',
      cvQuota: 0,
      cvUsed: 0,
      cvRemaining: 0,
      selectedJob: null,
      jobs: [],
      totalMatchedInPool: 0,
      candidatesCount: 0,
    };
  });

  useEffect(() => {
    if (!activeSubFromContext) return;
    const quota = Number(activeSubFromContext.resumeViewsAllowed) > 0
      ? Number(activeSubFromContext.resumeViewsAllowed)
      : 40;
    const used = Number(activeSubFromContext.resumeViewsUsed) || 0;
    setAiPlanInfo(prev => ({
      ...prev,
      planName: activeSubFromContext.planName || prev.planName || 'Active Plan',
      cvQuota: quota,
      cvUsed: used,
      cvRemaining: Math.max(0, quota - used),
    }));
    setAiPlanLoaded(true);
  }, [activeSubFromContext]);
  const [aiSelectedJobId, setAiSelectedJobId] = useState<string>('all');
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [aiExpFilter, setAiExpFilter] = useState<'all' | 'fresher' | 'experienced'>('all');
  const [shortlistingCandId, setShortlistingCandId] = useState<string | null>(null);
  const [shortlistedSuccessIds, setShortlistedSuccessIds] = useState<Set<string>>(new Set());

  // Interactive Dropdown states
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [activeRowStatusMenuId, setActiveRowStatusMenuId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // Modals
  const [selectedCandidate, setSelectedCandidate] = useState<ApplicationItem | null>(null);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageTarget, setMessageTarget] = useState<ApplicationItem | null>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState(false);
  const [emailError, setEmailError] = useState('');

  // Interview scheduling modal state
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [interviewTarget, setInterviewTarget] = useState<ApplicationItem | null>(null);
  const [interviewForm, setInterviewForm] = useState({
    toEmail: '',
    fromEmail: '',
    companyName: '',
    candidateName: '',
    jobTitle: '',
    date: '',
    time: '11:00',
    mode: 'video',
    meetingLink: '',
    interviewerName: '',
    notes: ''
  });
  const [schedulingInterview, setSchedulingInterview] = useState(false);
  const [interviewSuccess, setInterviewSuccess] = useState(false);
  const [interviewError, setInterviewError] = useState('');

  // Dedicated CV Viewer Modal states
  const [cvModalCandidate, setCvModalCandidate] = useState<ApplicationItem | null>(null);
  const [cvBlobUrl, setCvBlobUrl] = useState<string | null>(null);
  const [cvIsPdf, setCvIsPdf] = useState(false);
  const [cvIsDocx, setCvIsDocx] = useState(false);
  const [cvViewMode, setCvViewMode] = useState<'preview' | 'digital'>('preview');

  // Prepare Blob URL safely for PDF preview
  useEffect(() => {
    if (!cvModalCandidate?.resumeUrl) {
      setCvBlobUrl(null);
      setCvIsPdf(false);
      setCvIsDocx(false);
      setCvViewMode('digital');
      return;
    }

    const url = cvModalCandidate.resumeUrl;
    if (url.startsWith('data:')) {
      try {
        const arr = url.split(',');
        const mimeMatch = arr[0].match(/:(.*?);/);
        const mime = (mimeMatch ? mimeMatch[1] : 'application/pdf').toLowerCase();
        const isPdf = mime.includes('pdf');
        const isDocx = mime.includes('word') || mime.includes('openxmlformats') || mime.includes('officedocument');

        setCvIsPdf(isPdf);
        setCvIsDocx(isDocx);

        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        const blobUrl = URL.createObjectURL(blob);
        setCvBlobUrl(blobUrl);

        if (isPdf) {
          setCvViewMode('preview');
        } else {
          setCvViewMode('digital');
        }

        return () => {
          URL.revokeObjectURL(blobUrl);
        };
      } catch (err) {
        console.error('Error preparing resume preview:', err);
        setCvBlobUrl(null);
        setCvIsPdf(false);
        setCvIsDocx(false);
        setCvViewMode('digital');
      }
    } else if (url.toLowerCase().endsWith('.pdf') || url.toLowerCase().includes('.pdf?')) {
      setCvBlobUrl(url);
      setCvIsPdf(true);
      setCvIsDocx(false);
      setCvViewMode('preview');
    } else {
      setCvBlobUrl(url);
      setCvIsPdf(false);
      setCvIsDocx(url.toLowerCase().includes('.doc'));
      setCvViewMode('digital');
    }
  }, [cvModalCandidate]);

  const handleOpenCv = (cand: ApplicationItem, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCvModalCandidate(cand);
  };

  // Pagination states
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Close menus on outside click
  useEffect(() => {
    const handleOutsideClick = () => {
      setStatusDropdownOpen(false);
      setActiveRowStatusMenuId(null);
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  // Fetch AI-Matched candidates based on package CV quota and selected job
  const fetchAiMatchedCandidates = useCallback(async (jobIdToFetch?: string) => {
    setAiLoading(true);
    try {
      const targetJobId = jobIdToFetch !== undefined ? jobIdToFetch : aiSelectedJobId;
      const params = new URLSearchParams();
      if (targetJobId && targetJobId !== 'all') params.set('jobId', targetJobId);
      if (aiSearchQuery.trim()) params.set('search', aiSearchQuery.trim());
      if (aiExpFilter !== 'all') params.set('experience', aiExpFilter);

      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('employer_token') : null;
      const headers: Record<string, string> = { 'Cache-Control': 'no-cache' };
      if (storedToken) {
        headers['Authorization'] = `Bearer ${storedToken}`;
      }

      const res = await fetch(`/api/employer/ai-matched-candidates?${params.toString()}`, {
        credentials: 'include',
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        setAiCandidates(Array.isArray(data.candidates) ? data.candidates : []);
        setAiPlanInfo({
          planName: data.planName || 'Active Plan',
          cvQuota: data.cvQuota || 40,
          cvUsed: data.cvUsed || 0,
          cvRemaining: data.cvRemaining ?? Math.max(0, (data.cvQuota || 40) - (data.cvUsed || 0)),
          selectedJob: data.selectedJob || null,
          jobs: Array.isArray(data.jobs) ? data.jobs : [],
          totalMatchedInPool: data.totalMatchedInPool || 0,
          candidatesCount: data.candidatesCount || 0,
        });
        setAiPlanLoaded(true);
        if ((!aiSelectedJobId || aiSelectedJobId === 'all') && data.selectedJob?.id) {
          setAiSelectedJobId(data.selectedJob.id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch AI matched candidates:', err);
    } finally {
      setAiLoading(false);
    }
  }, [aiSelectedJobId, aiSearchQuery, aiExpFilter]);

  // Initial fetch for AI plan quota and candidate pool
  useEffect(() => {
    fetchAiMatchedCandidates();
  }, [fetchAiMatchedCandidates]);

  const handleShortlistAiCandidate = async (cand: any) => {
    try {
      setShortlistingCandId(cand.id);
      const res = await fetch('/api/employer/ai-matched-candidates/shortlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: cand.id,
          jobId: aiPlanInfo.selectedJob?.id || cand.requirementId,
          source: cand.source
        })
      });
      const data = await res.json();
      if (res.ok) {
        setShortlistedSuccessIds(prev => new Set(prev).add(cand.id));
        fetchApplications(true);
      } else {
        alert(data.error || 'Failed to shortlist candidate');
      }
    } catch (err) {
      console.error('Shortlist error:', err);
    } finally {
      setShortlistingCandId(null);
    }
  };

  const mapAiCandidateToApplicationItem = (aiCand: any): ApplicationItem => ({
    id: aiCand.id,
    candidateAccountId: aiCand.id,
    requirementId: aiPlanInfo.selectedJob?.id || '',
    jobTitle: aiPlanInfo.selectedJob?.title || 'Matched Job',
    appliedAt: aiCand.updatedAt || new Date().toISOString(),
    appliedDateFormatted: 'AI Matched Pool',
    name: aiCand.name || 'Candidate',
    photoUrl: null,
    profileScore: aiCand.profileScore || '90/100',
    scoreNumber: aiCand.scoreNumber || 90,
    email: aiCand.email || '',
    phone: aiCand.phone || '',
    currentLocation: aiCand.location || 'India',
    preferredLocation: aiCand.location || 'India',
    totalExperience: aiCand.totalExperience || 'Fresher',
    currentCompany: aiCand.currentCompany || 'Fresher',
    currentDesignation: aiCand.currentRole || 'Jobseeker',
    annualSalary: 'Best in Industry',
    noticePeriod: aiCand.noticePeriod || 'Immediate',
    support: 'AI Sourced',
    resumeUrl: aiCand.resumeUrl || null,
    status: 'under_review',
    displayStatus: `${aiCand.matchScore}% Match`,
    skills: aiCand.skills || [],
    education: aiCand.education || 'Graduate',
    headline: aiCand.currentRole,
    summary: `Algorithmically matched with ${aiCand.matchScore}% compatibility for ${aiPlanInfo.selectedJob?.title || 'this position'}. Matching skills: ${aiCand.matchingSkills?.join(', ') || 'Relevant Skills'}.`,
    portfolioUrl: aiCand.portfolioUrl,
    githubUrl: aiCand.githubUrl,
    linkedinUrl: aiCand.linkedinUrl,
    isActive: true,
    activeStatusText: 'Active in 90k+ Pool',
  });

  // Master API fetcher (retrieves all employer applications once)
  const fetchApplications = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const res = await fetch('/api/employer/applications?all=true&limit=1000', {
        credentials: 'include',
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (res.ok) {
        const data = await res.json();
        setAllApplications(Array.isArray(data.applications) ? data.applications : []);
        if (Array.isArray(data.jobs)) {
          setServerJobs(data.jobs);
        }
      } else {
        console.warn('Applications fetch non-ok:', res.status);
      }
    } catch (err) {
      console.error('Failed to fetch applications:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Instant 0ms In-Memory Filtering across status, job, experience, search, and sorting
  const filteredApplications = useMemo(() => {
    let result = allApplications;

    // 1. Status Filter
    if (statusFilter !== 'all') {
      result = result.filter(a => {
        if (statusFilter === 'active') return a.isActive === true;
        if (statusFilter === 'under_review' || statusFilter === 'under review') return a.status === 'under_review';
        if (statusFilter === 'shortlisted') return a.status === 'shortlisted' || a.status === 'interview_scheduled';
        if (statusFilter === 'interview_scheduled') return a.status === 'interview_scheduled';
        if (statusFilter === 'selected') return a.status === 'selected';
        if (statusFilter === 'rejected') return a.status === 'rejected';
        return a.status === statusFilter;
      });
    }

    // 2. Job Filter
    if (selectedJobId && selectedJobId !== 'all') {
      const matchedJob = jobs.find(j => j.id === selectedJobId);
      const normJobTitle = matchedJob?.title?.trim().toLowerCase();
      result = result.filter(a => (a.requirementId && a.requirementId === selectedJobId) || (normJobTitle && (a.jobTitle || '').trim().toLowerCase() === normJobTitle));
    }

    // 3. Experience Filter
    if (experienceFilter && experienceFilter !== 'all') {
      result = result.filter(a => {
        const exp = (a.totalExperience || '').toLowerCase();
        if (experienceFilter === 'fresher') {
          return exp.includes('fresher') || exp.includes('0');
        }
        if (experienceFilter === '1-3') {
          return exp.includes('1') || exp.includes('2') || exp.includes('3');
        }
        if (experienceFilter === '3-5') {
          return exp.includes('3') || exp.includes('4') || exp.includes('5');
        }
        if (experienceFilter === '5+') {
          const num = parseInt(exp);
          return num >= 5 || exp.includes('5+') || exp.includes('6') || exp.includes('7');
        }
        return true;
      });
    }

    // 4. Search Filter (multi-term search across all candidate fields)
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const terms = q.split(/\s+/).filter(Boolean);
      result = result.filter(a => {
        const searchableText = [
          a.name,
          a.email,
          a.phone,
          a.jobTitle,
          a.currentDesignation,
          a.currentCompany,
          a.currentLocation,
          a.preferredLocation,
          a.totalExperience,
          a.annualSalary,
          a.noticePeriod,
          a.education,
          ...(Array.isArray(a.skills) ? a.skills : []),
          a.headline,
          a.summary,
          a.status,
          a.displayStatus,
          a.support
        ].filter(Boolean).join(' ').toLowerCase();

        return terms.every(term => searchableText.includes(term));
      });
    }

    // 5. Sort: Active candidates on top, then recency
    return [...result].sort((a, b) => {
      if (a.isActive && !b.isActive) return -1;
      if (!a.isActive && b.isActive) return 1;
      if (a.isActive && b.isActive) {
        const timeA = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
        const timeB = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
        if (timeB !== timeA) return timeB - timeA;
      }
      return new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime();
    });
  }, [allApplications, statusFilter, selectedJobId, experienceFilter, searchQuery, jobs]);

  // Pagination derived calculations
  const totalMatched = filteredApplications.length;
  const totalPages = Math.max(1, Math.ceil(totalMatched / pageSize));
  const applications = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredApplications.slice(start, start + pageSize);
  }, [filteredApplications, page, pageSize]);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('...');
      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (page < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  // Initial load on mount
  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Core Status updater that changes state and invokes API
  const executeStatusUpdate = async (appId: string, newStatus: string) => {
    setUpdatingStatusId(appId);

    let display = 'Under Review';
    if (newStatus === 'selected') display = 'Selected';
    else if (newStatus === 'rejected') display = 'Rejected';
    else if (newStatus === 'shortlisted') display = 'Shortlisted';
    else if (newStatus === 'interview_scheduled' || newStatus === 'interviewing') display = 'Interview Scheduled';

    // 1. Instantly update in allApplications - updates the view and counters with 0ms latency!
    setAllApplications(prev =>
      prev.map(app =>
        app.id === appId
          ? {
            ...app,
            status: (newStatus === 'interviewing' ? 'interview_scheduled' : newStatus) as any,
            displayStatus: display
          }
          : app
      )
    );

    if (selectedCandidate && selectedCandidate.id === appId) {
      setSelectedCandidate(prev =>
        prev
          ? {
            ...prev,
            status: (newStatus === 'interviewing' ? 'interview_scheduled' : newStatus) as any,
            displayStatus: display
          }
          : null
      );
    }

    try {
      const res = await fetch(`/api/employer/applications/${appId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json().catch(() => null);

      if (res.ok) {
        const targetApp = allApplications.find(a => a.id === appId);
        const candName = targetApp?.name || 'Candidate';
        const candEmail = data?.candidateEmail || targetApp?.email || '';

        let feedbackText = '';
        let feedbackType: 'shortlisted' | 'selected' | 'rejected' | 'default' = 'default';

        if (newStatus === 'shortlisted') {
          feedbackText = `⭐ ${candName} marked as Shortlisted! Notification email sent to ${candEmail || 'candidate'}.`;
          feedbackType = 'shortlisted';
        } else if (newStatus === 'selected') {
          feedbackText = `🎉 ${candName} marked as Selected! Congratulatory offer next-steps email sent to ${candEmail || 'candidate'}.`;
          feedbackType = 'selected';
        } else if (newStatus === 'rejected') {
          feedbackText = `✉️ ${candName} marked as Rejected. Courteous & encouraging update email sent to ${candEmail || 'candidate'}.`;
          feedbackType = 'rejected';
        }

        if (feedbackText) {
          setStatusFeedback({ message: feedbackText, type: feedbackType });
          setTimeout(() => {
            setStatusFeedback(null);
          }, 5000);
        }
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
    setUpdatingStatusId(null);
  };

  // Open Interview Scheduling Email Modal
  const openInterviewModal = (app: ApplicationItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setActiveRowStatusMenuId(null);
    setInterviewTarget(app);

    const compName = employer?.companyName || 'GoJobSync Partner Company';
    const compEmail = employer?.email || 'hr@gojobsync.com';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    setInterviewForm({
      toEmail: app.email,
      fromEmail: compEmail,
      companyName: compName,
      candidateName: app.name,
      jobTitle: app.jobTitle,
      date: tomorrowStr,
      time: '11:00',
      mode: 'video',
      meetingLink: '',
      interviewerName: employer?.contactPerson || '',
      notes: ''
    });
    setInterviewError('');
    setInterviewSuccess(false);
    setShowInterviewModal(true);
  };

  // Update Status handler with instant optimistic UI update (triggers modal on interview_scheduled)
  const handleUpdateStatus = async (appId: string, newStatus: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setActiveRowStatusMenuId(null);

    // If employer selects "Interview Scheduled", open the Interview Scheduling Email Modal!
    if (newStatus === 'interview_scheduled' || newStatus === 'interviewing') {
      const targetApp = allApplications.find(a => a.id === appId) || (selectedCandidate?.id === appId ? selectedCandidate : null);
      if (targetApp) {
        openInterviewModal(targetApp, e);
        return;
      }
    }

    await executeStatusUpdate(appId, newStatus);
  };

  // Handle interview field edits
  const handleInterviewFieldChange = (field: string, value: string) => {
    if (field === 'date' && value) {
      const nowLocal = new Date();
      const todayLocal = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
      const parsedYear = Number(value.slice(0, 4));
      if (parsedYear >= 1900 && value < todayLocal) {
        setInterviewError('Past dates cannot be selected. Please choose today or a future interview date.');
        setInterviewForm(prev => ({ ...prev, date: todayLocal }));
        return;
      }
      setInterviewError('');
    }
    setInterviewForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleConfirmInterviewSchedule = async () => {
    if (!interviewTarget) return;
    const nowLocal = new Date();
    const todayLocal = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
    if (!interviewForm.date || interviewForm.date < todayLocal) {
      setInterviewError('Past dates cannot be selected. Please choose today or a future interview date.');
      return;
    }
    if (!interviewForm.time) {
      setInterviewError('Choose an interview time.');
      return;
    }
    if (interviewForm.mode === 'video' && !interviewForm.meetingLink.trim()) {
      setInterviewError('A meeting link is required for video interviews.');
      return;
    }
    if (interviewForm.mode === 'in_person' && !interviewForm.meetingLink.trim()) {
      setInterviewError('An address is required for in-person interviews.');
      return;
    }
    const scheduledAt = new Date(`${interviewForm.date}T${interviewForm.time}:00`);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
      setInterviewError('Choose a future interview date and time.');
      return;
    }
    setSchedulingInterview(true);
    setInterviewError('');

    try {
      const response = await fetch(`/api/employer/applications/${interviewTarget.id}/interviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scheduledAt: scheduledAt.toISOString(),
          mode: interviewForm.mode,
          meetingLink: interviewForm.mode === 'video' ? interviewForm.meetingLink : undefined,
          address: interviewForm.mode === 'in_person' ? interviewForm.meetingLink : undefined,
          interviewerName: interviewForm.interviewerName,
          notes: interviewForm.notes,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || 'Failed to schedule interview.');

      setInterviewSuccess(true);
      setStatusFeedback({
        message: data?.notificationSent
          ? `Interview scheduled and invitation sent to ${interviewForm.toEmail}.`
          : `Interview saved for ${interviewForm.candidateName}; notification delivery could not be confirmed.`,
        type: 'selected'
      });
      setAllApplications((current) => current.map((app) =>
        app.id === interviewTarget.id ? { ...app, status: 'interview_scheduled' } : app
      ));
      setTimeout(() => {
        setStatusFeedback(null);
      }, 6000);

      setTimeout(() => {
        setShowInterviewModal(false);
        setInterviewSuccess(false);
      }, 1000);
    } catch (err: any) {
      setInterviewError(err.message || 'Failed to schedule interview');
    } finally {
      setSchedulingInterview(false);
    }
  };

  // Open Message Modal
  const openMessageModal = (app: ApplicationItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMessageTarget(app);
    setEmailSubject(`GoJobSync Update: Application for ${app.jobTitle}`);
    setEmailBody(
      `Dear ${app.name},\n\nThank you for applying for the ${app.jobTitle} position at our organization.\n\nWe have reviewed your profile and would like to connect with you regarding the next steps in our evaluation process.\n\nPlease let us know your availability for a brief discussion.\n\nBest regards,\nHiring Team`
    );
    setEmailError('');
    setEmailSuccess(false);
    setShowMessageModal(true);
  };

  // Send Email Handler
  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageTarget) return;
    setSendingEmail(true);
    setEmailError('');

    try {
      const res = await fetch('/api/employer/candidates/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: messageTarget.email,
          subject: emailSubject,
          message: emailBody
        })
      });
      const data = await res.json();
      if (res.ok) {
        setEmailSuccess(true);
        setTimeout(() => {
          setShowMessageModal(false);
          setEmailSuccess(false);
        }, 1500);
      } else {
        setEmailError(data.error || 'Failed to send message');
      }
    } catch (err) {
      setEmailError('Network error sending message');
    }
    setSendingEmail(false);
  };

  // Export to Excel with user requested 15 columns (exports all currently filtered candidates)
  const handleExportExcel = () => {
    try {
      const dataToExport = filteredApplications.length > 0 ? filteredApplications : allApplications;
      const exportData = dataToExport.map(a => ({
        'Job Title': a.jobTitle,
        'Date of Appl.': a.appliedDateFormatted,
        'Name': a.name,
        'Profile Score': a.profileScore,
        'Email ID': a.email,
        'Phone Number': a.phone,
        'Current Location': a.currentLocation,
        'Preferred Loc.': a.preferredLocation,
        'Total Experience': a.totalExperience,
        'Curr. Company Name': a.currentCompany,
        'Curr. Designation': a.currentDesignation,
        'Annual Salary': a.annualSalary,
        'Notice Period': a.noticePeriod,
        'Support': a.support,
        'Resume': a.resumeUrl ? 'Available' : 'Not Uploaded',
        'Status': a.displayStatus
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Applications');
      XLSX.writeFile(workbook, `Candidate_Applications_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error('Export error:', err);
      alert('Failed to export candidate applications');
    }
  };

  // Clear all filters
  const handleClearFilters = () => {
    setStatusFilter('all');
    handleSearchChange('');
    setSelectedJobId('all');
    setExperienceFilter('all');
    setPage(1);
  };

  const hasActiveFilters = statusFilter !== 'all' || searchQuery.trim() !== '' || selectedJobId !== 'all' || experienceFilter !== 'all';

  // Status Styling Badge Helper
  const getStatusBadge = (status: string, displayStatus: string) => {
    switch (status) {
      case 'under_review':
        return {
          bg: 'bg-[#fef3c7] dark:bg-amber-950/60',
          text: 'text-[#d97706] dark:text-amber-300',
          border: 'border-[#fde68a] dark:border-amber-800/80',
          label: displayStatus || 'Under Review'
        };
      case 'shortlisted':
        return {
          bg: 'bg-[#e0f2fe] dark:bg-sky-950/60',
          text: 'text-[#0369a1] dark:text-sky-300',
          border: 'border-[#bae6fd] dark:border-sky-800/80',
          label: displayStatus || 'Shortlisted'
        };
      case 'interview_scheduled':
        return {
          bg: 'bg-[#f3e8ff] dark:bg-purple-950/60',
          text: 'text-[#7e22ce] dark:text-purple-300',
          border: 'border-[#e9d5ff] dark:border-purple-800/80',
          label: displayStatus || 'Interview Scheduled'
        };
      case 'selected':
        return {
          bg: 'bg-[#dcfce7] dark:bg-emerald-950/60',
          text: 'text-[#15803d] dark:text-emerald-300',
          border: 'border-[#bbf7d0] dark:border-emerald-800/80',
          label: displayStatus || 'Selected'
        };
      case 'rejected':
        return {
          bg: 'bg-[#fee2e2] dark:bg-rose-950/60',
          text: 'text-[#b91c1c] dark:text-rose-300',
          border: 'border-[#fecaca] dark:border-rose-800/80',
          label: displayStatus || 'Rejected'
        };
      default:
        return {
          bg: 'bg-slate-100 dark:bg-slate-800',
          text: 'text-slate-700 dark:text-slate-200',
          border: 'border-slate-200 dark:border-slate-700',
          label: displayStatus || 'Under Review'
        };
    }
  };

  // Helper for Profile Score badge colors
  const getScoreBadgeClass = (score: number) => {
    if (score >= 85) return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    if (score >= 75) return 'bg-indigo-50 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
    if (score >= 60) return 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
    return 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
  };

  // Profile Data Parsers & Extractors (STRICTLY REAL DATA ONLY - NO FAKE DEFAULTS)
  const getCandidateAvatar = (cand: ApplicationItem): string | null => {
    if (cand.photoUrl && cand.photoUrl.trim() && cand.photoUrl !== 'null' && cand.photoUrl !== 'undefined') {
      return cand.photoUrl.trim();
    }
    return null;
  };

  const getCandidateHeadline = (cand: ApplicationItem): string => {
    if (cand.headline && cand.headline.trim() && cand.headline.toLowerCase() !== 'na') {
      return cand.headline.trim();
    }
    if (cand.currentDesignation && cand.currentDesignation.toLowerCase() !== 'na' && cand.currentDesignation.trim()) {
      return cand.currentCompany && cand.currentCompany.toLowerCase() !== 'na' && cand.currentCompany.trim()
        ? `${cand.currentDesignation} at ${cand.currentCompany}`
        : cand.currentDesignation;
    }
    if (cand.preferredRoles && cand.preferredRoles.toLowerCase() !== 'na') {
      return cand.preferredRoles;
    }
    return cand.jobTitle || 'Candidate';
  };

  const getCandidateSummary = (cand: ApplicationItem): string | null => {
    if (cand.summary && cand.summary.trim() && cand.summary.toLowerCase() !== 'na') {
      return cand.summary.trim();
    }
    if (cand.coverNote && cand.coverNote.trim() && cand.coverNote.toLowerCase() !== 'na') {
      return cand.coverNote.trim();
    }
    return null;
  };

  interface ParsedExperienceItem {
    role: string;
    company: string;
    location?: string;
    duration?: string;
    bullets?: string[];
    description?: string;
  }

  const getCandidateExperience = (cand: ApplicationItem): ParsedExperienceItem[] => {
    if (cand.experienceRaw) {
      try {
        const parsed = JSON.parse(cand.experienceRaw);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((item: any) =>
            item &&
            ((item.role && item.role.trim() && item.role.toLowerCase() !== 'student') ||
              (item.company && item.company.trim() && item.company.toLowerCase() !== 'student' && item.company.toLowerCase() !== 'not applicable' && item.company.toLowerCase() !== 'na'))
          );
          if (valid.length > 0) {
            return valid.map((item: any) => {
              const role = item.role || cand.currentDesignation || 'Role';
              const company = item.company || cand.currentCompany || '';
              const location = item.location || '';
              let duration = '';
              if (item.from || item.to) {
                duration = `${item.from || ''} – ${item.to || (item.current ? 'Present' : '')}`.trim();
              } else if (item.duration) {
                duration = item.duration;
              }

              const bullets: string[] = Array.isArray(item.bullets)
                ? item.bullets.filter(Boolean)
                : (item.description ? item.description.split('\n').map((s: string) => s.trim()).filter(Boolean) : []);

              return {
                role,
                company,
                location,
                duration,
                bullets,
                description: item.description || ''
              };
            });
          }
        }
      } catch {
        // not JSON
      }
    }

    if (cand.currentCompany && cand.currentCompany.toLowerCase() !== 'na' && cand.currentCompany.trim()) {
      return [
        {
          role: cand.currentDesignation && cand.currentDesignation.toLowerCase() !== 'na' ? cand.currentDesignation : 'Employee',
          company: cand.currentCompany,
          location: cand.currentLocation !== 'NA' ? cand.currentLocation : '',
          duration: cand.totalExperience !== 'Fresher' && cand.totalExperience !== '0' ? cand.totalExperience : '',
          bullets: []
        }
      ];
    }

    return [];
  };

  interface ParsedEducationItem {
    degree: string;
    college?: string;
    year?: string;
    cgpa?: string;
  }

  const getCandidateEducation = (cand: ApplicationItem): ParsedEducationItem[] => {
    if (cand.educationRaw) {
      try {
        const parsed = JSON.parse(cand.educationRaw);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((item: any) =>
            item &&
            ((item.degree && item.degree.trim() && item.degree.toLowerCase() !== 'na') ||
              (item.college && item.college.trim() && item.college.toLowerCase() !== 'na') ||
              (item.qualification && item.qualification.trim()))
          );
          if (valid.length > 0) {
            return valid.map((item: any) => ({
              degree: item.degree || item.qualification || 'Degree',
              college: item.college || item.institution || '',
              year: item.year || item.duration || '',
              cgpa: item.cgpa ? `CGPA: ${item.cgpa} / 10` : (item.grade ? `Grade: ${item.grade}` : '')
            }));
          }
        }
      } catch {
        // not JSON
      }
    }

    if (cand.education && cand.education.toLowerCase() !== 'na' && cand.education.trim()) {
      return [
        {
          degree: cand.education,
          college: '',
          year: '',
          cgpa: ''
        }
      ];
    }

    return [];
  };

  const getCandidateCertifications = (cand: ApplicationItem): { title: string; issuer?: string; issued?: string }[] => {
    // Return ONLY real certifications. No hardcoded dummy certifications!
    return [];
  };

  interface ParsedLanguageItem {
    language: string;
    proficiency?: string;
  }

  const getCandidateLanguages = (cand: ApplicationItem): ParsedLanguageItem[] => {
    if (cand.languages) {
      try {
        const parsed = JSON.parse(cand.languages);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
            .filter((l: any) => l && (l.language || l.name))
            .map((l: any) => ({
              language: l.language || l.name,
              proficiency: l.proficiency || ''
            }));
        }
      } catch {
        const parts = cand.languages.split(',').map(s => s.trim()).filter(Boolean);
        if (parts.length > 0 && parts[0].toLowerCase() !== 'na') {
          return parts.map(l => ({ language: l, proficiency: '' }));
        }
      }
    }
    return [];
  };

  const getCandidateSkills = (cand: ApplicationItem): string[] => {
    if (Array.isArray(cand.skills) && cand.skills.length > 0) {
      return cand.skills.filter(s => s && s.trim() && s.toLowerCase() !== 'general' && s.toLowerCase() !== 'na');
    }
    return [];
  };

  return (
    <div className="space-y-6">
      {selectedCandidate ? (
        /* =========================================================================
           CANDIDATE FULL PROFILE VIEW (Matching user's screenshots)
           ========================================================================= */
        <div className="space-y-6 animate-fade-in">
          {/* Back Navigation Bar */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedCandidate(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer"
            >
              <ArrowLeft size={15} /> Back to Applications
            </button>
            <span className="text-xs text-slate-400 dark:text-slate-400 font-medium">
              Viewing profile for <strong className="text-slate-700 dark:text-white">{selectedCandidate.name}</strong>
            </span>
          </div>

          {/* Top Profile Header Card */}
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-xs relative">
            <div className="flex flex-col md:flex-row md:items-start gap-6">
              {/* Avatar with Online indicator */}
              <div className="relative shrink-0 self-center md:self-start">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-emerald-500/20 shadow-md overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  {getCandidateAvatar(selectedCandidate) ? (
                    <img
                      src={getCandidateAvatar(selectedCandidate)!}
                      alt={selectedCandidate.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-linear-to-br from-[#4F46E5] to-[#6366F1] flex items-center justify-center text-white font-extrabold text-2xl sm:text-3xl">
                      {selectedCandidate.name
                        .split(' ')
                        .map(n => n[0])
                        .filter(Boolean)
                        .slice(0, 2)
                        .join('')
                        .toUpperCase() || 'C'}
                    </div>
                  )}
                </div>
                <span
                  className="absolute bottom-1 right-2 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900 ring-2 ring-emerald-400"
                  title="Verified Profile"
                />
              </div>

              {/* Header Info */}
              <div className="flex-1 min-w-0">
                {/* Name + Verified Badge */}
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {selectedCandidate.name}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] dark:bg-indigo-950/70 text-[#4F46E5] dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800 shadow-2xs">
                    <CheckCircle2 size={13} className="text-[#4F46E5] dark:text-indigo-400" />
                    Verified Profile
                  </span>
                </div>

                {/* Headline */}
                <p className="text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-200 mt-1">
                  {getCandidateHeadline(selectedCandidate)}
                </p>

                {/* Location, Email, Phone */}
                <div className="flex flex-wrap items-center gap-4 sm:gap-6 mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={15} className="text-[#4F46E5] dark:text-indigo-400" />
                    {selectedCandidate.currentLocation && selectedCandidate.currentLocation !== 'NA'
                      ? selectedCandidate.currentLocation
                      : (selectedCandidate.preferredLocation || 'Location not specified')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={15} className="text-[#4F46E5] dark:text-indigo-400" />
                    {selectedCandidate.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={15} className="text-[#4F46E5] dark:text-indigo-400" />
                    {selectedCandidate.phone}
                  </span>
                </div>

                {/* Indeed-Style Qualification Screening Match Card */}
                <div className="bg-slate-50/80 dark:bg-slate-900/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-2 mt-4">
                  <h4 className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Award size={13} className="text-emerald-600 dark:text-emerald-400" /> Qualification & Screening Match
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/90 dark:border-slate-700 shadow-2xs">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <Check size={12} />
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Education:</span>
                        <span className="text-slate-600 dark:text-slate-300 ml-1">{selectedCandidate.education && selectedCandidate.education !== 'NA' ? selectedCandidate.education : 'Graduate degree'}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/90 dark:border-slate-700 shadow-2xs">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <Check size={12} />
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Experience:</span>
                        <span className="text-slate-600 dark:text-slate-300 ml-1">{selectedCandidate.totalExperience && selectedCandidate.totalExperience !== 'NA' ? selectedCandidate.totalExperience : 'Relevant experience'}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/90 dark:border-slate-700 shadow-2xs">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <Check size={12} />
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Location:</span>
                        <span className="text-slate-600 dark:text-slate-300 ml-1">{selectedCandidate.currentLocation && selectedCandidate.currentLocation !== 'NA' ? selectedCandidate.currentLocation : 'Location flexible'}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/90 dark:border-slate-700 shadow-2xs">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <Check size={12} />
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Skills Match:</span>
                        <span className="text-slate-600 dark:text-slate-300 ml-1">{getCandidateSkills(selectedCandidate).slice(0, 3).join(', ') || 'Keywords matched'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Application Status & Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  {/* Status Dropdown */}
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <span className="text-slate-500 dark:text-slate-400 font-semibold">Application Status:</span>
                    <div className="relative">
                      <select
                        value={selectedCandidate.status}
                        onChange={(e) => handleUpdateStatus(selectedCandidate.id, e.target.value)}
                        className="appearance-none bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-[#4F46E5] text-slate-800 dark:text-slate-100 font-bold text-xs py-2 pl-3.5 pr-8 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#4F46E5] cursor-pointer"
                      >
                        <option value="under_review">Under Review</option>
                        <option value="shortlisted">Shortlisted</option>
                        <option value="interview_scheduled">Interview Scheduled</option>
                        <option value="selected">Selected</option>
                        <option value="rejected">Rejected</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none" />
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      onClick={() => openMessageModal(selectedCandidate)}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                    >
                      <MessageSquare size={14} /> Message Candidate
                    </button>

                    <button
                      onClick={(e) => handleUpdateStatus(selectedCandidate.id, 'selected', e)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${selectedCandidate.status === 'selected'
                          ? 'bg-emerald-700 text-white ring-2 ring-emerald-400 font-extrabold'
                          : 'bg-[#059669] hover:bg-[#047857] text-white'
                        }`}
                    >
                      <Check size={14} /> {selectedCandidate.status === 'selected' ? 'Selected' : 'Select'}
                    </button>

                    <button
                      onClick={(e) => handleUpdateStatus(selectedCandidate.id, 'rejected', e)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border shadow-xs cursor-pointer ${selectedCandidate.status === 'rejected'
                          ? 'bg-rose-100 dark:bg-rose-900/80 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700 font-extrabold'
                          : 'bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                        }`}
                    >
                      <X size={14} /> {selectedCandidate.status === 'rejected' ? 'Rejected' : 'Reject'}
                    </button>
                  </div>
                </div>

                {/* Portfolio & Profiles row (ONLY SHOW ACTUAL CANDIDATE LINKS) */}
                {(() => {
                  const hasGithub = Boolean(selectedCandidate.githubUrl && selectedCandidate.githubUrl.trim() && selectedCandidate.githubUrl !== 'NA');
                  const hasLinkedin = Boolean(selectedCandidate.linkedinUrl && selectedCandidate.linkedinUrl.trim() && selectedCandidate.linkedinUrl !== 'NA');
                  const hasPortfolio = Boolean(selectedCandidate.portfolioUrl && selectedCandidate.portfolioUrl.trim() && selectedCandidate.portfolioUrl !== 'NA');
                  const hasLeetcode = Boolean(selectedCandidate.leetcodeUrl && selectedCandidate.leetcodeUrl.trim() && selectedCandidate.leetcodeUrl !== 'NA');

                  if (!hasGithub && !hasLinkedin && !hasPortfolio && !hasLeetcode) {
                    return null;
                  }

                  return (
                    <div className="flex flex-wrap items-center gap-3 mt-4 pt-3.5 border-t border-slate-100 text-xs">
                      <span className="font-extrabold text-slate-500 tracking-wider text-[11px] uppercase">
                        PORTFOLIO & PROFILES:
                      </span>
                      {hasGithub && (
                        <a
                          href={selectedCandidate.githubUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-slate-900 font-semibold transition-colors"
                        >
                          <GithubIcon className="w-3.5 h-3.5 text-slate-700" /> GitHub
                        </a>
                      )}
                      {hasLinkedin && (
                        <a
                          href={selectedCandidate.linkedinUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-slate-900 font-semibold transition-colors"
                        >
                          <LinkedinIcon className="w-3.5 h-3.5 text-[#0077b5]" /> LinkedIn
                        </a>
                      )}
                      {hasPortfolio && (
                        <a
                          href={selectedCandidate.portfolioUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-slate-900 font-semibold transition-colors"
                        >
                          <Globe size={13} className="text-[#4F46E5]" /> Personal Portfolio
                        </a>
                      )}
                      {hasLeetcode && (
                        <a
                          href={selectedCandidate.leetcodeUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-slate-900 font-semibold transition-colors"
                        >
                          LeetCode
                        </a>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column (8 cols) */}
            <div className="lg:col-span-8 space-y-6">
              {/* About Candidate */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3">About Candidate</h2>
                <p className="text-slate-600 text-sm leading-relaxed">
                  {getCandidateSummary(selectedCandidate) || 'No professional summary provided by the candidate.'}
                </p>
              </div>

              {/* Work Experience */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2.5 mb-6">
                  <Briefcase className="text-[#4F46E5]" size={20} />
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">Work Experience</h2>
                </div>

                {(() => {
                  const exps = getCandidateExperience(selectedCandidate);
                  if (exps.length === 0) {
                    return (
                      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
                        <p className="text-sm font-bold text-slate-800">
                          Fresher / Entry-Level
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          No corporate work experience listed. The candidate has applied for entry-level roles.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-6">
                      {exps.map((exp, idx) => (
                        <div key={idx} className={idx > 0 ? 'pt-6 border-t border-slate-100' : ''}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-slate-900">{exp.role}</h3>
                            {exp.duration && (
                              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                                {exp.duration}
                              </span>
                            )}
                          </div>
                          {(exp.company || exp.location) && (
                            <p className="text-[#4F46E5] font-semibold text-sm mt-0.5">
                              {exp.company} {exp.company && exp.location && '•'} {exp.location}
                            </p>
                          )}
                          {exp.bullets && exp.bullets.length > 0 && (
                            <ul className="mt-3 space-y-2">
                              {exp.bullets.map((bullet: string, bIdx: number) => (
                                <li key={bIdx} className="text-slate-600 text-xs sm:text-sm leading-relaxed flex items-start gap-2.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0" />
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Education */}
              {(() => {
                const edus = getCandidateEducation(selectedCandidate);
                if (edus.length === 0) return null;

                return (
                  <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center gap-2.5 mb-5">
                      <GraduationCap className="text-[#4F46E5]" size={20} />
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">Education</h2>
                    </div>
                    <div className="space-y-4">
                      {edus.map((edu, idx) => (
                        <div key={idx} className={idx > 0 ? 'pt-4 border-t border-slate-100' : ''}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-slate-900">{edu.degree}</h3>
                            {edu.year && <span className="text-xs font-semibold text-slate-500">{edu.year}</span>}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                            {edu.college && <p className="text-slate-600 text-sm">{edu.college}</p>}
                            {edu.cgpa && <span className="text-[#4F46E5] font-bold text-sm">{edu.cgpa}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Certifications & Licenses (RENDER ONLY IF REAL CANDIDATE CERTS EXIST) */}
              {(() => {
                const certs = getCandidateCertifications(selectedCandidate);
                if (certs.length === 0) return null;

                return (
                  <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center gap-2.5 mb-5">
                      <Award className="text-[#4F46E5]" size={20} />
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">Certifications & Licenses</h2>
                    </div>
                    <div className="space-y-4">
                      {certs.map((cert, idx) => (
                        <div key={idx} className={idx > 0 ? 'pt-4 border-t border-slate-100' : ''}>
                          <h3 className="text-sm font-bold text-slate-900">{cert.title}</h3>
                          {(cert.issuer || cert.issued) && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {cert.issuer} {cert.issuer && cert.issued && '•'} {cert.issued}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Right Column (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              {/* Application Overview */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">Application Overview</h2>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5] border border-indigo-200/60">
                    {selectedCandidate.profileScore || '90%'} Match
                  </span>
                </div>

                <div className="space-y-3.5 text-xs sm:text-sm">
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Applied For:</span>
                    <span className="font-bold text-slate-900 text-right">{selectedCandidate.jobTitle}</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Applied Date:</span>
                    <span className="font-medium text-slate-700">{selectedCandidate.appliedDateFormatted}</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Notice Period:</span>
                    <span className="font-bold text-[#4F46E5]">{selectedCandidate.noticePeriod}</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-slate-500 font-medium">Expected CTC:</span>
                    <span className="font-bold text-slate-900">{selectedCandidate.annualSalary}</span>
                  </div>
                </div>
              </div>

              {/* Skills & Tech Stack */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">Skills & Tech Stack</h2>
                {(() => {
                  const skills = getCandidateSkills(selectedCandidate);
                  if (skills.length === 0) {
                    return <p className="text-xs text-slate-400">No skills listed by candidate.</p>;
                  }
                  return (
                    <div className="flex flex-wrap gap-2">
                      {skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EEF2FF] text-[#4F46E5] border border-indigo-200/50 hover:bg-[#E0E7FF] transition-colors"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Candidate Resume */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">Candidate Resume</h2>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3.5 mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#EEF2FF] border border-indigo-200 flex items-center justify-center text-[#4F46E5] shrink-0">
                    <FileText size={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {selectedCandidate.name.replace(/\s+/g, '_')}_Resume.pdf
                    </p>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      ATS Score: {selectedCandidate.scoreNumber ? `${selectedCandidate.scoreNumber}/100` : selectedCandidate.profileScore || 'Available'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => handleOpenCv(selectedCandidate, e)}
                    className="w-full bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-xs transition-colors text-xs sm:text-sm cursor-pointer"
                  >
                    <Eye size={15} /> View CV
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      if (selectedCandidate.resumeUrl) {
                        downloadResumeSafe(selectedCandidate.resumeUrl, `${selectedCandidate.name.replace(/\s+/g, '_')}_Resume.pdf`, e);
                      } else {
                        handleOpenCv(selectedCandidate, e);
                      }
                    }}
                    className="w-full bg-[#0f172a] hover:bg-[#1e293b] text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-xs transition-colors text-xs sm:text-sm cursor-pointer"
                  >
                    <Download size={15} /> Download CV
                  </button>
                </div>
              </div>

              {/* Languages */}
              {(() => {
                const langs = getCandidateLanguages(selectedCandidate);
                if (langs.length === 0) return null;

                return (
                  <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">Languages</h2>
                    <div className="space-y-3 text-xs sm:text-sm">
                      {langs.map((lang, idx) => (
                        <div key={idx} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                          <span className="font-semibold text-slate-800">{lang.language}</span>
                          <span className="text-slate-500 font-medium">{lang.proficiency || 'Known'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* =========================================================================
              1. HEADER SECTION
              ========================================================================= */}
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              Candidate Applications
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Review direct job applicants and access AI-matched candidate CVs from our 90,000+ talent pool.
            </p>
          </div>

          {/* =========================================================================
          DUAL-TAB CONTROLLER: Direct Applicants vs AI-Matched Talent Pool
          ========================================================================= */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-2 bg-slate-100/90 rounded-2xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveMainTab('applied')}
                className={`flex items-center gap-2.5 px-4 sm:px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${activeMainTab === 'applied'
                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80 ring-2 ring-[#4F46E5]/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
              >
                <Briefcase size={16} className={activeMainTab === 'applied' ? 'text-[#4F46E5]' : 'text-slate-400'} />
                <span>Direct Job Applicants</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${activeMainTab === 'applied' ? 'bg-[#EEF2FF] text-[#4F46E5]' : 'bg-slate-200 text-slate-600'
                  }`}>
                  {stats.total}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMainTab('ai_matched');
                  if (aiCandidates.length === 0) fetchAiMatchedCandidates();
                }}
                className={`flex items-center gap-2.5 px-4 sm:px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${activeMainTab === 'ai_matched'
                    ? 'bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-md shadow-indigo-500/20'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
                  }`}
              >
                <Target size={16} className={activeMainTab === 'ai_matched' ? 'text-amber-300' : 'text-amber-500'} />
                <span>AI-Matched Candidate CVs</span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${activeMainTab === 'ai_matched'
                    ? 'bg-white/20 text-white'
                    : 'bg-indigo-100 text-[#4F46E5] border border-indigo-200'
                  }`}>
                  {aiPlanLoaded ? `${aiPlanInfo.cvQuota} CVs` : '...'}
                </span>
              </button>
            </div>

            {/* Quota info badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white/90 rounded-xl border border-slate-200/80 text-xs text-slate-600 self-end sm:self-auto">
              <span className="font-semibold text-slate-500">Active Package:</span>
              {aiPlanLoaded ? (
                <>
                  <span className="font-bold text-[#4F46E5]">{aiPlanInfo.planName}</span>
                  <span className="text-slate-300">•</span>
                  <span className="font-semibold text-emerald-600">{aiPlanInfo.cvQuota} Profiles / Job</span>
                </>
              ) : (
                <span className="font-semibold text-slate-400">Loading plan...</span>
              )}
            </div>
          </div>

          {activeMainTab === 'applied' ? (
            <>

              {/* =========================================================================
          2. METRIC PILL COUNTERS
          ========================================================================= */}
              <div className="flex flex-wrap items-center gap-3">
                {/* All Applications */}
                <button
                  onClick={() => { setStatusFilter('all'); setPage(1); }}
                  className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${statusFilter === 'all'
                      ? 'bg-[#EEF2FF] dark:bg-indigo-950/80 text-[#4F46E5] dark:text-indigo-300 border-[#4F46E5] dark:border-indigo-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                >
                  <span className="font-bold text-[#4F46E5] dark:text-indigo-400">{stats.total}</span>
                  <span>All Applications</span>
                </button>

                {/* Active on Portal Pill */}
                <button
                  onClick={() => { setStatusFilter('active'); setPage(1); }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${statusFilter === 'active'
                      ? 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-500 dark:border-emerald-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{stats.active || 0}</span>
                  <span>Active Today</span>
                </button>

                {/* Under Review */}
                <button
                  onClick={() => { setStatusFilter('under_review'); setPage(1); }}
                  className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${statusFilter === 'under_review'
                      ? 'bg-[#fffbeb] dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border-amber-500 dark:border-amber-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                >
                  <span className="font-bold text-amber-600 dark:text-amber-400">{stats.underReview}</span>
                  <span>Under Review</span>
                </button>

                {/* Shortlisted */}
                <button
                  onClick={() => { setStatusFilter('shortlisted'); setPage(1); }}
                  className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${statusFilter === 'shortlisted'
                      ? 'bg-sky-50 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 border-sky-500 dark:border-sky-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                >
                  <span className="font-bold text-slate-900 dark:text-white">{stats.shortlisted}</span>
                  <span>Shortlisted</span>
                </button>

                {/* Selected */}
                <button
                  onClick={() => { setStatusFilter('selected'); setPage(1); }}
                  className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${statusFilter === 'selected'
                      ? 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-500 dark:border-emerald-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                >
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{stats.selected}</span>
                  <span>Selected</span>
                </button>

                {/* Rejected */}
                <button
                  onClick={() => { setStatusFilter('rejected'); setPage(1); }}
                  className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${statusFilter === 'rejected'
                      ? 'bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border-rose-500 dark:border-rose-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                >
                  <span className="font-bold text-rose-600 dark:text-rose-400">{stats.rejected}</span>
                  <span>Rejected</span>
                </button>
              </div>

              {/* =========================================================================
          3. MAIN CARD CONTAINER WITH CONTROLS & 15-COLUMN TABLE
          ========================================================================= */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
                {/* Top Controls Toolbar */}
                <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-3.5">
                  {/* Row 1: Search Bar & Actions - Anchored and Layout-Stable */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-2xl">
                      <Search
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                      />
                      <input
                        type="text"
                        placeholder="Search candidates by name, skill, company..."
                        value={searchQuery}
                        onChange={(e) => {
                          handleSearchChange(e.target.value);
                        }}
                        className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#4F46E5] dark:focus:border-indigo-400 transition-colors shadow-2xs"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => {
                            handleSearchChange('');
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => fetchApplications(true)}
                        disabled={isRefreshing || loading}
                        className="flex items-center gap-1.5 px-3.5 py-2.5 text-slate-700 dark:text-slate-200 hover:text-[#4F46E5] dark:hover:text-indigo-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#4F46E5]/40 hover:bg-[#EEF2FF]/60 dark:hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-40 text-xs font-bold cursor-pointer shadow-2xs"
                        title="Refresh candidate applications"
                      >
                        <RotateCcw size={14} className={isRefreshing ? 'animate-spin text-[#4F46E5] dark:text-indigo-400' : ''} />
                        <span className="hidden sm:inline">Refresh</span>
                      </button>

                      <button
                        onClick={handleExportExcel}
                        disabled={applications.length === 0}
                        className="flex items-center gap-1.5 px-3.5 py-2.5 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs text-xs font-bold cursor-pointer"
                        title="Export all columns to Excel"
                      >
                        <Download size={15} />
                        <span>Export</span>
                      </button>
                    </div>
                  </div>

                  {/* Row 2: Filter Controls - Status, Job, Experience, Reset (Dedicated row prevents any search layout shifts) */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    {/* Custom Status Select Dropdown */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStatusDropdownOpen(!statusDropdownOpen);
                        }}
                        className="min-w-[190px] px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 flex items-center justify-between transition-colors shadow-2xs cursor-pointer"
                      >
                        <span>
                          {statusFilter === 'all' && 'All Applications'}
                          {statusFilter === 'active' && 'Active on Portal 🟢'}
                          {statusFilter === 'under_review' && 'Under Review'}
                          {statusFilter === 'shortlisted' && 'Shortlisted'}
                          {statusFilter === 'selected' && 'Selected'}
                          {statusFilter === 'rejected' && 'Rejected'}
                        </span>
                        <ChevronDown size={16} className="text-slate-400 dark:text-slate-300" />
                      </button>

                      {statusDropdownOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute left-0 top-full mt-1.5 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1.5 z-40 animate-fade-in"
                        >
                          {[
                            { key: 'all', label: 'All Applications' },
                            { key: 'active', label: 'Active on Portal 🟢' },
                            { key: 'under_review', label: 'Under Review' },
                            { key: 'shortlisted', label: 'Shortlisted' },
                            { key: 'selected', label: 'Selected' },
                            { key: 'rejected', label: 'Rejected' }
                          ].map(item => (
                            <button
                              key={item.key}
                              onClick={() => {
                                setStatusFilter(item.key);
                                setPage(1);
                                setStatusDropdownOpen(false);
                              }}
                              className={`w-full text-left px-4 py-2 text-sm transition-colors flex items-center justify-between cursor-pointer ${statusFilter === item.key
                                  ? 'bg-slate-100 dark:bg-slate-700 font-bold text-slate-900 dark:text-white'
                                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80'
                                }`}
                            >
                              <span>{item.label}</span>
                              {statusFilter === item.key && <Check size={14} className="text-[#4F46E5] dark:text-indigo-400" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Job Opening Filter */}
                    {jobs.length > 0 && (
                      <select
                        value={selectedJobId}
                        onChange={(e) => {
                          setSelectedJobId(e.target.value);
                          setPage(1);
                        }}
                        className="px-3.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:border-[#4F46E5] shadow-2xs transition-colors max-w-[220px] cursor-pointer"
                      >
                        <option value="all">All Jobs ({stats.total})</option>
                        {jobs.map(j => (
                          <option key={j.id} value={j.id}>
                            {j.title} ({j.count})
                          </option>
                        ))}
                      </select>
                    )}

                    {/* Experience Filter */}
                    <select
                      value={experienceFilter}
                      onChange={(e) => {
                        setExperienceFilter(e.target.value);
                        setPage(1);
                      }}
                      className="px-3.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:border-[#4F46E5] shadow-2xs transition-colors cursor-pointer"
                    >
                      <option value="all">All Experience</option>
                      <option value="fresher">Fresher</option>
                      <option value="1-3">1 - 3 Years</option>
                      <option value="3-5">3 - 5 Years</option>
                      <option value="5+">5+ Years</option>
                    </select>

                    {/* Reset Button */}
                    {hasActiveFilters && (
                      <button
                        onClick={handleClearFilters}
                        className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer ml-auto sm:ml-0"
                        title="Clear all filters"
                      >
                        <RotateCcw size={13} />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Active Search Filter Pill Banner */}
                {searchQuery.trim() !== '' && (
                  <div className="px-5 py-2.5 bg-indigo-50/70 dark:bg-indigo-950/50 border-b border-indigo-100 dark:border-indigo-900/60 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200 font-medium">
                      <Search size={14} className="text-[#4F46E5] dark:text-indigo-400" />
                      <span>
                        Filtered by keyword: <span className="font-bold underline text-[#4F46E5] dark:text-indigo-300">"{searchQuery}"</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-[#4F46E5] dark:text-indigo-300 font-extrabold border border-indigo-200 dark:border-indigo-800">
                        {totalMatched} {totalMatched === 1 ? 'candidate' : 'candidates'} found
                      </span>
                    </div>
                    <button
                      onClick={() => handleSearchChange('')}
                      className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <X size={13} />
                      <span>Clear search</span>
                    </button>
                  </div>
                )}

                {/* =========================================================================
            4. THE REQUESTED 15-COLUMN TABLE (+ STATUS, MESSAGE, ACTIONS)
            ========================================================================= */}
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">
                        {/* 1. Job Title */}
                        <th className="py-3.5 px-4 sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-200 min-w-[200px]">
                          Job Title
                        </th>
                        {/* 2. Date of Appl. */}
                        <th className="py-3.5 px-4 min-w-[120px]">Date of Appl.</th>
                        {/* 3. Name */}
                        <th className="py-3.5 px-4 min-w-[180px]">Name</th>
                        {/* 4. Profile Score */}
                        <th className="py-3.5 px-4 min-w-[110px] text-center">Profile Score</th>
                        {/* 5. Email ID */}
                        <th className="py-3.5 px-4 min-w-[190px]">Email ID</th>
                        {/* 6. Phone Number */}
                        <th className="py-3.5 px-4 min-w-[140px]">Phone Number</th>
                        {/* 7. Current Location */}
                        <th className="py-3.5 px-4 min-w-[170px]">Current Location</th>
                        {/* 8. Preferred Loc. */}
                        <th className="py-3.5 px-4 min-w-[150px]">Preferred Loc.</th>
                        {/* 9. Total Experience */}
                        <th className="py-3.5 px-4 min-w-[130px]">Total Experience</th>
                        {/* 10. Curr. Company Name */}
                        <th className="py-3.5 px-4 min-w-[160px]">Curr. Company Name</th>
                        {/* 11. Curr. Designation */}
                        <th className="py-3.5 px-4 min-w-[170px]">Curr. Designation</th>
                        {/* 12. Annual Salary */}
                        <th className="py-3.5 px-4 min-w-[130px]">Annual Salary</th>
                        {/* 13. Notice Period */}
                        <th className="py-3.5 px-4 min-w-[140px]">Notice Period</th>
                        {/* 14. Support */}
                        <th className="py-3.5 px-4 min-w-[140px]">Support</th>
                        {/* 15. Resume */}
                        <th className="py-3.5 px-4 min-w-[110px] text-center">Resume</th>
                        {/* Status */}
                        <th className="py-3.5 px-4 min-w-[160px]">Status</th>
                        {/* Message */}
                        <th className="py-3.5 px-4 min-w-[110px] text-center">Message</th>
                        {/* Decision / Action */}
                        <th className="py-3.5 px-4 min-w-[240px] text-right pr-6">Decision / Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loading && allApplications.length === 0 ? (
                        <tr>
                          <td colSpan={18} className="py-16 text-center text-slate-400">
                            <div className="flex flex-col items-center justify-center gap-3">
                              <div className="w-8 h-8 border-3 border-[#4F46E5] border-t-transparent rounded-full animate-spin" />
                              <span className="text-sm font-medium">Loading candidate applications...</span>
                            </div>
                          </td>
                        </tr>
                      ) : applications.length === 0 ? (
                        <tr>
                          <td colSpan={18} className="py-16 text-center">
                            <div className="max-w-sm mx-auto flex flex-col items-center justify-center text-center">
                              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                                <Briefcase size={22} />
                              </div>
                              <div className="text-base font-bold text-slate-800">
                                {searchQuery.trim() ? 'No matching candidates found' : 'No applications found'}
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                {searchQuery.trim()
                                  ? `No candidates match "${searchQuery}". Check the spelling or try searching by role, skills, or location.`
                                  : hasActiveFilters
                                    ? 'Try adjusting or clearing your filters to see more results.'
                                    : 'As soon as candidates apply to your jobs, they will appear here.'}
                              </p>
                              {hasActiveFilters && (
                                <button
                                  onClick={handleClearFilters}
                                  className="mt-3 px-4 py-2 bg-[#4F46E5] text-white text-xs font-bold rounded-xl hover:bg-[#4338CA] transition-colors"
                                >
                                  Clear Filters
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : (
                        applications.map((app) => {
                          const statusStyle = getStatusBadge(app.status, app.displayStatus);
                          const isStatusMenuOpen = activeRowStatusMenuId === app.id;

                          return (
                            <tr
                              key={app.id}
                              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors group"
                            >
                              {/* 1. Job Title (Sticky Left for easy reading) */}
                              <td className="py-3.5 px-4 sticky left-0 z-10 bg-white dark:bg-[#111827] group-hover:bg-slate-50/80 dark:group-hover:bg-slate-800/60 transition-colors border-r border-slate-100 dark:border-slate-800">
                                <div className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]" title={app.jobTitle}>
                                  {app.jobTitle}
                                </div>
                              </td>

                              {/* 2. Date of Appl. */}
                              <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                  <Calendar size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                  <span>{app.appliedDateFormatted}</span>
                                </div>
                              </td>

                              {/* 3. Name (with Avatar photo/initials & Active Status) */}
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="flex items-center gap-2.5">
                                  <div className="relative">
                                    <div className="w-8 h-8 rounded-full shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center">
                                      {app.photoUrl ? (
                                        <img
                                          src={app.photoUrl}
                                          alt={app.name}
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <div className="w-full h-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-200 font-bold text-[10px] uppercase">
                                          {app.name
                                            .split(' ')
                                            .filter(Boolean)
                                            .slice(0, 2)
                                            .map(p => p[0])
                                            .join('')}
                                        </div>
                                      )}
                                    </div>
                                    {app.isActive && (
                                      <span
                                        className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full shadow-xs"
                                        title="Active candidate on GoJobSync"
                                      />
                                    )}
                                  </div>
                                  <div className="flex flex-col">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-slate-900 dark:text-white">{app.name}</span>
                                      {app.isActive && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shadow-2xs">
                                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                          {app.activeStatusText || 'Active'}
                                        </span>
                                      )}
                                    </div>
                                    {/* Indeed Qualification Match Badges */}
                                    <div className="flex flex-wrap items-center gap-1 mt-1">
                                      {app.education && app.education !== 'NA' && (
                                        <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800 px-1.5 py-0.2 rounded" title="Education qualification matched">
                                          <Check size={9} className="text-emerald-600 dark:text-emerald-400" /> {app.education.slice(0, 18)}
                                        </span>
                                      )}
                                      {app.totalExperience && app.totalExperience !== '0' && app.totalExperience !== 'NA' && (
                                        <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800 px-1.5 py-0.2 rounded" title="Experience matched">
                                          <Check size={9} className="text-blue-600 dark:text-blue-400" /> {app.totalExperience}
                                        </span>
                                      )}
                                      {app.skills && app.skills.length > 0 && (
                                        <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800 px-1.5 py-0.2 rounded" title="Required skills matched">
                                          <Check size={9} className="text-indigo-600 dark:text-indigo-400" /> {app.skills[0]}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* 4. Profile Score */}
                              <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-[11px] border ${getScoreBadgeClass(app.scoreNumber)}`}>
                                  <Award size={11} />
                                  {app.profileScore}
                                </span>
                              </td>

                              {/* 5. Email ID */}
                              <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                <a
                                  href={`mailto:${app.email}`}
                                  className="hover:text-[#4F46E5] dark:hover:text-indigo-400 hover:underline flex items-center gap-1.5 text-slate-700 dark:text-slate-200"
                                  title={app.email}
                                >
                                  <Mail size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                  <span className="truncate max-w-[170px]">{app.email}</span>
                                </a>
                              </td>

                              {/* 6. Phone Number */}
                              <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-mono text-xs">
                                  <Phone size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                  <span>{app.phone || '-'}</span>
                                </div>
                              </td>

                              {/* 7. Current Location */}
                              <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                  <MapPin size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                  <span className="truncate max-w-[160px] title={app.currentLocation}">
                                    {app.currentLocation}
                                  </span>
                                </div>
                              </td>

                              {/* 8. Preferred Loc. */}
                              <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                <span className="truncate max-w-[140px] block" title={app.preferredLocation}>
                                  {app.preferredLocation}
                                </span>
                              </td>

                              {/* 9. Total Experience */}
                              <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700 font-medium">
                                  {app.totalExperience}
                                </span>
                              </td>

                              {/* 10. Curr. Company Name */}
                              <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                                  <Building2 size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                  <span className="truncate max-w-[150px]" title={app.currentCompany}>
                                    {app.currentCompany}
                                  </span>
                                </div>
                              </td>

                              {/* 11. Curr. Designation */}
                              <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200 whitespace-nowrap font-medium">
                                <span className="truncate max-w-[160px] block" title={app.currentDesignation}>
                                  {app.currentDesignation}
                                </span>
                              </td>

                              {/* 12. Annual Salary */}
                              <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                <span className="font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200/60 dark:border-emerald-800">
                                  {app.annualSalary}
                                </span>
                              </td>

                              {/* 13. Notice Period */}
                              <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                  <Clock size={13} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                  <span>{app.noticePeriod}</span>
                                </div>
                              </td>

                              {/* 14. Support */}
                              <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100/90 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                                  <Headphones size={11} className="text-[#4F46E5] dark:text-indigo-400" />
                                  {app.support}
                                </span>
                              </td>

                              {/* 15. Resume (Direct View button - Exact user screenshot pill design) */}
                              <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(e) => handleOpenCv(app, e)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#EEF2FF] dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 text-[#4F46E5] dark:text-indigo-300 hover:text-[#4338CA] border border-indigo-200 dark:border-indigo-800 hover:border-indigo-300 rounded-full text-xs font-bold transition-all shadow-2xs hover:shadow-xs cursor-pointer active:scale-95"
                                  title={`View ${app.name}'s CV`}
                                >
                                  <FileText size={13} className="text-[#4F46E5] dark:text-indigo-400" />
                                  <span>View CV</span>
                                </button>
                              </td>

                              {/* Status Dropdown Pill */}
                              <td className="py-3.5 px-4 relative whitespace-nowrap">
                                <div className="relative inline-block text-left">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveRowStatusMenuId(isStatusMenuOpen ? null : app.id);
                                    }}
                                    className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border} hover:opacity-90 shadow-2xs`}
                                  >
                                    <span>{statusStyle.label}</span>
                                    <ChevronDown size={12} className="opacity-70" />
                                  </button>

                                  {isStatusMenuOpen && (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className="absolute left-0 top-full mt-1.5 w-44 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1.5 z-40 animate-fade-in"
                                    >
                                      {[
                                        { key: 'under_review', label: 'Under Review' },
                                        { key: 'shortlisted', label: 'Shortlisted' },
                                        { key: 'interview_scheduled', label: 'Interview Scheduled' },
                                        { key: 'selected', label: 'Selected' },
                                        { key: 'rejected', label: 'Rejected' }
                                      ].map(opt => (
                                        <button
                                          key={opt.key}
                                          onClick={(e) => handleUpdateStatus(app.id, opt.key, e)}
                                          className={`w-full text-left px-3.5 py-1.5 text-xs font-semibold transition-colors flex items-center justify-between cursor-pointer ${app.status === opt.key
                                              ? 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white font-bold'
                                              : 'text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-white'
                                            }`}
                                        >
                                          <span>{opt.label}</span>
                                          {app.status === opt.key && <Check size={13} className="text-[#4F46E5] dark:text-indigo-400" />}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </td>

                              {/* Message Button */}
                              <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                <button
                                  onClick={(e) => openMessageModal(app, e)}
                                  className="px-2.5 py-1 bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 border border-indigo-200/60 dark:border-indigo-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors shadow-2xs cursor-pointer"
                                >
                                  <MessageSquare size={12} />
                                  <span>Message</span>
                                </button>
                              </td>

                              {/* Decision / Action Buttons */}
                              <td className="py-3.5 px-4 text-right pr-6 whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {/* Shortlist */}
                                  <button
                                    onClick={(e) => handleUpdateStatus(app.id, 'shortlisted', e)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors border shadow-2xs cursor-pointer ${app.status === 'shortlisted'
                                        ? 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-800 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700 font-bold'
                                        : 'bg-indigo-50/60 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                                      }`}
                                    title="Shortlist Candidate"
                                  >
                                    <CheckCircle2 size={12} />
                                    <span>{app.status === 'shortlisted' ? 'Shortlisted' : 'Shortlist'}</span>
                                  </button>

                                  {/* Select */}
                                  <button
                                    onClick={(e) => handleUpdateStatus(app.id, 'selected', e)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors border shadow-2xs cursor-pointer ${app.status === 'selected'
                                        ? 'bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700 font-bold'
                                        : 'bg-emerald-50/50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                                      }`}
                                  >
                                    <Check size={12} />
                                    <span>{app.status === 'selected' ? 'Selected' : 'Select'}</span>
                                  </button>

                                  {/* Reject */}
                                  <button
                                    onClick={(e) => handleUpdateStatus(app.id, 'rejected', e)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors border shadow-2xs cursor-pointer ${app.status === 'rejected'
                                        ? 'bg-rose-100 dark:bg-rose-900/80 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700 font-bold'
                                        : 'bg-rose-50/50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border-rose-200/80 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/60'
                                      }`}
                                  >
                                    <X size={12} />
                                    <span>{app.status === 'rejected' ? 'Rejected' : 'Reject'}</span>
                                  </button>

                                  {/* View Profile */}
                                  <div className="relative group">
                                    <button
                                      onClick={() => {
                                        setSelectedCandidate(app);
                                        fetch('/api/employer/candidates/view', {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({
                                            candidateAccountId: app.candidateAccount?.id,
                                            applicationId: app.id,
                                          }),
                                        }).catch(() => { });
                                      }}
                                      className="px-2.5 py-1 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                                    >
                                      View Profile
                                    </button>
                                    <div className="absolute bottom-full right-0 mb-2 hidden group-hover:flex flex-col items-center z-50 pointer-events-none">
                                      <span className="relative z-10 p-2 text-[11px] leading-none text-white whitespace-no-wrap bg-slate-900 rounded-lg shadow-lg font-medium">
                                        Click to view full candidate profile
                                      </span>
                                      <div className="w-2 h-2 -mt-1 rotate-45 bg-slate-900"></div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* =========================================================================
            PAGINATION TOOLBAR
            ========================================================================= */}
                <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <span>
                      Showing <span className="font-bold text-slate-900 dark:text-white">{totalMatched === 0 ? 0 : (page - 1) * pageSize + 1}</span> to{' '}
                      <span className="font-bold text-slate-900 dark:text-white">{Math.min(page * pageSize, totalMatched)}</span> of{' '}
                      <span className="font-bold text-slate-900 dark:text-white">{totalMatched}</span> candidates
                    </span>

                    <div className="flex items-center gap-1.5 pl-3 border-l border-slate-200 dark:border-slate-700">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">Rows per page:</span>
                      <select
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(Number(e.target.value));
                          setPage(1);
                        }}
                        className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#4F46E5]"
                      >
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                    </div>
                  </div>

                  {/* Page Buttons */}
                  {totalPages > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPage(1)}
                        disabled={page === 1}
                        className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        title="First Page"
                      >
                        <ChevronsLeft size={14} />
                      </button>
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        title="Previous Page"
                      >
                        <ChevronLeft size={14} />
                      </button>

                      <div className="flex items-center gap-1 px-1">
                        {getPageNumbers().map((pNum, idx) =>
                          pNum === '...' ? (
                            <span key={`ellipsis-${idx}`} className="px-1.5 py-1 text-slate-400 dark:text-slate-500 text-xs font-bold">
                              ...
                            </span>
                          ) : (
                            <button
                              key={`page-${pNum}`}
                              onClick={() => setPage(Number(pNum))}
                              className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center cursor-pointer ${page === pNum
                                  ? 'bg-[#4F46E5] text-white shadow-xs'
                                  : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                            >
                              {pNum}
                            </button>
                          )
                        )}
                      </div>

                      <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        title="Next Page"
                      >
                        <ChevronRight size={14} />
                      </button>
                      <button
                        onClick={() => setPage(totalPages)}
                        disabled={page === totalPages}
                        className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        title="Last Page"
                      >
                        <ChevronsRight size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            /* =========================================================================
               AI-MATCHED CANDIDATE CVs VIEW (Sourced from 90,000+ pool by package quota)
               ========================================================================= */
            <div className="space-y-6">
              {/* Top AI Sourcing Banner */}
              <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-7 text-white shadow-lg relative overflow-hidden">
                <div className="absolute -right-8 -bottom-8 w-60 h-60 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                      <Zap size={13} className="text-amber-400" />
                      AI Candidate Sourcing Engine Active
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                      Top {aiPlanInfo.cvQuota} Matched CVs for &ldquo;{aiPlanInfo.selectedJob?.title || 'Your Posted Job'}&rdquo;
                    </h2>
                    <p className="text-indigo-200 text-xs sm:text-sm leading-relaxed">
                      Our algorithm analyzed our <strong>90,000+ talent pool</strong> against your job&rsquo;s required skills, title, experience, and ATS resume benchmarks. Showing your top {aiPlanInfo.cvQuota} pre-screened profiles included in your active <strong>{aiPlanInfo.planName}</strong> plan.
                    </p>
                    {aiPlanInfo.selectedJob && (
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <span className="text-xs text-indigo-300 font-semibold">Matched Job:</span>
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-white/10 text-white border border-white/10">
                          {aiPlanInfo.selectedJob.title}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-white/10 text-indigo-200 border border-white/10">
                          Exp: {aiPlanInfo.selectedJob.experience || 'Any'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-white/10 text-indigo-200 border border-white/10">
                          Loc: {cleanLocation(aiPlanInfo.selectedJob.location || 'India')}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quota Card on right */}
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/15 text-white min-w-[240px] space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-indigo-200 font-medium">Subscription Quota:</span>
                      <span className="font-extrabold text-amber-300">{aiPlanInfo.planName}</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black text-white">{aiPlanInfo.cvQuota}</span>
                      <span className="text-xs text-indigo-200 font-semibold">CVs Unlocked / Job</span>
                    </div>
                    <p className="text-[11px] text-indigo-300">
                      Need more CV views? Upgrade your company plan in SuperAdmin ERP / Plans.
                    </p>
                    <a
                      href="/employer/plans"
                      className="block text-center w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-indigo-900 font-extrabold text-xs transition-all shadow-xs"
                    >
                      Explore Plans & Upgrades
                    </a>
                  </div>
                </div>
              </div>

              {/* Sourcing Toolbar: Job Post Switcher + Search + Filter Pills */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                  {/* Job Post Switcher Dropdown */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <label className="text-xs font-bold text-slate-700 whitespace-nowrap flex items-center gap-1.5">
                      <Briefcase size={14} className="text-[#4F46E5]" />
                      Switch Posted Job:
                    </label>
                    <div className="relative min-w-[260px]">
                      <select
                        value={aiSelectedJobId}
                        onChange={(e) => {
                          const newJobId = e.target.value;
                          setAiSelectedJobId(newJobId);
                          fetchAiMatchedCandidates(newJobId);
                        }}
                        className="w-full appearance-none bg-slate-50 hover:bg-white border border-slate-300 hover:border-[#4F46E5] text-slate-800 font-bold text-xs py-2.5 pl-3.5 pr-8 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#4F46E5] cursor-pointer transition-colors"
                      >
                        {aiPlanInfo.jobs.length === 0 ? (
                          <option value="none">No jobs posted yet</option>
                        ) : (
                          aiPlanInfo.jobs.map((j: any) => (
                            <option key={j.id} value={j.id}>
                              {j.title} ({j.experience || 'Fresher'}) • {cleanLocation(j.location || 'India')}
                            </option>
                          ))
                        )}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* Search Bar */}
                  <div className="relative flex-1 max-w-md">
                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Filter AI candidates by skill, name, role..."
                      value={aiSearchQuery}
                      onChange={(e) => setAiSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-[#4F46E5] rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 transition-all"
                    />
                  </div>

                  {/* Refresh Button */}
                  <button
                    onClick={() => fetchAiMatchedCandidates()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-all cursor-pointer"
                    title="Refresh AI Match Scoring"
                  >
                    <RotateCcw size={14} className={aiLoading ? 'animate-spin text-[#4F46E5]' : ''} />
                    <span>Re-score</span>
                  </button>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <span className="text-xs font-bold text-slate-500 mr-1">Experience:</span>
                  <button
                    onClick={() => setAiExpFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${aiExpFilter === 'all'
                        ? 'bg-[#EEF2FF] text-[#4F46E5] border border-indigo-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    All Profiles ({aiCandidates.length})
                  </button>
                  <button
                    onClick={() => setAiExpFilter('fresher')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${aiExpFilter === 'fresher'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    Freshers
                  </button>
                  <button
                    onClick={() => setAiExpFilter('experienced')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${aiExpFilter === 'experienced'
                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    Experienced
                  </button>

                  <div className="ml-auto text-xs text-slate-500 font-medium">
                    Showing <strong className="text-slate-800">{aiCandidates.length}</strong> of top <strong className="text-[#4F46E5]">{aiPlanInfo.cvQuota}</strong> package quota
                  </div>
                </div>
              </div>

              {/* AI Candidates Grid */}
              {aiLoading ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-4">
                  <div className="w-12 h-12 rounded-full border-4 border-indigo-200 border-t-[#4F46E5] animate-spin mx-auto" />
                  <p className="text-sm font-bold text-slate-700">
                    Analyzing 90,000+ candidate profiles against job requirements...
                  </p>
                  <p className="text-xs text-slate-400">
                    Matching skills, roles, experience depth, and ATS resume quality.
                  </p>
                </div>
              ) : aiCandidates.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-indigo-50 text-[#4F46E5] flex items-center justify-center mx-auto">
                    <Briefcase size={28} />
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    No matching profiles found for this selection
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {aiPlanInfo.jobs.length === 0
                      ? 'Please post a job opening first. Once published, our AI immediately matches and displays your 40 CV views quota.'
                      : 'Try clearing the search query or adjusting the experience filters to see all algorithmically matched profiles.'}
                  </p>
                  {aiPlanInfo.jobs.length === 0 && (
                    <a
                      href="/employer/post-job"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-extrabold shadow-sm"
                    >
                      Post a Job Opening
                    </a>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {aiCandidates.map((cand: any, idx: number) => {
                    const isShortlisted = shortlistedSuccessIds.has(cand.id);
                    const isShortlisting = shortlistingCandId === cand.id;
                    const matchScore = cand.matchScore || 85;

                    return (
                      <div
                        key={cand.id || idx}
                        className="bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4 relative"
                      >
                        {/* Top Row: Avatar + Name + AI Match Badge */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-full bg-linear-to-br from-[#4F46E5] to-[#7C3AED] text-white font-extrabold text-base flex items-center justify-center shrink-0 shadow-2xs">
                              {cand.name
                                .split(' ')
                                .map((n: string) => n[0])
                                .filter(Boolean)
                                .slice(0, 2)
                                .join('')
                                .toUpperCase() || 'C'}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4
                                  onClick={() => setSelectedCandidate(mapAiCandidateToApplicationItem(cand))}
                                  className="font-extrabold text-slate-900 text-sm hover:text-[#4F46E5] cursor-pointer transition-colors"
                                >
                                  {cand.name}
                                </h4>
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 size={10} /> Verified
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-slate-600 mt-0.5 line-clamp-1">
                                {cand.currentRole}
                              </p>
                              <p className="text-[11px] text-slate-400 font-medium">
                                {cand.currentCompany}
                              </p>
                            </div>
                          </div>

                          {/* Match Score Badge */}
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold shadow-2xs ${matchScore >= 90
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : matchScore >= 75
                                    ? 'bg-indigo-50 text-[#4F46E5] border border-indigo-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                            >
                              <Target size={11} className={matchScore >= 90 ? 'text-emerald-600' : 'text-[#4F46E5]'} />
                              {matchScore}% Match
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500">
                              ATS Score: <strong className="text-slate-800">{cand.profileScore}</strong>
                            </span>
                          </div>
                        </div>

                        {/* Metadata Row: Experience, Location, Education */}
                        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                          <div className="flex items-center gap-1.5">
                            <Briefcase size={13} className="text-slate-400 shrink-0" />
                            <span className="truncate">{cleanExperience(cand.totalExperience)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin size={13} className="text-slate-400 shrink-0" />
                            <span className="truncate">{cleanLocation(cand.location)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <GraduationCap size={13} className="text-slate-400 shrink-0" />
                            <span className="truncate">{cleanEducation(cand.education)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock size={13} className="text-slate-400 shrink-0" />
                            <span className="truncate">{cand.noticePeriod}</span>
                          </div>
                        </div>

                        {/* Matching Skills */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-500">Matching Skills:</span>
                            <span className="text-[10px] text-slate-400 font-medium">Ranked #{idx + 1} of {aiPlanInfo.cvQuota}</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {Array.isArray(cand.matchingSkills) && cand.matchingSkills.length > 0 ? (
                              cand.matchingSkills.map((sk: string, sIdx: number) => (
                                <span
                                  key={sIdx}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-[#4F46E5] border border-indigo-200/70"
                                >
                                  <Check size={10} className="text-[#4F46E5]" /> {sk}
                                </span>
                              ))
                            ) : null}
                            {Array.isArray(cand.skills)
                              ? cand.skills
                                .filter((sk: string) => !cand.matchingSkills?.includes(sk))
                                .slice(0, 3)
                                .map((sk: string, sIdx: number) => (
                                  <span
                                    key={sIdx}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600"
                                  >
                                    {sk}
                                  </span>
                                ))
                              : null}
                          </div>
                        </div>

                        {/* Action Buttons Row */}
                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {/* Profile Button */}
                            <button
                              type="button"
                              onClick={() => setSelectedCandidate(mapAiCandidateToApplicationItem(cand))}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs"
                            >
                              <Eye size={12} /> Profile
                            </button>

                            {/* Resume / CV Button */}
                            {cand.resumeUrl && (
                              <button
                                type="button"
                                onClick={(e) => handleOpenCv(mapAiCandidateToApplicationItem(cand), e)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs"
                              >
                                <FileText size={12} className="text-[#4F46E5]" /> CV
                              </button>
                            )}

                            {/* Portfolio Website Link (Auto-generated from ATS/Resume) */}
                            {cand.portfolioUrl && (
                              <a
                                href={cand.portfolioUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold transition-all shadow-2xs"
                                title="View Candidate Live Portfolio Website"
                              >
                                <Globe size={12} /> Portfolio
                              </a>
                            )}
                          </div>

                          {/* Right Action: 1-Click Shortlist */}
                          <button
                            type="button"
                            onClick={() => handleShortlistAiCandidate(cand)}
                            disabled={isShortlisting || isShortlisted}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer ${isShortlisted
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 font-extrabold cursor-default'
                                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-xs'
                              }`}
                          >
                            {isShortlisted ? (
                              <>
                                <CheckCircle2 size={13} className="text-emerald-600" />
                                Shortlisted!
                              </>
                            ) : isShortlisting ? (
                              <>
                                <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                                Shortlisting...
                              </>
                            ) : (
                              <>
                                <CheckCircle2 size={13} />
                                Shortlist to Pipeline
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          6. MESSAGE CANDIDATE MODAL
          ========================================================================= */}
      {showMessageModal && messageTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-[#111827] w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                  <MessageSquare size={18} className="text-[#4F46E5] dark:text-indigo-400" />
                  Direct Message Candidate
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Sending to <span className="font-bold text-slate-800 dark:text-slate-100">{messageTarget.name}</span> ({messageTarget.email})
                </p>
              </div>
              <button
                onClick={() => setShowMessageModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSendEmail} className="p-5 space-y-4">
              {emailSuccess && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold rounded-xl flex items-center gap-2 border border-emerald-200 dark:border-emerald-800">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400" />
                  Message sent successfully!
                </div>
              )}

              {emailError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold rounded-xl border border-rose-200 dark:border-rose-800">
                  {emailError}
                </div>
              )}

              {messageTarget.phone && (
                <div className="flex items-center justify-between p-3 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                  <div className="text-xs text-emerald-900 dark:text-emerald-300 font-medium">
                    Phone: <span className="font-bold">{messageTarget.phone}</span>
                  </div>
                  <a
                    href={`https://wa.me/${messageTarget.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-colors shadow-2xs"
                  >
                    <MessageCircle size={13} /> Chat on WhatsApp
                  </a>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Subject</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#4F46E5] dark:focus:border-indigo-400 focus:bg-white dark:focus:bg-slate-800 text-slate-800 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Message</label>
                <textarea
                  rows={6}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-[#4F46E5] dark:focus:border-indigo-400 focus:bg-white dark:focus:bg-slate-800 text-slate-800 dark:text-white leading-relaxed resize-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMessageModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingEmail}
                  className="px-5 py-2.5 bg-[#4F46E5] text-white text-xs font-bold rounded-xl hover:bg-[#4338CA] transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <Send size={13} />
                  <span>{sendingEmail ? 'Sending...' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          INTERVIEW SCHEDULING EMAIL MODAL (User Requested)
          Auto-populates: To (Candidate Email), From (Company Email), Subject, and Content
          ========================================================================= */}
      {showInterviewModal && interviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs animate-fade-in"
          onClick={() => setShowInterviewModal(false)}
        >
          <div
            className="bg-white dark:bg-[#111827] w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-[92vh] flex flex-col animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-transparent">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 flex items-center justify-center font-bold shadow-2xs shrink-0">
                  <CalendarCheck2 size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg flex items-center gap-2">
                    Schedule Interview & Send Invitation
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Inviting <span className="font-bold text-slate-800 dark:text-slate-100">{interviewTarget.name}</span> for <span className="font-bold text-indigo-600 dark:text-indigo-400">{interviewTarget.jobTitle}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInterviewModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); handleConfirmInterviewSchedule(); }} className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
              {interviewSuccess && (
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold rounded-2xl flex items-center gap-2 border border-emerald-200 dark:border-emerald-800 shadow-xs">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Interview scheduled and official invitation email sent successfully!</span>
                </div>
              )}

              {interviewError && (
                <div className="p-3.5 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold rounded-2xl border border-rose-200 dark:border-rose-800">
                  {interviewError}
                </div>
              )}

              {/* Candidate and company addresses are fixed from the authenticated application. */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                    <Mail size={13} className="text-[#4F46E5] dark:text-indigo-400" />
                    <span>Candidate email</span>
                  </label>
                  <input
                    type="email"
                    value={interviewForm.toEmail}
                    readOnly
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                    <Building2 size={13} className="text-[#4F46E5] dark:text-indigo-400" />
                    <span>Company email</span>
                  </label>
                  <input
                    type="email"
                    value={interviewForm.fromEmail}
                    readOnly
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200"
                  />
                </div>
                <p className="sm:col-span-2 text-[11px] text-slate-500 dark:text-slate-400">
                  The invitation email is sent automatically when the interview is saved.
                </p>
              </div>

              {/* INTERVIEW PARTICULARS (Date, Time, Mode, Meeting Link) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                    <Calendar size={13} className="text-slate-400" />
                    <span>Interview Date</span>
                  </label>
                  <input
                    type="date"
                    min={(() => {
                      const d = new Date();
                      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    })()}
                    value={interviewForm.date}
                    onChange={(e) => handleInterviewFieldChange('date', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:border-[#4F46E5]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                    <Clock size={13} className="text-slate-400" />
                    <span>Interview Time</span>
                  </label>
                  <input
                    type="time"
                    value={interviewForm.time}
                    onChange={(e) => handleInterviewFieldChange('time', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:border-[#4F46E5]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Interview Mode
                  </label>
                  <select
                    value={interviewForm.mode}
                    onChange={(e) => handleInterviewFieldChange('mode', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:border-[#4F46E5]"
                  >
                    <option value="video">Video call</option>
                    <option value="phone">Phone</option>
                    <option value="in_person">In-person</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                    <Globe size={13} className="text-slate-400" />
                    <span>{interviewForm.mode === 'in_person' ? 'Office address' : 'Meeting link'}</span>
                  </label>
                  <input
                    type="text"
                    value={interviewForm.meetingLink}
                    placeholder={interviewForm.mode === 'in_person' ? 'Enter interview address' : 'https://...'}
                    onChange={(e) => handleInterviewFieldChange('meetingLink', e.target.value)}
                    required={interviewForm.mode !== 'phone'}
                    disabled={interviewForm.mode === 'phone'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:border-[#4F46E5] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Interviewer name</label>
                  <input
                    type="text"
                    value={interviewForm.interviewerName}
                    onChange={(e) => handleInterviewFieldChange('interviewerName', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:border-[#4F46E5]"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Notes</label>
                  <textarea
                    rows={3}
                    value={interviewForm.notes}
                    onChange={(e) => handleInterviewFieldChange('notes', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:border-[#4F46E5]"
                  />
                </div>
              </div>

              {/* MODAL FOOTER BUTTONS */}
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowInterviewModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={schedulingInterview}
                  className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
                >
                  <Send size={13} />
                  <span>{schedulingInterview ? 'Saving interview...' : 'Schedule & Send Invitation'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          7. DEDICATED CV / RESUME VIEWER MODAL
          ========================================================================= */}
      {cvModalCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs animate-fade-in"
          onClick={() => setCvModalCandidate(null)}
        >
          <div
            className="bg-white dark:bg-[#111827] w-full max-w-5xl max-h-[92vh] rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/80">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-[#4F46E5] dark:text-indigo-400 font-black text-sm shadow-2xs shrink-0">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg truncate">
                      {cvModalCandidate.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] dark:bg-indigo-950/70 text-[#4F46E5] dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shrink-0">
                      Score {cvModalCandidate.profileScore}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {cvModalCandidate.currentDesignation && cvModalCandidate.currentDesignation !== 'NA' ? cvModalCandidate.currentDesignation : cvModalCandidate.jobTitle} • {cvModalCandidate.email}
                  </p>
                </div>
              </div>

              {/* Action Buttons Top */}
              <div className="flex items-center gap-2 flex-wrap ml-auto">
                {/* Mode toggle if PDF available */}
                {cvIsPdf && cvBlobUrl && (
                  <div className="flex items-center bg-slate-200/80 dark:bg-slate-800 p-0.5 rounded-xl text-xs font-bold mr-1">
                    <button
                      type="button"
                      onClick={() => setCvViewMode('preview')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${cvViewMode === 'preview'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      Original PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvViewMode('digital')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${cvViewMode === 'digital'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      Digital ATS CV
                    </button>
                  </div>
                )}

                {/* Open in New Tab */}
                {cvModalCandidate.resumeUrl && (
                  <button
                    type="button"
                    onClick={(e) => openResumeSafe(cvModalCandidate.resumeUrl, e)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold transition-all shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer"
                    title="Open in new window"
                  >
                    <ExternalLink size={14} className="text-slate-500 dark:text-slate-400" />
                    <span className="hidden sm:inline">New Tab</span>
                  </button>
                )}

                {/* Download */}
                {cvModalCandidate.resumeUrl && (
                  <button
                    type="button"
                    onClick={(e) => downloadResumeSafe(cvModalCandidate.resumeUrl, `${cvModalCandidate.name.replace(/\s+/g, '_')}_Resume.pdf`, e)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                    title="Download file"
                  >
                    <Download size={14} />
                    <span>Download</span>
                  </button>
                )}

                {/* Print button */}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold transition-all shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer"
                  title="Print CV"
                >
                  <Printer size={14} className="text-slate-500 dark:text-slate-400" />
                  <span className="hidden sm:inline">Print</span>
                </button>

                {/* Close */}
                <button
                  type="button"
                  onClick={() => setCvModalCandidate(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors ml-1 cursor-pointer"
                  title="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/50 dark:bg-slate-950/60">
              {cvViewMode === 'preview' && cvIsPdf && cvBlobUrl ? (
                <div className="w-full h-[76vh] bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xs">
                  <iframe
                    src={cvBlobUrl}
                    className="w-full h-full border-0"
                    title={`${cvModalCandidate.name} CV`}
                  />
                </div>
              ) : (
                /* Digital ATS CV / Word document mode / No PDF */
                <div className="space-y-4 max-w-4xl mx-auto">
                  {cvIsDocx && (
                    <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                          DOCX
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-sky-950 dark:text-sky-200">
                            Candidate Uploaded Microsoft Word Document (.docx)
                          </p>
                          <p className="text-xs text-sky-700 dark:text-sky-300">
                            You can download the original file to view in Microsoft Word, or read the candidate profile details below.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => downloadResumeSafe(cvModalCandidate.resumeUrl, `${cvModalCandidate.name.replace(/\s+/g, '_')}_Resume.docx`, e)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all shrink-0 cursor-pointer"
                      >
                        <Download size={14} /> Download .DOCX
                      </button>
                    </div>
                  )}

                  {/* Clean ATS Resume Paper Card */}
                  <div className="bg-white dark:bg-[#111827] rounded-3xl p-6 sm:p-10 border border-slate-200/80 dark:border-slate-800 shadow-md space-y-8 font-sans">
                    {/* Header */}
                    <div className="border-b border-slate-100 dark:border-slate-800 pb-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                              {cvModalCandidate.name}
                            </h2>
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" title="Verified candidate" />
                          </div>
                          <p className="text-base font-bold text-[#4F46E5] dark:text-indigo-400 mt-1">
                            {cvModalCandidate.currentDesignation && cvModalCandidate.currentDesignation !== 'NA'
                              ? `${cvModalCandidate.currentDesignation} ${cvModalCandidate.currentCompany && cvModalCandidate.currentCompany !== 'NA' ? `at ${cvModalCandidate.currentCompany}` : ''}`
                              : (cvModalCandidate.preferredRoles || cvModalCandidate.jobTitle)}
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] dark:bg-indigo-950/70 text-[#4F46E5] dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            <Award size={13} /> ATS Score: {cvModalCandidate.profileScore}
                          </span>
                        </div>
                      </div>

                      {/* Contact items */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-2">
                          <Mail size={14} className="text-[#4F46E5] dark:text-indigo-400 shrink-0" />
                          <span className="truncate">{cvModalCandidate.email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone size={14} className="text-[#4F46E5] dark:text-indigo-400 shrink-0" />
                          <span>{cvModalCandidate.phone || 'Not provided'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin size={14} className="text-[#4F46E5] dark:text-indigo-400 shrink-0" />
                          <span className="truncate">{cvModalCandidate.currentLocation || 'Location flexible'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock size={14} className="text-[#4F46E5] dark:text-indigo-400 shrink-0" />
                          <span>{cvModalCandidate.totalExperience} exp</span>
                        </div>
                      </div>
                    </div>

                    {/* Summary */}
                    {cvModalCandidate.summary && cvModalCandidate.summary !== 'NA' && (
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-400 mb-2">
                          Professional Summary
                        </h4>
                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {cvModalCandidate.summary}
                        </p>
                      </div>
                    )}

                    {/* Experience & Employment Overview */}
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-400 mb-3">
                        Experience & Employment Overview
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase">Current Designation</span>
                          <p className="text-sm font-bold text-slate-800 dark:text-white mt-0.5">
                            {cvModalCandidate.currentDesignation && cvModalCandidate.currentDesignation !== 'NA' ? cvModalCandidate.currentDesignation : 'Not specified'}
                          </p>
                        </div>
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase">Current Organization</span>
                          <p className="text-sm font-bold text-slate-800 dark:text-white mt-0.5">
                            {cvModalCandidate.currentCompany && cvModalCandidate.currentCompany !== 'NA' ? cvModalCandidate.currentCompany : 'Independent / Fresher'}
                          </p>
                        </div>
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase">Annual Salary / CTC</span>
                          <p className="text-sm font-bold text-slate-800 dark:text-white mt-0.5">
                            {cvModalCandidate.annualSalary}
                          </p>
                        </div>
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase">Notice Period</span>
                          <p className="text-sm font-bold text-[#4F46E5] dark:text-indigo-400 mt-0.5">
                            {cvModalCandidate.noticePeriod}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Skills */}
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-400 mb-3">
                        Skills & Competencies
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {cvModalCandidate.skills && cvModalCandidate.skills.length > 0 ? (
                          cvModalCandidate.skills.map((s, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1 rounded-xl bg-[#EEF2FF] dark:bg-indigo-950/70 text-[#4F46E5] dark:text-indigo-300 text-xs font-semibold border border-indigo-200/60 dark:border-indigo-800"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-400">Profile skills available</span>
                        )}
                      </div>
                    </div>

                    {/* Education */}
                    {cvModalCandidate.education && (
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-400 mb-2">
                          Education & Qualifications
                        </h4>
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                          <p className="text-sm font-bold text-slate-800 dark:text-white">{cvModalCandidate.education}</p>
                        </div>
                      </div>
                    )}

                    {/* GoJobSync Support Verification */}
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400 dark:text-slate-400">
                      <span>Assigned Placement Support: <strong className="text-slate-600 dark:text-slate-200">{cvModalCandidate.support}</strong></span>
                      <span>Verified GoJobSync Applicant</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Status Update & Email Notification Toast */}
      {statusFeedback && (
        <div className={`fixed bottom-6 right-6 z-50 animate-fade-in flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border text-xs sm:text-sm font-bold backdrop-blur-md transition-all max-w-md ${statusFeedback.type === 'shortlisted'
            ? 'bg-slate-900 text-white border-indigo-500 shadow-indigo-500/25 ring-2 ring-indigo-500/20'
            : statusFeedback.type === 'selected'
              ? 'bg-emerald-950 text-white border-emerald-500 shadow-emerald-500/25 ring-2 ring-emerald-500/20'
              : statusFeedback.type === 'rejected'
                ? 'bg-slate-900 text-slate-100 border-slate-700 shadow-slate-900/30'
                : 'bg-white text-slate-900 border-slate-200 shadow-xl'
          }`}>
          <span className="flex-1 leading-snug">{statusFeedback.message}</span>
          <button
            onClick={() => setStatusFeedback(null)}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors ml-2"
            title="Dismiss"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
