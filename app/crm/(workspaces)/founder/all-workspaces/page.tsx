'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  Layers, Users, Briefcase, TrendingUp, Code2,
  Megaphone, GraduationCap, Headphones, Building2,
  ArrowRight, Activity, CheckCircle2, Clock, RefreshCw,
  ExternalLink, Shield, FileText, Search,
  ChevronRight, Filter, Check, CornerDownRight
} from 'lucide-react';
import toast from 'react-hot-toast';

interface WorkspaceFeature {
  name: string;
  route: string;
}

interface WorkspaceCard {
  id: string;
  title: string;
  category: string;
  group: 'core' | 'growth' | 'tech' | 'support';
  route: string;
  icon: any;
  color: string;
  bgLight: string;
  borderColor: string;
  description: string;
  keyMetrics: { label: string; value: string | number }[];
  featuresList: WorkspaceFeature[];
}

export default function AllWorkspacesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [todayReports, setTodayReports] = useState<any[]>([]);

  // Tech Lead should stay within Technology Workspace, not Founder Hub
  useEffect(() => {
    if (user) {
      const d = (user.designation || '').toLowerCase();
      const r = (user.role || '').toLowerCase();
      const isTechLead = d.includes('tech lead') || d.includes('technical lead') || r === 'tech_lead';
      if (isTechLead) {
        router.replace('/crm/tech/project-management');
      }
    }
  }, [user, router]);
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('all_workspaces_search') || '';
    }
    return '';
  });
  const [selectedGroup, setSelectedGroup] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('all_workspaces_group') || 'all';
    }
    return 'all';
  });
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [lastSyncedTime, setLastSyncedTime] = useState<string>('');

  // Save search and filter group in sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('all_workspaces_search', searchQuery);
      sessionStorage.setItem('all_workspaces_group', selectedGroup);
    }
  }, [searchQuery, selectedGroup]);

  // Track live scroll on <main> scrollable container
  useEffect(() => {
    const mainEl = document.querySelector('main');
    if (!mainEl) return;

    let timeoutId: any;
    const onScroll = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        sessionStorage.setItem('all_workspaces_scroll_pos', String(mainEl.scrollTop));
      }, 80);
    };

    mainEl.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timeoutId);
      mainEl.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Restore exact scroll position and target card on page load / back navigation
  useEffect(() => {
    const restorePosition = () => {
      const mainEl = document.querySelector('main');
      if (!mainEl) return;

      const savedTargetId = sessionStorage.getItem('all_workspaces_target_id');
      const savedScroll = sessionStorage.getItem('all_workspaces_scroll_pos');

      if (savedTargetId) {
        setHighlightedId(savedTargetId);
        const targetEl = document.getElementById(`workspace-card-${savedTargetId}`);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => {
            setHighlightedId(null);
            sessionStorage.removeItem('all_workspaces_target_id');
          }, 3000);
          return;
        }
      }

      if (savedScroll) {
        const pos = parseFloat(savedScroll);
        if (!isNaN(pos) && pos > 0) {
          mainEl.scrollTo({ top: pos, behavior: 'auto' });
        }
      }
    };

    const t1 = setTimeout(restorePosition, 50);
    const t2 = setTimeout(restorePosition, 200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // Helper to save navigation target & scroll context before leaving page
  const saveNavigationContext = (targetId: string) => {
    if (typeof window !== 'undefined') {
      const mainEl = document.querySelector('main');
      const scrollPos = mainEl ? mainEl.scrollTop : (window.scrollY || 0);
      sessionStorage.setItem('all_workspaces_scroll_pos', String(scrollPos));
      sessionStorage.setItem('all_workspaces_target_id', targetId);
      sessionStorage.setItem('all_workspaces_group', selectedGroup);
      sessionStorage.setItem('all_workspaces_search', searchQuery);
      sessionStorage.setItem('fromFounderWorkspaces', 'true');
    }
  };

  const fetchMetrics = async (isManualSync = false) => {
    if (isManualSync) setSyncing(true);
    else setLoading(true);

    try {
      const [dashRes, reportsRes] = await Promise.all([
        fetch('/api/admin/founder-control?t=' + Date.now(), { cache: 'no-store' }),
        fetch('/api/reports/all?t=' + Date.now(), { cache: 'no-store' }),
      ]);

      if (dashRes.ok) {
        const json = await dashRes.json();
        setStats(json.counts);
      }
      if (reportsRes.ok) {
        const rJson = await reportsRes.json();
        setTodayReports(rJson.reports || []);
      }

      setLastSyncedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

      if (isManualSync) {
        toast.success('All department metrics & live feeds refreshed!');
      }
    } catch {
      toast.error('Failed to load live workspace metrics');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const workspaces: WorkspaceCard[] = [
    {
      id: 'hr',
      title: 'Human Resources (HR)',
      category: 'People & Operations',
      group: 'core',
      route: '/crm/hr/hr-dashboard',
      icon: Users,
      color: 'text-pink-600',
      bgLight: 'bg-pink-50',
      borderColor: 'border-pink-200',
      description: 'Employee onboarding, attendance tracking, shift grace controls, leaves management, and daily work report compliance.',
      keyMetrics: [
        { label: 'Total Workforce', value: stats?.totalUsers || '25' },
        { label: 'Today Present', value: stats?.todayAttendances || '7' },
        { label: 'Daily Reports', value: stats?.dailyReportsCount || '0' },
      ],
      featuresList: [
        { name: 'Employee Directory', route: '/crm/hr/employee-database' },
        { name: 'Attendance & Leave', route: '/crm/hr/attendance-leave' },
        { name: 'Operations Tracker', route: '/crm/hr/operations-tracker' },
        { name: 'Candidate Mgmt', route: '/crm/hr/candidate-management' },
      ],
    },
    {
      id: 'recruitment',
      title: 'Talent Acquisition & Sourcing',
      category: 'Core Hiring',
      group: 'core',
      route: '/crm/recruitment/talent-acquisition-dashboard',
      icon: Briefcase,
      color: 'text-emerald-600',
      bgLight: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      description: 'Candidate sourcing pipeline, resume screening, talent match scoring, and multi-round interview coordination.',
      keyMetrics: [
        { label: 'Candidates in Pool', value: stats?.totalCandidates ? Number(stats.totalCandidates).toLocaleString() : '94,191' },
        { label: 'Open Requirements', value: stats?.totalRequirements || '59' },
        { label: 'Open Positions', value: stats?.totalPositions || '583' },
      ],
      featuresList: [
        { name: 'Talent Acquisition', route: '/crm/recruitment/talent-acquisition-dashboard' },
        { name: 'Candidate Database', route: '/crm/recruitment/candidate-database' },
        { name: 'Recruitment Pipeline', route: '/crm/recruitment/recruitment-pipeline' },
        { name: 'Interview Scheduler', route: '/crm/recruitment/interview-management' },
      ],
    },
    {
      id: 'sales',
      title: 'Business Development & Sales',
      category: 'Corporate Growth',
      group: 'core',
      route: '/crm/sales/dashboard',
      icon: TrendingUp,
      color: 'text-amber-600',
      bgLight: 'bg-amber-50',
      borderColor: 'border-amber-200',
      description: 'Corporate client acquisition, DMS referral leads, employer account onboarding, and hiring requirement closings.',
      keyMetrics: [
        { label: 'Paid Clients', value: stats?.totalClients || '19' },
        { label: 'Active Requirements', value: stats?.totalRequirements || '59' },
        { label: 'Total Openings', value: stats?.totalPositions || '583' },
      ],
      featuresList: [
        { name: 'Business Dashboard', route: '/crm/sales/business-dashboard' },
        { name: 'Lead Pipeline', route: '/crm/sales/lead-pipeline' },
        { name: 'Employer Database', route: '/crm/sales/employer-database' },
        { name: 'Client Management', route: '/crm/sales/client-management' },
      ],
    },
    {
      id: 'tech',
      title: 'Technology & Development',
      category: 'Engineering & Product',
      group: 'tech',
      route: '/crm/tech/dashboard',
      icon: Code2,
      color: 'text-blue-600',
      bgLight: 'bg-blue-50',
      borderColor: 'border-blue-200',
      description: 'Full-stack engineering sprint boards, bug tracking, Next.js portal features, database management, and QA verification.',
      keyMetrics: [
        { label: 'Tech Workforce', value: `${stats?.techStaffCount || 11} Devs` },
        { label: 'System SLA', value: '99.98%' },
        { label: 'Build Status', value: 'Healthy' },
      ],
      featuresList: [
        { name: 'Technology Dashboard', route: '/crm/tech/technology-dashboard' },
        { name: 'Active Projects', route: '/crm/tech/active-projects' },
        { name: 'QA Dashboard', route: '/crm/tech/qa-dashboard' },
        { name: 'Tasks Board', route: '/crm/tech/tasks/my-tasks' },
      ],
    },
    {
      id: 'marketing',
      title: 'Marketing & Creative Studio',
      category: 'Brand & Distribution',
      group: 'growth',
      route: '/crm/marketing/marketing-dashboard',
      icon: Megaphone,
      color: 'text-orange-600',
      bgLight: 'bg-orange-50',
      borderColor: 'border-orange-200',
      description: 'Social media publishing calendar, reels scheduling, creative banner approvals, and multi-channel marketing campaigns.',
      keyMetrics: [
        { label: 'Marketing Team', value: `${stats?.marketingStaffCount || 2} Staff` },
        { label: 'Campaigns', value: 'Live' },
        { label: 'Creatives Studio', value: 'Active' },
      ],
      featuresList: [
        { name: 'Marketing Dashboard', route: '/crm/marketing/marketing-dashboard' },
        { name: 'Campaigns', route: '/crm/marketing/campaigns' },
        { name: 'Content Calendar', route: '/crm/marketing/content-calendar' },
        { name: 'Creatives & Posts', route: '/crm/marketing/creatives' },
      ],
    },
    {
      id: 'campus',
      title: 'Campus & Mega Job Fair',
      category: 'Institutional Partnerships',
      group: 'growth',
      route: '/crm/campus/campus-drive-dashboard',
      icon: GraduationCap,
      color: 'text-indigo-600',
      bgLight: 'bg-indigo-50',
      borderColor: 'border-indigo-200',
      description: 'College database, campus recruitment drives, student pre-registrations, on-spot assessments, and venue logistics.',
      keyMetrics: [
        { label: 'Job Fair Drives', value: 'Active' },
        { label: 'College Network', value: 'Statewide' },
        { label: 'Turnout Engine', value: 'Enabled' },
      ],
      featuresList: [
        { name: 'Campus Dashboard', route: '/crm/campus/campus-drive-dashboard' },
        { name: 'College Database', route: '/crm/campus/college-database' },
        { name: 'Drive Management', route: '/crm/campus/drive-management' },
        { name: 'Student Registration', route: '/crm/campus/student-registration' },
      ],
    },
    {
      id: 'support',
      title: 'Support & Portal Operations',
      category: 'User Success & Tickets',
      group: 'support',
      route: '/crm/support/support-dashboard',
      icon: Headphones,
      color: 'text-cyan-600',
      bgLight: 'bg-cyan-50',
      borderColor: 'border-cyan-200',
      description: 'Fresh dump incoming inquiries, candidate WhatsApp communications, escalated tickets, and technical helpdesk.',
      keyMetrics: [
        { label: 'Support Team', value: `${stats?.supportStaffCount || 9} Execs` },
        { label: 'Candidate Chat', value: 'Active' },
        { label: 'Helpdesk Resolution', value: 'Operational' },
      ],
      featuresList: [
        { name: 'Support Dashboard', route: '/crm/support/support-dashboard' },
        { name: 'Fresh Dump', route: '/crm/support/fresh-dump' },
        { name: 'Candidate Chat', route: '/crm/support/candidate-communication' },
        { name: 'Escalated Tickets', route: '/crm/support/escalated-tickets' },
      ],
    },
    {
      id: 'employer',
      title: 'Employer Hiring Portal',
      category: 'Self-Serve & CRM Control',
      group: 'support',
      route: '/crm/sales/employer-database',
      icon: Building2,
      color: 'text-purple-600',
      bgLight: 'bg-purple-50',
      borderColor: 'border-purple-200',
      description: 'Multi-step guided job posting wizard, candidate screening badges, interview schedule availability, and plan subscriptions.',
      keyMetrics: [
        { label: 'Subscribed Clients', value: stats?.activeSubscriptions || '19' },
        { label: 'Registered Accounts', value: stats?.totalRegisteredEmployers || '27' },
        { label: 'Live Vacancies', value: stats?.totalPositions || '583' },
      ],
      featuresList: [
        { name: 'CRM Employers', route: '/crm/sales/employer-database' },
        { name: 'Applications', route: '/employer/candidates' },
        { name: 'Pricing Plans', route: '/employer/plans' },
        { name: 'Client Portal', route: '/employer/dashboard' },
      ],
    },
  ];

  // Filter workspaces by search and group
  const filteredWorkspaces = useMemo(() => {
    return workspaces.filter((ws) => {
      const matchesGroup = selectedGroup === 'all' || ws.group === selectedGroup;
      if (!matchesGroup) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      const matchTitle = ws.title.toLowerCase().includes(q);
      const matchCategory = ws.category.toLowerCase().includes(q);
      const matchDesc = ws.description.toLowerCase().includes(q);
      const matchFeature = ws.featuresList.some((f) => f.name.toLowerCase().includes(q));

      return matchTitle || matchCategory || matchDesc || matchFeature;
    });
  }, [workspaces, selectedGroup, searchQuery]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-purple-600/20 via-blue-600/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-3 py-1 bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-[11px] font-extrabold uppercase tracking-wider rounded-full shadow-sm flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> Founder Mission Control
              </span>
              <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                8 Integrated Workspaces
              </span>
              {lastSyncedTime && (
                <span className="text-[11px] text-slate-400 bg-slate-800/80 px-2.5 py-0.5 rounded-full border border-slate-700">
                  Synced: {lastSyncedTime}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              All Workspaces & Department Mission Hub
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Unified cross-department command centre. Access any department workspace with a single click, monitor live operational KPIs, and jump directly into specific tools.
            </p>
          </div>

          <button
            onClick={() => fetchMetrics(true)}
            disabled={loading || syncing}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs rounded-xl border border-slate-700 hover:border-slate-600 transition-all flex items-center gap-2 shadow-sm self-start md:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing || loading ? 'animate-spin text-purple-400' : 'text-slate-300'}`} />
            <span>{syncing ? 'Syncing Feeds...' : 'Sync All Metrics'}</span>
          </button>
        </div>
      </div>

      {/* Top Overview KPI Row (Clickable Direct Access Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Workforce Card */}
        <Link
          id="workspace-card-kpi-workforce"
          href="/crm/hr/employee-database"
          onClick={() => saveNavigationContext('kpi-workforce')}
          className={`group bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-blue-400 transition-all duration-300 flex flex-col justify-between ${
            highlightedId === 'kpi-workforce' ? 'ring-2 ring-blue-500 border-blue-500 bg-blue-50/20' : ''
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Workforce</p>
              <div className="w-8 h-8 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
              {stats?.totalUsers || '25'}
            </h3>
            <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Across all 8 departments
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600 group-hover:text-blue-700">
            <span>Employee Directory</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* Talent Pool Card */}
        <Link
          id="workspace-card-kpi-candidates"
          href="/crm/recruitment/candidate-database"
          onClick={() => saveNavigationContext('kpi-candidates')}
          className={`group bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-400 transition-all duration-300 flex flex-col justify-between ${
            highlightedId === 'kpi-candidates' ? 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/20' : ''
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Candidate Talent Pool</p>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                <Briefcase className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
              {stats?.totalCandidates ? Number(stats.totalCandidates).toLocaleString() : '94,191'}
            </h3>
            <p className="text-xs text-blue-600 font-semibold mt-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Available for AI matching
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-600 group-hover:text-emerald-700">
            <span>Explore Candidates</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* Paid Clients Card */}
        <Link
          id="workspace-card-kpi-clients"
          href="/crm/sales/employer-database"
          onClick={() => saveNavigationContext('kpi-clients')}
          className={`group bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-amber-400 transition-all duration-300 flex flex-col justify-between ${
            highlightedId === 'kpi-clients' ? 'ring-2 ring-amber-500 border-amber-500 bg-amber-50/20' : ''
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Paid Corporate Clients</p>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
              {stats?.totalClients || '19'}
            </h3>
            <p className="text-xs text-amber-600 font-semibold mt-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Real Paid Employers (Excel Excluded)
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-amber-600 group-hover:text-amber-700">
            <span>View Paid Employers</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* Daily Reports Card */}
        <Link
          id="workspace-card-kpi-reports"
          href="/superadmin-erp/reports"
          onClick={() => saveNavigationContext('kpi-reports')}
          className={`group bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-indigo-400 transition-all duration-300 flex flex-col justify-between ${
            highlightedId === 'kpi-reports' ? 'ring-2 ring-indigo-500 border-indigo-500 bg-indigo-50/20' : ''
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Today's Daily Reports</p>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
              {todayReports.length} Submitted
            </h3>
            <p className="text-xs text-indigo-600 font-semibold mt-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Live employee shift feed
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-600 group-hover:text-indigo-700">
            <span>SuperAdmin Reports Hub</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search departments or tools (e.g. attendance, interviews...)"
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 text-slate-800 placeholder-slate-400 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
            >
              ✕
            </button>
          )}
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All (8)' },
            { id: 'core', label: 'HR & Hiring (3)' },
            { id: 'tech', label: 'Engineering (1)' },
            { id: 'growth', label: 'Marketing & Campus (2)' },
            { id: 'support', label: 'Support & Portal (2)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedGroup(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedGroup === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of 8 Workspaces */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span>Department Workspaces</span>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {filteredWorkspaces.length} Available
            </span>
          </h2>
          {searchQuery && (
            <span className="text-xs text-slate-500">
              Matching <span className="font-semibold text-slate-800">"{searchQuery}"</span>
            </span>
          )}
        </div>

        {filteredWorkspaces.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <p className="text-sm font-bold text-slate-800">No workspace or feature matching "{searchQuery}"</p>
            <p className="text-xs text-slate-400">Try searching for keywords like "attendance", "candidates", "leads", "projects", or "tickets".</p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedGroup('all'); }}
              className="mt-2 px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 font-bold text-xs rounded-xl"
            >
              Clear Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {filteredWorkspaces.map((ws) => {
              const Icon = ws.icon;
              const isCardHighlighted = highlightedId === ws.id;

              return (
                <div
                  key={ws.id}
                  id={`workspace-card-${ws.id}`}
                  className={`bg-white rounded-2xl border shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden group ${
                    isCardHighlighted
                      ? 'ring-3 ring-blue-500 border-blue-500 shadow-xl bg-blue-50/15 scale-[1.01]'
                      : 'border-slate-200/90 hover:border-blue-400'
                  }`}
                >
                  <div className="p-5 space-y-4">
                    {/* Workspace Card Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl ${ws.bgLight} ${ws.color} flex items-center justify-center font-bold shadow-2xs group-hover:scale-105 transition-transform`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {ws.category}
                          </span>
                          <h3 className="text-sm font-bold text-slate-900 leading-tight mt-0.5">
                            {ws.title}
                          </h3>
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed min-h-[36px]">
                      {ws.description}
                    </p>

                    {/* Key Live Metrics */}
                    <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50/90 rounded-xl border border-slate-100 text-center">
                      {ws.keyMetrics.map((km, idx) => (
                        <div key={idx} className="min-w-0">
                          <span className="text-[9px] text-slate-400 font-bold block truncate">
                            {km.label}
                          </span>
                          <span className="text-xs font-extrabold text-slate-800 truncate block mt-0.5">
                            {km.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Interactive Features Links */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Quick Launch Features
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {ws.featuresList.map((feature, fIdx) => (
                          <Link
                            key={fIdx}
                            href={feature.route}
                            onClick={() => saveNavigationContext(ws.id)}
                            className="text-[11px] font-semibold text-slate-600 hover:text-blue-700 bg-slate-100 hover:bg-blue-50 hover:border-blue-200 border border-transparent px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 group/feat"
                            title={`Jump straight to ${feature.name}`}
                          >
                            <span>{feature.name}</span>
                            <ArrowRight className="w-2.5 h-2.5 text-slate-400 group-hover/feat:text-blue-600 group-hover/feat:translate-x-0.5 transition-transform" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Jump-in Button */}
                  <div className="p-4 bg-slate-50/80 border-t border-slate-100">
                    <Link
                      href={`${ws.route}${ws.route.includes('?') ? '&' : '?'}from=all-workspaces`}
                      onClick={() => saveNavigationContext(ws.id)}
                      className="w-full py-2.5 bg-white hover:bg-blue-600 text-slate-700 hover:text-white border border-slate-200 hover:border-blue-600 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-2 group/btn cursor-pointer"
                    >
                      <span>Launch Full Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cross-Department Daily Work Report Stream */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              Live Organization Daily Work Reports Stream
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live updates submitted by employees across HR, Recruitment, Sales, Tech, Support, and Marketing before checkout.
            </p>
          </div>

          <Link
            href="/superadmin-erp/reports"
            onClick={() => saveNavigationContext('reports-feed')}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all self-start sm:self-auto"
          >
            <span>Open SuperAdmin Reports Hub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {todayReports.length === 0 ? (
          <div className="py-10 text-center space-y-2 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
            <Clock className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">No daily work reports submitted yet today</p>
            <p className="text-[11px] text-slate-400 max-w-md mx-auto">
              Employees compile and submit their daily work reports towards their shift checkout window. Review previous reports in the SuperAdmin Reports Hub.
            </p>
            <div className="pt-2">
              <Link
                href="/superadmin-erp/reports"
                onClick={() => saveNavigationContext('reports-feed')}
                className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <span>View historical reports and employee logs</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {todayReports.slice(0, 6).map((report) => (
              <div key={report.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {report.userName ? report.userName.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">{report.userName}</p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {(report.user?.role || 'employee').replace(/_/g, ' ').toUpperCase()} • {report.tasksSummary || report.reportText || 'Daily tasks'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold px-2 py-0.5 rounded text-[11px]">
                    ⏱️ {report.workedHours}h
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(report.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
