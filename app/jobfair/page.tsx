'use client';

import { useState, useEffect } from 'react';
import {
  Building2,
  Calendar,
  MapPin,
  Users,
  Search,
  Download,
  Plus,
  ArrowRight,
  LogOut,
  FileSpreadsheet,
  CheckCircle,
  ExternalLink,
  ChevronLeft,
  Mail,
  Phone,
  Lock,
  User,
  GraduationCap,
  Briefcase,
  Layers,
  X,
  CreditCard,
  AlertTriangle,
  RotateCcw,
  Shield,
  Eye,
  EyeOff,
  FileText,
} from 'lucide-react';
import { openResumeSafe, downloadResumeSafe, getResumeBlobUrl } from '@/lib/resume';
import Link from 'next/link';

export default function JobFairCoordinatorPortalPage() {
  const [coordinator, setCoordinator] = useState<any>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Auth form state
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    collegeName: '',
    designation: 'Placement Officer',
  });

  // Dashboard state
  const [events, setEvents] = useState<any[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [totalRegistrationsCount, setTotalRegistrationsCount] = useState<number | null>(null);
  const [totalCompaniesCount, setTotalCompaniesCount] = useState<number | null>(null);
  const [totalOpeningsCount, setTotalOpeningsCount] = useState<number | null>(null);
  const [totalCollectionsAmount, setTotalCollectionsAmount] = useState<number | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [activeDrilldownTab, setActiveDrilldownTab] = useState<'students' | 'companies'>('students');
  const [searchQuery, setSearchQuery] = useState('');

  // Resume preview modal state
  const [previewResume, setPreviewResume] = useState<{
    url: string;
    name: string;
    tagNumber?: string;
    blobUrl?: string | null;
  } | null>(null);

  const handleViewStudentResume = (student: any, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!student.resumeUrl) return;
    const blobUrl = getResumeBlobUrl(student.resumeUrl);
    setPreviewResume({
      url: student.resumeUrl,
      name: student.name || 'Candidate',
      tagNumber: student.tagNumber || '',
      blobUrl,
    });
  };

  // Add event modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    collegeName: '',
    location: 'Chennai, Tamil Nadu',
    eventDate: '2026-12-12',
    eventTime: '09:00 AM - 05:00 PM',
    eligibleBranches: 'Computer Science, IT, ECE, EEE, Mechanical, MBA',
    participatingCompanies: '500+ Top Tech & Non-Tech Companies',
    expectedStudents: 500,
    feeAmount: 99,
    tagCode: '',
    notes: '',
  });

  // Conclude event modal state
  const [concludeModalEvent, setConcludeModalEvent] = useState<any>(null);
  const [concluding, setConcluding] = useState(false);

  // Check stored coordinator session or CRM SuperAdmin session on mount
  useEffect(() => {
    const stored = localStorage.getItem('jobfair_coordinator');
    if (stored) {
      try {
        setCoordinator(JSON.parse(stored));
        return;
      } catch {}
    }

    // Auto-authenticate if SuperAdmin is logged into CRM
    const crmUserStr = localStorage.getItem('crm_user');
    if (crmUserStr) {
      try {
        const crmUser = JSON.parse(crmUserStr);
        if (
          crmUser &&
          (crmUser.role === 'super_admin' ||
            crmUser.role === 'admin' ||
            crmUser.email?.toLowerCase() === 'thejobsyncit@gmail.com')
        ) {
          const autoSuperAdmin = {
            id: crmUser.id || 'superadmin',
            name: crmUser.name || 'Super Administrator',
            email: crmUser.email || 'thejobsyncit@gmail.com',
            designation: 'Super Administrator',
            department: 'Master Admin',
            collegeName: 'GoJobSync Headquarters',
            isSuperAdmin: true,
          };
          localStorage.setItem('jobfair_coordinator', JSON.stringify(autoSuperAdmin));
          setCoordinator(autoSuperAdmin);
        }
      } catch {}
    }
  }, []);

  const [locations, setLocations] = useState<any[]>([]);

  // Fetch events and popup-config locations on mount
  useEffect(() => {
    fetchEvents();
    fetch('/api/popup-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.locations && Array.isArray(data.locations)) {
          setLocations(data.locations);
        }
      })
      .catch(() => {});
  }, []);

  const fetchEvents = async () => {
    setLoadingEvents(true);
    try {
      const res = await fetch('/api/jobfair/events');
      const data = await res.json();
      if (data.events) {
        setEvents(data.events);
      }
      if (typeof data.totalRegistrations === 'number') {
        setTotalRegistrationsCount(data.totalRegistrations);
      }
      if (typeof data.totalCompanies === 'number') {
        setTotalCompaniesCount(data.totalCompanies);
      }
      if (typeof data.totalCollections === 'number') {
        setTotalCollectionsAmount(data.totalCollections);
      }
      if (typeof data.totalOpeningsCommitted === 'number') {
        setTotalOpeningsCount(data.totalOpeningsCommitted);
      }
    } catch (err) {
      console.error('Error fetching events:', err);
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    try {
      const res = await fetch('/api/jobfair/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });

      const data = await res.json();
      if (data.success && data.user) {
        localStorage.setItem('jobfair_coordinator', JSON.stringify(data.user));
        setCoordinator(data.user);
      } else {
        setAuthError(data.error || 'Login failed. Please check credentials.');
      }
    } catch {
      setAuthError('Connection error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    try {
      const res = await fetch('/api/jobfair/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerForm),
      });

      const data = await res.json();
      if (data.success && data.user) {
        localStorage.setItem('jobfair_coordinator', JSON.stringify(data.user));
        setCoordinator(data.user);
      } else {
        setAuthError(data.error || 'Registration failed. Please check your details.');
      }
    } catch {
      setAuthError('Connection error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('jobfair_coordinator');
    setCoordinator(null);
    setSelectedEvent(null);
  };

  // View college students & companies drilldown
  const handleSelectEvent = async (event: any) => {
    setSelectedEvent(event);
    setLoadingStudents(true);
    setLoadingCompanies(true);
    try {
      const [studentsRes, companiesRes] = await Promise.all([
        fetch(`/api/jobfair/events/${event.id}/students`),
        fetch(`/api/jobfair/events/${event.id}/companies`),
      ]);
      const studentsData = await studentsRes.json();
      const companiesData = await companiesRes.json();
      if (studentsData.students) {
        setStudents(studentsData.students);
      }
      if (companiesData.companies) {
        setCompanies(companiesData.companies);
      }
    } catch (err) {
      console.error('Error loading event data:', err);
    } finally {
      setLoadingStudents(false);
      setLoadingCompanies(false);
    }
  };

  // Add new Job Fair
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);

    try {
      const res = await fetch('/api/jobfair/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...eventForm,
          coordinatorId: coordinator?.id,
          coordinatorName: coordinator?.name,
          coordinatorPhone: coordinator?.phone,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setShowAddModal(false);
        fetchEvents();
        setEventForm({
          title: '',
          collegeName: '',
          location: 'Chennai, Tamil Nadu',
          eventDate: '2026-12-12',
          eventTime: '09:00 AM - 05:00 PM',
          eligibleBranches: 'Computer Science, IT, ECE, EEE, Mechanical, MBA',
          participatingCompanies: '500+ Top Tech & Non-Tech Companies',
          expectedStudents: 500,
          feeAmount: 99,
          tagCode: '',
          notes: '',
        });
      } else {
        alert(data.error || 'Failed to create job fair event');
      }
    } catch (err) {
      alert('Error creating event.');
    } finally {
      setSavingEvent(false);
    }
  };

  // Conclude / Expire Tags handlers
  const handleOpenConcludeModal = (event: any) => {
    setConcludeModalEvent(event);
  };

  const handleConcludeEvent = async (event: any) => {
    if (!event?.id) return;
    setConcluding(true);
    try {
      const res = await fetch(`/api/jobfair/events/${event.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      });
      const data = await res.json();
      if (data.success) {
        setEvents((prev) =>
          prev.map((e) => (e.id === event.id ? { ...e, status: 'completed' } : e))
        );
        if (selectedEvent?.id === event.id) {
          setSelectedEvent((prev: any) => ({ ...prev, status: 'completed' }));
        }
        setConcludeModalEvent(null);
        alert(
          `🏁 Event "${event.collegeName || event.title}" has been successfully marked as COMPLETED!\n\nAll active tags and student passes are now EXPIRED for gate entry.`
        );
      } else {
        alert(data.error || 'Failed to update event status');
      }
    } catch (err: any) {
      alert('Error updating event status: ' + (err.message || 'Unknown error'));
    } finally {
      setConcluding(false);
    }
  };

  const handleReopenEvent = async (event: any) => {
    if (
      !window.confirm(
        `Re-open event "${event.collegeName || event.title}"?\n\nThis will re-activate tags and gate access.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/jobfair/events/${event.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'active' }),
      });
      const data = await res.json();
      if (data.success) {
        setEvents((prev) =>
          prev.map((e) => (e.id === event.id ? { ...e, status: 'active' } : e))
        );
        if (selectedEvent?.id === event.id) {
          setSelectedEvent((prev: any) => ({ ...prev, status: 'active' }));
        }
        alert('Event re-opened! Tags are now active.');
      } else {
        alert(data.error || 'Failed to re-open event');
      }
    } catch (err: any) {
      alert('Error re-opening event: ' + (err.message || 'Unknown error'));
    }
  };

  // Export to Excel / CSV
  const handleExportCSV = () => {
    if (!students || students.length === 0) {
      alert('No students to export.');
      return;
    }

    const headers = [
      'Tag Number',
      'Student Name',
      'Email',
      'Phone',
      'College',
      'Degree',
      'Department',
      'CGPA',
      'Passing Year',
      'Amount Paid (INR)',
      'Invoice Number',
      'Payment Status',
      'Registration Date',
      'Resume URL',
    ];

    const rows = filteredStudents.map((s) => [
      `"${s.tagNumber || ''}"`,
      `"${s.name || ''}"`,
      `"${s.email || ''}"`,
      `"${s.phone || ''}"`,
      `"${s.collegeName || ''}"`,
      `"${s.degree || ''}"`,
      `"${s.department || ''}"`,
      `"${s.cgpa || ''}"`,
      `"${s.passingYear || ''}"`,
      `"${s.paymentStatus === 'free' || Number(s.amount) === 0 || s.invoiceNumber?.includes('FREE') ? 0 : (s.amount ?? 116.82)}"`,
      `"${s.invoiceNumber || ''}"`,
      `"${s.paymentStatus || (Number(s.amount) === 0 ? 'free' : 'paid')}"`,
      `"${new Date(s.registeredAt).toLocaleString()}"`,
      `"${s.resumeUrl || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `${selectedEvent?.collegeName || 'jobfair'}_students_${Date.now()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredStudents = students.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.tagNumber?.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q) ||
      s.department?.toLowerCase().includes(q) ||
      s.collegeName?.toLowerCase().includes(q)
    );
  });

  const filteredCompanies = companies.filter((c) => {
    const q = searchQuery.toLowerCase();
    const repMatch = Array.isArray(c.representatives)
      ? c.representatives.some(
          (r: any) =>
            r.name?.toLowerCase().includes(q) || r.designation?.toLowerCase().includes(q)
        )
      : false;
    return (
      c.companyName?.toLowerCase().includes(q) ||
      c.tagNumber?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.domain?.toLowerCase().includes(q) ||
      c.location?.toLowerCase().includes(q) ||
      repMatch
    );
  });

  const handleExportCompaniesCSV = () => {
    if (!companies || companies.length === 0) {
      alert('No companies to export.');
      return;
    }

    const headers = [
      'Tag Number',
      'Company Name',
      'Email',
      'Phone',
      'Location',
      'Full Address',
      'Representatives Count',
      'Representatives Details',
      'Domains Hiring',
      'Total Openings',
      'Job Roles & Packages',
      'Plan Tier',
      'Amount Paid (INR)',
      'Invoice Number',
      'Payment Status',
      'Registration Date',
    ];

    const rows = filteredCompanies.map((c) => {
      const repDetails = Array.isArray(c.representatives)
        ? c.representatives.map((r: any) => `${r.name} (${r.designation} - ${r.gender})`).join('; ')
        : '';
      const rolesDetails = Array.isArray(c.jobRoles)
        ? c.jobRoles.map((jr: any) => `${jr.role} (${jr.count} openings - ${jr.salaryPackage})`).join('; ')
        : '';

      return [
        `"${c.tagNumber || ''}"`,
        `"${c.companyName || ''}"`,
        `"${c.email || ''}"`,
        `"${c.phone || ''}"`,
        `"${c.location || ''}"`,
        `"${c.address || ''}"`,
        `"${c.repCount || 2}"`,
        `"${repDetails}"`,
        `"${c.domain || ''}"`,
        `"${c.totalOpenings || 0}"`,
        `"${rolesDetails}"`,
        `"${c.tier || '2_rep'}"`,
        `"${c.totalAmount || 589}"`,
        `"${c.invoiceNumber || ''}"`,
        `"${c.paymentStatus || 'paid'}"`,
        `"${new Date(c.registeredAt).toLocaleString()}"`,
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `${selectedEvent?.collegeName || 'jobfair'}_companies_${Date.now()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const calculatedSum = events.reduce((sum, e) => sum + (e._count?.registrations || 0), 0);
  const totalRegisteredAll =
    totalRegistrationsCount !== null && totalRegistrationsCount > 0
      ? Math.max(totalRegistrationsCount, calculatedSum)
      : calculatedSum;
  const totalCollections =
    totalCollectionsAmount !== null && totalCollectionsAmount > 0
      ? totalCollectionsAmount
      : totalRegisteredAll * 99;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-[#0077B6] to-[#0096C7] text-white rounded-xl shadow-md shadow-sky-600/20">
              <Building2 size={22} />
            </div>
            <div>
              <span className="font-extrabold text-slate-900 text-lg tracking-tight block leading-tight">
                GoJobSync <span className="text-[#0077B6]">JobFair</span>
              </span>
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                College & Placement Coordinator Portal
              </span>
            </div>
          </div>

          {coordinator && (
            <div className="flex items-center gap-3">
              <Link
                href="/mega-job-fair"
                className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-3 py-1.5 rounded-xl transition"
              >
                <Shield size={14} className="text-amber-600" />
                <span>CRM Control Center</span>
              </Link>
              <div className="text-right hidden sm:block">
                <span className="text-sm font-bold text-slate-900 block leading-tight">
                  {coordinator.name}
                </span>
                <span className="text-xs text-slate-500 block">
                  {coordinator.department || coordinator.designation || 'Placement Officer'}
                </span>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-rose-600 px-3 py-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      {!coordinator ? (
        /* ================= PUBLIC OVERVIEW & COORDINATOR AUTH VIEW ================= */
        <main className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Public Overview Header Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-[#03045E] via-[#0077B6] to-[#023E8A] text-white p-6 sm:p-10 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 bg-amber-400 text-slate-950 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow">
                  <Briefcase size={14} />
                  GoJobSync Mega Job Fair Network
                </div>
                <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                  500+ Top Companies Hiring Across Multiple Cities
                </h1>
                <p className="text-sm text-sky-100 leading-relaxed">
                  Connecting students and jobseekers directly with Fortune 500 & top startups. Select your nearest job fair city to get your official entry pass & unlock full career tools.
                </p>
              </div>

              <div className="shrink-0 flex flex-col sm:flex-row gap-3">
                <a
                  href="/careers/mega-job-fair/register"
                  className="px-6 py-3.5 bg-white hover:bg-slate-50 text-[#0077B6] font-black text-sm rounded-2xl shadow-xl transition-all cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span>Student & Candidate Pass (₹99)</span>
                  <ArrowRight size={16} />
                </a>
              </div>
            </div>
          </div>

          {/* Active Job Fair Locations Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                  <MapPin size={22} className="text-[#0077B6]" />
                  Active Job Fair Locations & Schedule
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Confirmed dates and upcoming editions for colleges & jobseekers
                </p>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-slate-200/70 px-3 py-1 rounded-full">
                {(locations.length > 0 ? locations : events).length} Active Editions
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {(locations.length > 0 ? locations : events).map((item: any, idx: number) => {
                const isComingSoon = item.isComingSoon || item.status === 'coming_soon';
                const city = item.city || item.location?.split(',')[0] || 'Tamil Nadu';
                const venueName = item.venue || item.collegeName || item.title;
                const eventDate = item.eventDate;

                return (
                  <div
                    key={item.id || idx}
                    className="p-6 rounded-3xl bg-white border-2 border-slate-200 hover:border-[#0077B6] shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-lg text-slate-900">{city}</span>
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                            isComingSoon
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          }`}
                        >
                          {isComingSoon ? '⏳ Coming Soon' : '✅ Confirmed'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 font-medium flex items-center gap-1.5">
                        <Building2 size={14} className="text-[#0077B6] shrink-0" />
                        <span className="truncate">{venueName}</span>
                      </p>

                      <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold pt-1">
                        <Calendar size={13} className="text-[#0077B6]" />
                        <span>Date: <strong className={isComingSoon ? 'text-amber-600' : 'text-slate-900'}>{eventDate}</strong></span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Tag: <strong className="font-mono text-slate-800">{item.tagCode || 'MJF'}</strong>
                      </span>
                      <a
                        href="/careers/mega-job-fair/register"
                        className="px-3.5 py-1.5 bg-gradient-to-r from-[#0077B6] to-[#0096C7] hover:opacity-90 text-white font-bold text-xs rounded-xl shadow cursor-pointer inline-flex items-center gap-1"
                      >
                        <span>{isComingSoon ? 'Pre-Register' : 'Register Now'}</span>
                        <ArrowRight size={12} />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Coordinator Portal Section */}
          <div className="max-w-md mx-auto pt-6">
            <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-200/80 space-y-6">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 bg-sky-100 text-[#0077B6] rounded-2xl mx-auto flex items-center justify-center shadow-md">
                  <GraduationCap size={30} />
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  Coordinator Access
                </h2>
                <p className="text-xs text-slate-500">
                  Placement officers log in below to schedule job fairs and track registered college students
                </p>
              </div>

            {/* Switch Tabs */}
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Register New
              </button>
            </div>

            {authError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-medium">
                {authError}
              </div>
            )}

            {/* Login Form */}
            {authMode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                      placeholder="coordinator@college.edu"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-[#0077B6] to-[#0096C7] text-white font-extrabold text-sm rounded-xl shadow-lg shadow-sky-600/20 hover:opacity-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {authLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <span>Enter Coordinator Portal</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* Register Form */
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={registerForm.name}
                      onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                      placeholder="Dr. Rajesh Kumar"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    College / University Name
                  </label>
                  <div className="relative">
                    <Building2 size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={registerForm.collegeName}
                      onChange={(e) =>
                        setRegisterForm({ ...registerForm, collegeName: e.target.value })
                      }
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                      placeholder="e.g. Coimbatore Institute of Technology"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={registerForm.phone}
                      onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                      placeholder="9876543210"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Role / Title
                    </label>
                    <input
                      type="text"
                      value={registerForm.designation}
                      onChange={(e) =>
                        setRegisterForm({ ...registerForm, designation: e.target.value })
                      }
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                      placeholder="Placement Officer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                    placeholder="placement@college.edu"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
                    <input
                      type={showRegisterPassword ? 'text' : 'password'}
                      required
                      value={registerForm.password}
                      onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                      className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                      placeholder="Min 6 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                      className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      title={showRegisterPassword ? 'Hide password' : 'Show password'}
                    >
                      {showRegisterPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-emerald-600/20 hover:opacity-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {authLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <span>Create Coordinator Account</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
      ) : (
        /* ================= LOGGED IN DASHBOARD VIEW ================= */
        <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Top Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Students Registered
                </span>
                <span className="text-3xl font-black text-slate-900 mt-1 block">
                  {totalRegisteredAll}
                </span>
                <span className="text-[11px] text-emerald-600 font-semibold mt-0.5 block">
                  Across all college drives
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-sky-100 text-[#0077B6] flex items-center justify-center">
                <Users size={24} />
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Companies Registered
                </span>
                <span className="text-3xl font-black text-amber-600 mt-1 block">
                  {totalCompaniesCount || 0}
                </span>
                <span className="text-[11px] text-slate-500 font-semibold mt-0.5 block">
                  {totalOpeningsCount || 0}+ Openings Committed
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <Briefcase size={24} />
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Total Fees Collected
                </span>
                <span className="text-3xl font-black text-emerald-600 mt-1 block">
                  ₹{totalCollections.toLocaleString()}
                </span>
                <span className="text-[11px] text-slate-500 font-semibold mt-0.5 block">
                  Students + Company Booth Fees
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CreditCard size={24} />
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Scheduled Drives
                </span>
                <span className="text-3xl font-black text-slate-900 mt-1 block">
                  {events.length}
                </span>
                <span className="text-[11px] text-slate-500 font-semibold mt-0.5 block">
                  College Campuses & Venues
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <Building2 size={24} />
              </div>
            </div>
          </div>

          {/* Drilldown Mode OR Drives List Mode */}
          {selectedEvent ? (
            /* ================= COLLEGE STUDENTS DRILLDOWN VIEW ================= */
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 space-y-6">
              {/* Header and Back Button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <button
                    onClick={() => setSelectedEvent(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0077B6] hover:underline mb-2 cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                    Back to All Job Fairs
                  </button>
                  <h2 className="text-2xl font-black text-slate-900">
                    {selectedEvent.collegeName} — Registered Candidates & Companies
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Event: <strong>{selectedEvent.title}</strong> • Date: {selectedEvent.eventDate}{' '}
                    • Venue: {selectedEvent.location} • Status:{' '}
                    <span
                      className={`inline-block font-extrabold uppercase px-2 py-0.5 rounded-full text-[10px] ${
                        selectedEvent.status === 'completed'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : selectedEvent.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-sky-100 text-[#0077B6] border border-sky-300'
                      }`}
                    >
                      {selectedEvent.status === 'completed'
                        ? '🏁 Concluded (Tags Expired)'
                        : selectedEvent.status === 'active'
                        ? 'Live / Active'
                        : 'Upcoming'}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {selectedEvent.status !== 'completed' ? (
                    <button
                      type="button"
                      onClick={() => handleOpenConcludeModal(selectedEvent)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-rose-900 text-white font-black text-xs shadow-md shadow-slate-900/20 transition-all cursor-pointer"
                    >
                      <CheckCircle size={15} className="text-emerald-400" />
                      <span>🏁 Mark Event Completed</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-100 text-rose-800 border border-rose-300 font-extrabold text-xs">
                        🏁 Event Concluded • All Tags Expired
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReopenEvent(selectedEvent)}
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
                      >
                        ↩️ Re-open Event
                      </button>
                    </div>
                  )}

                  <button
                    onClick={activeDrilldownTab === 'students' ? handleExportCSV : handleExportCompaniesCSV}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    <Download size={15} />
                    <span>
                      Export {activeDrilldownTab === 'students' ? 'Students' : 'Companies'} to CSV
                    </span>
                  </button>
                </div>
              </div>

              {/* Status Alert Banner if Concluded */}
              {selectedEvent.status === 'completed' && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-50 via-slate-50 to-rose-50 border-2 border-rose-200 text-rose-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-rose-600 text-white rounded-xl shrink-0">
                      <AlertTriangle size={20} />
                    </div>
                    <div>
                      <span className="text-sm font-black text-rose-900 block">
                        This Drive Has Concluded — All Gate Tags & Passes Expired
                      </span>
                      <span className="text-xs text-rose-700 block">
                        Student entry tags ({students.length}) and company stall passes ({companies.length}) are now void at the gate. Candidate AI tools and company 6-month free job postings remain active.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleReopenEvent(selectedEvent)}
                    className="px-3.5 py-1.5 rounded-xl bg-white border border-rose-300 text-rose-900 font-bold text-xs hover:bg-rose-100 transition shrink-0 cursor-pointer"
                  >
                    ↩️ Re-activate Event
                  </button>
                </div>
              )}

              {/* Tab Selector: Students vs Companies (Apple Segmented Tray) */}
              <div className="flex items-center gap-3 border-b border-slate-200/80 pb-3">
                <div className="apple-segmented-tray">
                  <button
                    type="button"
                    onClick={() => setActiveDrilldownTab('students')}
                    className={`apple-segmented-item ${activeDrilldownTab === 'students' ? 'active' : ''}`}
                  >
                    <GraduationCap size={15} />
                    <span>Registered Students</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold transition-colors ${
                      activeDrilldownTab === 'students' ? 'bg-[#0077B6]/10 text-[#0077B6]' : 'bg-slate-200/60 text-slate-500'
                    }`}>
                      {students.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveDrilldownTab('companies')}
                    className={`apple-segmented-item ${activeDrilldownTab === 'companies' ? 'active' : ''}`}
                  >
                    <Building2 size={15} />
                    <span>Registered Companies</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold transition-colors ${
                      activeDrilldownTab === 'companies' ? 'bg-amber-600/10 text-amber-600' : 'bg-slate-200/60 text-slate-500'
                    }`}>
                      {companies.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="relative w-full max-w-md">
                  <Search size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      activeDrilldownTab === 'students'
                        ? 'Search by student name, tag number, or branch...'
                        : 'Search by company name, tag, domain, or representative...'
                    }
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  />
                </div>

                <span className="text-xs text-slate-500 font-semibold">
                  {activeDrilldownTab === 'students' ? (
                    <>
                      Showing <strong>{filteredStudents.length}</strong> of{' '}
                      <strong>{students.length}</strong> registered students
                    </>
                  ) : (
                    <>
                      Showing <strong>{filteredCompanies.length}</strong> of{' '}
                      <strong>{companies.length}</strong> registered companies
                    </>
                  )}
                </span>
              </div>

              {/* ================= TAB 1: STUDENTS TABLE ================= */}
              {activeDrilldownTab === 'students' && (
                <>
                  {loadingStudents ? (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                            <th className="py-3.5 px-4">Tag Number</th>
                            <th className="py-3.5 px-4">Student Name</th>
                            <th className="py-3.5 px-4">Contact</th>
                            <th className="py-3.5 px-4">Degree & Branch</th>
                            <th className="py-3.5 px-4">CGPA / Year</th>
                            <th className="py-3.5 px-4">Fee Status</th>
                            <th className="py-3.5 px-4 text-right">Resume</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <tr key={i} className="animate-pulse">
                              <td className="py-3.5 px-4">
                                <div className="h-6 w-24 rounded-lg apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-4 w-32 rounded apple-shimmer mb-1.5" />
                                <div className="h-3 w-20 rounded apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-3.5 w-36 rounded apple-shimmer mb-1.5" />
                                <div className="h-3 w-24 rounded apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-4 w-28 rounded apple-shimmer mb-1.5" />
                                <div className="h-3 w-36 rounded apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-4 w-12 rounded apple-shimmer mb-1.5" />
                                <div className="h-3 w-16 rounded apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-6 w-20 rounded-full apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="h-7 w-16 rounded-lg apple-shimmer ml-auto" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : filteredStudents.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 text-sm">
                      No students found matching your search. Students registered for this college will
                      appear here automatically.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                            <th className="py-3.5 px-4">Tag Number</th>
                            <th className="py-3.5 px-4">Student Name</th>
                            <th className="py-3.5 px-4">Contact</th>
                            <th className="py-3.5 px-4">Degree & Branch</th>
                            <th className="py-3.5 px-4">CGPA / Year</th>
                            <th className="py-3.5 px-4">Fee Status</th>
                            <th className="py-3.5 px-4 text-right">Resume</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredStudents.map((st) => (
                            <tr key={st.id} className="hover:bg-sky-50/40 transition-colors">
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`font-mono font-bold px-2.5 py-1 rounded-lg border block w-fit ${
                                      selectedEvent.status === 'completed'
                                        ? 'text-rose-700 bg-rose-50 border-rose-200 line-through'
                                        : 'text-[#0077B6] bg-sky-50 border-sky-200'
                                    }`}
                                  >
                                    {st.tagNumber}
                                  </span>
                                  {selectedEvent.status === 'completed' && (
                                    <span className="text-[9px] font-black uppercase text-rose-700 bg-rose-100 border border-rose-300 px-1.5 py-0.5 rounded">
                                      EXPIRED
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="font-bold text-slate-900 block">{st.name}</span>
                                <span className="text-[11px] text-slate-400">
                                  Registered: {new Date(st.registeredAt).toLocaleDateString()}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="text-slate-700 block">{st.email}</span>
                                <span className="text-slate-500 text-[11px]">{st.phone}</span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="font-semibold text-slate-900 block">{st.degree}</span>
                                <span className="text-slate-500 text-[11px]">{st.department}</span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="font-bold text-slate-900 block">
                                  {st.cgpa || 'N/A'}
                                </span>
                                <span className="text-slate-500 text-[11px]">
                                  Passout: {st.passingYear}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                {st.paymentStatus === 'free' || Number(st.amount) === 0 || st.invoiceNumber?.includes('FREE') ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full">
                                    <CheckCircle size={12} className="fill-sky-600 text-white" />
                                    Free Pass (₹0)
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                    <CheckCircle size={12} className="fill-emerald-600 text-white" />
                                    Paid ₹{Number(st.amount || 116.82).toFixed(2)}
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                {st.resumeUrl ? (
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={(e) => handleViewStudentResume(st, e)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0077B6]/10 text-[#0077B6] hover:bg-[#0077B6] hover:text-white text-xs font-bold transition cursor-pointer"
                                      title="View Resume in Modal Preview"
                                    >
                                      <Eye size={12} /> View
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => openResumeSafe(st.resumeUrl, e)}
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                                      title="Open in New Tab"
                                    >
                                      <ExternalLink size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => downloadResumeSafe(st.resumeUrl, `${st.name || 'Candidate'}_Resume.pdf`, e)}
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition cursor-pointer"
                                      title="Download PDF"
                                    >
                                      <Download size={13} />
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 text-[11px] italic">Not attached</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}

              {/* ================= TAB 2: COMPANIES TABLE ================= */}
              {activeDrilldownTab === 'companies' && (
                <>
                  {loadingCompanies ? (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                            <th className="py-3.5 px-4">Tag ID</th>
                            <th className="py-3.5 px-4">Company Name & Location</th>
                            <th className="py-3.5 px-4">Official Contact</th>
                            <th className="py-3.5 px-4">Representatives</th>
                            <th className="py-3.5 px-4">Hiring Domain & Roles</th>
                            <th className="py-3.5 px-4">Plan & Fee</th>
                            <th className="py-3.5 px-4 text-right">Registered</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {[1, 2, 3, 4].map((i) => (
                            <tr key={i} className="animate-pulse">
                              <td className="py-3.5 px-4">
                                <div className="h-6 w-24 rounded-lg apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-4 w-36 rounded apple-shimmer mb-1.5" />
                                <div className="h-3 w-28 rounded apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-3.5 w-40 rounded apple-shimmer mb-1.5" />
                                <div className="h-3 w-24 rounded apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-4 w-32 rounded apple-shimmer mb-1.5" />
                                <div className="h-3 w-20 rounded apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-4 w-28 rounded apple-shimmer mb-1.5" />
                                <div className="h-3 w-20 rounded apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="h-6 w-20 rounded-full apple-shimmer" />
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="h-4 w-20 rounded apple-shimmer ml-auto" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : filteredCompanies.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 text-sm">
                      No companies found matching your search. Employers registering through the Mega Job Fair popup will appear here automatically.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                            <th className="py-3.5 px-4">Tag ID</th>
                            <th className="py-3.5 px-4">Company Name & Location</th>
                            <th className="py-3.5 px-4">Official Contact</th>
                            <th className="py-3.5 px-4">Representatives ({companies.reduce((s, c) => s + (c.repCount || 2), 0)} Total)</th>
                            <th className="py-3.5 px-4">Hiring Domain & Roles</th>
                            <th className="py-3.5 px-4">Plan & Fee</th>
                            <th className="py-3.5 px-4 text-right">Registered</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredCompanies.map((c) => (
                            <tr key={c.id} className="hover:bg-amber-50/30 transition-colors">
                              <td className="py-3.5 px-4 align-top">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`font-mono font-bold px-2.5 py-1 rounded-lg border block w-fit ${
                                      selectedEvent.status === 'completed'
                                        ? 'text-rose-700 bg-rose-50 border-rose-200 line-through'
                                        : 'text-amber-700 bg-amber-50 border-amber-200'
                                    }`}
                                  >
                                    {c.tagNumber}
                                  </span>
                                  {selectedEvent.status === 'completed' && (
                                    <span className="text-[9px] font-black uppercase text-rose-700 bg-rose-100 border border-rose-300 px-1.5 py-0.5 rounded">
                                      EXPIRED
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-400 block mt-1">
                                  {c.invoiceNumber || 'INV-PAID'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 align-top max-w-xs">
                                <span className="font-bold text-slate-900 text-sm block">
                                  {c.companyName}
                                </span>
                                <span className="text-[11px] text-slate-500 block mt-0.5">
                                  {c.address}
                                </span>
                                <span className="text-[10px] text-sky-600 font-semibold block mt-0.5">
                                  📍 {c.location}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <span className="text-slate-800 font-medium block">{c.email}</span>
                                <span className="text-slate-500 text-[11px] block">{c.phone}</span>
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <div className="space-y-1">
                                  <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full inline-block">
                                    {c.repCount || 2} Representatives
                                  </span>
                                  {Array.isArray(c.representatives) && (
                                    <div className="space-y-1 pt-1">
                                      {c.representatives.map((rep: any, idx: number) => (
                                        <div
                                          key={idx}
                                          className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-1.5"
                                        >
                                          <span className="font-bold text-slate-900 block">
                                            {rep.name}
                                          </span>
                                          <span className="text-[10px] text-slate-500">
                                            {rep.designation} • {rep.gender}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 align-top max-w-xs">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                                      {c.totalOpenings || 0} Openings
                                    </span>
                                    <span className="text-[10px] text-slate-500 truncate">
                                      {c.domain}
                                    </span>
                                  </div>

                                  {Array.isArray(c.jobRoles) && c.jobRoles.length > 0 && (
                                    <div className="space-y-1 pt-1">
                                      {c.jobRoles.map((role: any, rIdx: number) => (
                                        <div
                                          key={rIdx}
                                          className="text-[10px] text-slate-600 bg-white border border-slate-200 rounded p-1"
                                        >
                                          <strong className="text-slate-800">{role.role}</strong>{' '}
                                          ({role.count} vacancies) •{' '}
                                          <span className="text-emerald-700 font-semibold">
                                            {role.salaryPackage}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full block w-fit">
                                  <CheckCircle size={12} className="fill-emerald-600 text-white" />
                                  Paid ₹{c.totalAmount || 589}
                                </span>
                                <span className="text-[10px] text-slate-500 block mt-1">
                                  Plan: {c.tier === '4_rep' ? '4 Reps' : c.tier === '3_rep' ? '3 Reps' : '2 Reps'}
                                </span>
                                <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">
                                  ✓ 2 Free Jobs Allocated
                                </span>
                              </td>
                              <td className="py-3.5 px-4 align-top text-right text-slate-500 text-[11px]">
                                {new Date(c.registeredAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            /* ================= SCHEDULED DRIVES LIST VIEW ================= */
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Active Job Fairs & College Drives
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click any college to view the full student roster, filter by stream, and export
                    to Excel/CSV
                  </p>
                </div>

                <button
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#0077B6] to-[#0096C7] hover:opacity-95 text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-sky-600/20 transition-all cursor-pointer"
                >
                  <Plus size={18} />
                  <span>Add Job Fair / College Drive</span>
                </button>
              </div>

              {loadingEvents ? (
                <div className="p-16 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0077B6]"></div>
                </div>
              ) : events.length === 0 ? (
                <div className="p-12 text-center text-slate-500 text-sm">
                  No job fair events scheduled yet. Click "Add Job Fair" to create your first drive.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => handleSelectEvent(ev)}
                      className="group bg-gradient-to-br from-white to-slate-50/50 hover:to-sky-50/40 rounded-3xl p-6 border-2 border-slate-200/80 hover:border-[#0077B6] shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between space-y-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-black uppercase tracking-wider bg-sky-100 text-[#0077B6] px-2.5 py-0.5 rounded-full">
                              {ev.tagCode || 'MJF'} DRIVE
                            </span>
                            {ev.status === 'completed' ? (
                              <span className="text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 rounded-full">
                                🏁 COMPLETED
                              </span>
                            ) : ev.status === 'active' ? (
                              <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
                                LIVE
                              </span>
                            ) : (
                              <span className="text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-300 px-2 py-0.5 rounded-full">
                                UPCOMING
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            <span className="text-[11px] font-extrabold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                              {ev._count?.registrations || 0} Students
                            </span>
                            <span className="text-[11px] font-extrabold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
                              {ev._count?.companyRegistrations || 0} Companies
                            </span>
                          </div>
                        </div>

                        <h3 className="font-extrabold text-slate-900 text-lg group-hover:text-[#0077B6] transition-colors leading-tight">
                          {ev.collegeName}
                        </h3>
                        <p className="text-xs font-semibold text-slate-600">{ev.title}</p>

                        <div className="space-y-1.5 text-xs text-slate-500 pt-1">
                          <div className="flex items-center gap-2">
                            <Calendar size={13} className="text-[#0077B6]" />
                            <span>{ev.eventDate}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin size={13} className="text-rose-500" />
                            <span>{ev.location}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Briefcase size={13} className="text-emerald-600" />
                            <span>Fee: ₹{ev.feeAmount || 99} • Full Career Bundle</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-200/60 flex items-center justify-between text-xs font-extrabold text-[#0077B6]">
                        {ev.status !== 'completed' ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenConcludeModal(ev);
                            }}
                            className="text-xs font-bold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-xl transition flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle size={13} />
                            <span>🏁 Mark Completed</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg text-[11px]">
                              🏁 Tags Expired
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReopenEvent(ev);
                              }}
                              className="text-[11px] font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                            >
                              Re-open
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-1">
                          <span>View Details</span>
                          <ArrowRight
                            size={16}
                            className="group-hover:translate-x-1.5 transition-transform"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {/* ================= ADD JOB FAIR MODAL ================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Add New Job Fair / College Drive
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set up a college venue to track registrations and student applications
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Job Fair Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  placeholder="e.g. Coimbatore Institute of Technology Mega Campus Drive 2026"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    College / Institute Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={eventForm.collegeName}
                    onChange={(e) => setEventForm({ ...eventForm, collegeName: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                    placeholder="e.g. CIT Coimbatore"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Location / City *
                  </label>
                  <input
                    type="text"
                    required
                    value={eventForm.location}
                    onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                    placeholder="Coimbatore, Tamil Nadu"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Event Date *
                  </label>
                  <input
                    type="text"
                    required
                    value={eventForm.eventDate}
                    onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                    placeholder="2026-12-12 or 12 December 2026"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Tag Code Prefix
                  </label>
                  <input
                    type="text"
                    value={eventForm.tagCode}
                    onChange={(e) => setEventForm({ ...eventForm, tagCode: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                    placeholder="e.g. CIT (creates MJF-CIT-...)"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Student Registration Fee (₹)
                  </label>
                  <input
                    type="number"
                    value={eventForm.feeAmount}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, feeAmount: parseFloat(e.target.value) || 99 })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                    placeholder="99"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Expected Students
                  </label>
                  <input
                    type="number"
                    value={eventForm.expectedStudents}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        expectedStudents: parseInt(e.target.value) || 500,
                      })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                    placeholder="500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Eligible Streams / Branches
                </label>
                <input
                  type="text"
                  value={eventForm.eligibleBranches}
                  onChange={(e) => setEventForm({ ...eventForm, eligibleBranches: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  placeholder="Computer Science, IT, ECE, EEE, Mechanical, MBA"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEvent}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0077B6] to-[#0096C7] text-white text-xs font-bold shadow hover:opacity-95 cursor-pointer disabled:opacity-70"
                >
                  {savingEvent ? 'Saving...' : 'Add Job Fair Drive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= CONCLUDE EVENT & EXPIRE TAGS CONFIRMATION MODAL ================= */}
      {concludeModalEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border-2 border-rose-300 space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="p-3 bg-rose-100 text-rose-700 rounded-2xl">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900 leading-tight">
                  Conclude Mega Job Fair & Expire All Tags?
                </h2>
                <span className="text-xs text-rose-700 font-bold block mt-0.5">
                  Action: Conclude Drive & Invalidate Gate Passes
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <p className="font-bold text-slate-900 text-sm">
                {concludeModalEvent.collegeName} — {concludeModalEvent.title}
              </p>
              <p className="leading-relaxed">
                You are about to mark this event as <strong>COMPLETED</strong>. This will execute the following:
              </p>
              <ul className="space-y-1.5 list-disc pl-4 text-slate-700">
                <li>
                  <strong>Expire All Student Tags:</strong> Entry passes ({concludeModalEvent._count?.registrations ?? students.length} candidates) will immediately become void and cannot be scanned at the gate.
                </li>
                <li>
                  <strong>Expire All Company Passes:</strong> Stall delegate passes ({concludeModalEvent._count?.companyRegistrations ?? companies.length} employers) will be marked as expired.
                </li>
                <li>
                  <strong>Preserve Employer Benefits:</strong> The 2 Free Job Postings allocated to each registered company remain 100% active on their dashboard for 6 months.
                </li>
                <li>
                  <strong>Preserve Financial Records:</strong> Invoices, Razorpay payment audit logs, and accounting summaries will remain permanently saved.
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={concluding}
                onClick={() => setConcludeModalEvent(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={concluding}
                onClick={() => handleConcludeEvent(concludeModalEvent)}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white text-xs font-extrabold shadow-lg shadow-rose-600/30 cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
              >
                <CheckCircle size={15} />
                <span>{concluding ? 'Expiring Tags...' : '🏁 Yes, Conclude & Expire Tags'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ================= RESUME PREVIEW MODAL ================= */}
      {previewResume && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-sm animate-fade-in"
          onClick={() => setPreviewResume(null)}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl h-[94vh] flex flex-col overflow-hidden apple-specular-edge animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-3.5 px-6 bg-slate-900 text-white flex items-center justify-between shrink-0 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shrink-0 shadow-sm">
                  <FileText size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-base text-white">{previewResume.name}</h3>
                    {previewResume.tagNumber && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-sky-300 font-bold border border-white/10">
                        {previewResume.tagNumber}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">Official Candidate Resume Document</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => openResumeSafe(previewResume.url, e)}
                  className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border border-white/10"
                  title="Open in new browser tab"
                >
                  <ExternalLink size={13} /> Open in New Tab
                </button>
                <button
                  type="button"
                  onClick={(e) => downloadResumeSafe(previewResume.url, `${previewResume.name}_Resume.pdf`, e)}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                  title="Download PDF"
                >
                  <Download size={13} /> Download
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewResume(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition cursor-pointer ml-1"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body: Full-Height Embedded PDF */}
            <div className="flex-1 w-full min-h-0 bg-slate-100 flex flex-col overflow-hidden p-0">
              {previewResume.blobUrl ? (
                <iframe 
                  src={`${previewResume.blobUrl}#toolbar=1&navpanes=0&view=FitH`} 
                  className="w-full h-full flex-1 border-0 bg-white"
                  style={{ width: '100%', height: '100%', minHeight: '100%', display: 'block' }}
                  title="Resume PDF Preview"
                />
              ) : (
                <div className="flex flex-col items-center justify-center flex-1 p-8 text-center bg-white">
                  <FileText size={48} className="text-slate-300 mb-3" />
                  <p className="font-bold text-slate-700">Unable to display preview directly</p>
                  <p className="text-xs text-slate-500 mt-1 mb-4">You can download or open the resume in a new tab.</p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={(e) => openResumeSafe(previewResume.url, e)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Open in New Tab
                    </button>
                    <button
                      type="button"
                      onClick={(e) => downloadResumeSafe(previewResume.url, `${previewResume.name}_Resume.pdf`, e)}
                      className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Download PDF
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
