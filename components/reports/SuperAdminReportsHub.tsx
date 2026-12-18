'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  FileCheck, Calendar, Clock, CheckCircle2, AlertCircle,
  Users, Search, Filter, MessageSquare, ChevronDown, ChevronUp,
  ShieldAlert, Award, ExternalLink, RefreshCw, BarChart3,
  Briefcase, Building2, UserX, Send, Check, Eye, CornerDownLeft,
  Reply, X, CornerDownRight, Ban, Maximize2, Copy, CheckCheck
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ChatMessage {
  id: string;
  sender: 'employee' | 'admin';
  senderName: string;
  senderAvatar?: string | null;
  text: string;
  timestamp: string;
  hours?: number;
  isEdited?: boolean;
  deletedForEveryone?: boolean;
  deletedForUsers?: string[];
  replyTo?: {
    id: string;
    senderName: string;
    text: string;
  } | null;
}

interface WorkReport {
  id: string;
  userId: string;
  userName: string;
  date: string;
  reportText?: string;
  messages?: ChatMessage[];
  tasksSummary: string;
  tasksCompleted: string;
  metrics: string;
  blockers: string;
  planTomorrow: string;
  workedHours: number;
  status: 'draft' | 'submitted' | 'reviewed';
  adminFeedback?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    designation?: string | null;
    department?: string | null;
    avatar?: string | null;
  };
}

interface MissingEmployee {
  id: string;
  name: string;
  email: string;
  role: string;
  designation?: string | null;
  avatar?: string | null;
  loginTime?: string;
}

/**
 * Formats structured report text (bullets, numbers, headers, key-value pairs)
 * with robust line wrapping so text never cuts off or overflows.
 */
function FormattedReportContent({ text, isDark = false }: { text: string; isDark?: boolean }) {
  if (!text) return null;

  const lines = text.split('\n');

  return (
    <div className={`space-y-1 text-xs leading-relaxed break-words break-all [overflow-wrap:anywhere] font-sans ${isDark ? 'text-white' : 'text-slate-800'}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        // Header detection (e.g. *DAILY WORK REPORT*, Tasks Completed:, etc.)
        const isHeader =
          (trimmed.startsWith('*') && trimmed.endsWith('*')) ||
          /^[A-Z0-9\s&/-]{3,30}:$/i.test(trimmed) ||
          trimmed.toUpperCase().includes('DAILY REPORT') ||
          trimmed.toUpperCase().includes('TASKS COMPLETED') ||
          trimmed.toUpperCase().includes('DELIVERABLES') ||
          trimmed.toUpperCase().includes('BLOCKERS');

        if (isHeader) {
          const cleanTitle = trimmed.replace(/^\*+|\*+$/g, '');
          return (
            <div
              key={idx}
              className={`font-bold tracking-tight mt-2 first:mt-0 pb-0.5 ${
                isDark ? 'text-blue-100 border-b border-blue-400/30' : 'text-slate-900 border-b border-slate-200'
              }`}
            >
              {cleanTitle}
            </div>
          );
        }

        // Bullet or numbered line detection
        const isBullet = trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ');
        const isNumber = /^\d+[\.\)]\s/.test(trimmed);

        if (isBullet || isNumber) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className={`shrink-0 font-bold select-none ${isDark ? 'text-blue-200' : 'text-blue-600'}`}>
                {isNumber ? trimmed.match(/^\d+[\.\)]/)?.[0] : '•'}
              </span>
              <span className="flex-1 min-w-0 break-words break-all [overflow-wrap:anywhere]">
                {trimmed.replace(/^([•\-\*]|\d+[\.\)])\s*/, '')}
              </span>
            </div>
          );
        }

        // Key: Value pair formatting (e.g. "Calls Made: 25", "Interviews: 3")
        const colonIdx = trimmed.indexOf(':');
        if (colonIdx > 0 && colonIdx < 35 && !trimmed.startsWith('http')) {
          const key = trimmed.slice(0, colonIdx);
          const val = trimmed.slice(colonIdx + 1);
          return (
            <div key={idx} className="break-words break-all [overflow-wrap:anywhere]">
              <span className={`font-semibold ${isDark ? 'text-blue-100' : 'text-slate-900'}`}>{key}:</span>
              <span>{val}</span>
            </div>
          );
        }

        return (
          <div key={idx} className="break-words break-all [overflow-wrap:anywhere]">
            {trimmed}
          </div>
        );
      })}
    </div>
  );
}

export default function SuperAdminReportsHub() {
  const [activeTab, setActiveTab] = useState<'daily_reports' | 'system_analytics'>('daily_reports');
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => {
    // Current IST date YYYY-MM-DD
    const now = new Date();
    const ist = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
    return ist;
  });

  const [reports, setReports] = useState<WorkReport[]>([]);
  const [missingEmployees, setMissingEmployees] = useState<MissingEmployee[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  // Quick reply per report
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({});
  const [replyingToPerReport, setReplyingToPerReport] = useState<Record<string, { id: string; senderName: string; text: string }>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  // Review Modal state
  const [reviewingReport, setReviewingReport] = useState<WorkReport | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Dedicated Full Report Detail Modal
  const [selectedModalReport, setSelectedModalReport] = useState<WorkReport | null>(null);
  const [copiedReportId, setCopiedReportId] = useState<string | null>(null);

  // Expanded report cards
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // System Analytics stats
  const [stats, setStats] = useState<any>(null);

  // Keep selectedModalReport in sync with freshly fetched reports
  useEffect(() => {
    if (selectedModalReport) {
      const updated = reports.find(r => r.id === selectedModalReport.id);
      if (updated) setSelectedModalReport(updated);
    }
  }, [reports]);

  const handleCopyReport = (report: WorkReport) => {
    const messagesList = report.messages && report.messages.length > 0 ? report.messages : [];
    const text = messagesList.length > 0 
      ? messagesList.map(m => `[${m.senderName} - ${new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}]:\n${m.text}`).join('\n\n')
      : (report.reportText || report.tasksCompleted || report.tasksSummary || '');
    
    const fullExport = `Daily Work Report - The JobSync\nEmployee: ${report.userName} (${report.user?.email || 'N/A'})\nDesignation: ${report.user?.designation || report.user?.role || 'Employee'}\nDate: ${report.date} | Hours Logged: ${report.workedHours} hrs\nStatus: ${report.status}\n\n--- REPORT CONTENT ---\n${text}\n\n${report.adminFeedback ? `--- MANAGEMENT FEEDBACK ---\n${report.adminFeedback}\n` : ''}`;
    
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fullExport);
      setCopiedReportId(report.id);
      toast.success('Report text copied to clipboard!');
      setTimeout(() => setCopiedReportId(null), 2500);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/all?date=${selectedDate}`);
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        setReports(data.reports || []);
        setMissingEmployees(data.missingEmployees || []);
      } else {
        console.warn('Reports response is not JSON');
        setReports([]);
        setMissingEmployees([]);
      }
    } catch (err) {
      console.error('Network error loading reports:', err);
      toast.error('Network error loading reports');
    } finally {
      setLoading(false);
    }
  };

  const fetchReportsSilently = async () => {
    try {
      const res = await fetch(`/api/reports/all?date=${selectedDate}`);
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        setReports(data.reports || []);
        setMissingEmployees(data.missingEmployees || []);
      }
    } catch {}
  };

  const fetchSystemStats = async () => {
    try {
      const res = await fetch('/api/admin/stats');
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to load system stats:', err);
    }
  };

  useEffect(() => {
    fetchReports();
    // Auto-refresh every 8s so Super Admin automatically sees live reports, edits, and deletions
    const interval = setInterval(() => {
      fetchReportsSilently();
    }, 8000);
    return () => clearInterval(interval);
  }, [selectedDate]);

  useEffect(() => {
    fetchSystemStats();
  }, []);

  const handleOpenReview = (report: WorkReport) => {
    setReviewingReport(report);
    setFeedbackText(report.adminFeedback || '');
  };

  const handleSaveReview = async () => {
    if (!reviewingReport || !feedbackText.trim()) {
      toast.error('Please write some feedback or acknowledgement.');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch('/api/reports/all', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId: reviewingReport.id,
          feedback: feedbackText,
          reviewerName: 'Super Admin',
        }),
      });

      if (res.ok) {
        toast.success('Feedback successfully sent into chat!');
        setReviewingReport(null);
        fetchReports();
      } else {
        toast.error('Failed to submit feedback');
      }
    } catch {
      toast.error('Network error submitting feedback');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleQuickReply = async (reportId: string) => {
    const text = replyTexts[reportId]?.trim();
    if (!text) {
      toast.error('Please type a reply message.');
      return;
    }

    const replyTo = replyingToPerReport[reportId] || null;

    setReplyingId(reportId);
    try {
      const res = await fetch('/api/reports/all', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          feedback: text,
          reviewerName: 'Super Admin',
          replyTo,
        }),
      });

      if (res.ok) {
        toast.success('Reply sent into employee report chat!');
        setReplyTexts(prev => ({ ...prev, [reportId]: '' }));
        setReplyingToPerReport(prev => {
          const updated = { ...prev };
          delete updated[reportId];
          return updated;
        });
        fetchReports();
      } else {
        toast.error('Failed to send reply');
      }
    } catch {
      toast.error('Network error sending reply');
    } finally {
      setReplyingId(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Filtered reports
  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      const fullContent = (r.reportText || r.tasksCompleted || r.tasksSummary || '').toLowerCase();
      const matchesSearch =
        r.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.user?.email && r.user.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        fullContent.includes(searchTerm.toLowerCase());

      const matchesRole =
        selectedRole === 'ALL' ||
        (r.user?.role && r.user.role.toUpperCase() === selectedRole) ||
        (r.user?.department && r.user.department.toUpperCase() === selectedRole);

      const matchesStatus =
        selectedStatus === 'ALL' ||
        (selectedStatus === 'REVIEWED' && r.status === 'reviewed') ||
        (selectedStatus === 'PENDING' && r.status !== 'reviewed');

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [reports, searchTerm, selectedRole, selectedStatus]);

  // Derived metrics
  const totalSubmitted = reports.length;
  const totalMissing = missingEmployees.length;
  const avgHours = totalSubmitted > 0
    ? (reports.reduce((acc, r) => acc + (r.workedHours || 0), 0) / totalSubmitted).toFixed(1)
    : '0.0';
  const reviewedCount = reports.filter(r => r.status === 'reviewed').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
              <FileCheck className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Work Reports & Operations Analytics</h1>
              <p className="text-xs text-slate-500">
                Track all employee daily work submissions before logout, hours logged, blockers, and team deliverables.
              </p>
            </div>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('daily_reports')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'daily_reports'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            Daily Work Reports
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
              {totalSubmitted}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('system_analytics')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'system_analytics'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Platform Analytics
          </button>
        </div>
      </div>

      {activeTab === 'daily_reports' ? (
        <>
          {/* Daily Work Report Overview Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Reports Submitted</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{totalSubmitted}</p>
                <p className="text-[11px] text-emerald-600 font-medium mt-0.5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Logged for {selectedDate}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FileCheck className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Pending Submissions</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">{totalMissing}</p>
                <p className="text-[11px] text-amber-600 font-medium mt-0.5 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Checked-in but not submitted
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <UserX className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Avg Hours Logged</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{avgHours}h</p>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">Target: 7.0h / day</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Management Reviews</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {reviewedCount} <span className="text-xs text-slate-400 font-normal">/ {totalSubmitted}</span>
                </p>
                <p className="text-[11px] text-indigo-600 font-medium mt-0.5 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> Feedback given
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Missing Employees Alert Banner (If Any) */}
          {missingEmployees.length > 0 && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0 mt-0.5">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-amber-900">
                      Attendance Recorded Without Daily Work Report ({missingEmployees.length} Employees)
                    </h3>
                    <span className="text-xs font-medium text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-full">
                      Shift Exit Alert
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 mt-0.5">
                    These employees logged in today but have not submitted their end-of-shift Daily Work Report yet:
                  </p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {missingEmployees.map(emp => (
                      <div
                        key={emp.id}
                        className="flex items-center gap-2 bg-white/90 border border-amber-300/80 px-2.5 py-1.5 rounded-lg shadow-xs"
                      >
                        <div className="w-6 h-6 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center text-[10px] font-bold">
                          {emp.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-800 leading-none">{emp.name}</p>
                          <p className="text-[10px] text-slate-500 capitalize leading-none mt-0.5">
                            {(emp.role || 'employee').replace(/_/g, ' ')} {emp.loginTime ? `• In: ${new Date(emp.loginTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Controls Bar: Date Filter + Search + Role Filter */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Date Selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400" /> Date:
                </span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 bg-slate-50"
                />
                <button
                  onClick={() => {
                    const now = new Date();
                    const ist = new Intl.DateTimeFormat('en-CA', {
                      timeZone: 'Asia/Kolkata',
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                    }).format(now);
                    setSelectedDate(ist);
                  }}
                  className="px-2 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                >
                  Today
                </button>
              </div>

              {/* Role filter */}
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 bg-white"
              >
                <option value="ALL">All Roles / Workspaces</option>
                <option value="RECRUITMENT">Recruitment & Sourcing</option>
                <option value="SALES">Sales & Business Development</option>
                <option value="MARKETING">Marketing & Creative</option>
                <option value="TECH">Technology & IT</option>
                <option value="HR">Human Resources</option>
                <option value="CAMPUS">Campus & Job Fair</option>
                <option value="SUPPORT">Support</option>
              </select>

              {/* Status filter */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 bg-white"
              >
                <option value="ALL">All Status</option>
                <option value="REVIEWED">Reviewed by Admin</option>
                <option value="PENDING">Pending Review</option>
              </select>
            </div>

            {/* Search Input & Refresh */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search name, report text, tasks..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg w-56 md:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={fetchReports}
                title="Refresh Reports"
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg border border-slate-300 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
              </button>
            </div>
          </div>

          {/* Reports Feed */}
          {loading ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 shadow-sm">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-700">Loading daily work reports...</p>
              <p className="text-xs text-slate-400 mt-1">Fetching submissions for {selectedDate}</p>
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 shadow-sm">
              <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Daily Work Reports Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                No reports were found matching the selected filters for {selectedDate}. As employees submit or paste their reports in chat prior to logout, they will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReports.map((report) => {
                const isExpanded = !!expandedIds[report.id];
                const messagesList = report.messages && report.messages.length > 0 ? report.messages : [];
                const isReportDeleted =
                  report.reportText === 'This message was deleted' ||
                  report.tasksCompleted === 'This message was deleted' ||
                  report.tasksSummary === 'This message was deleted' ||
                  (messagesList.length > 0 && messagesList.every((m) => m.deletedForEveryone || m.text === 'This message was deleted'));

                const fullText = isReportDeleted ? 'This message was deleted' : (report.reportText || report.tasksCompleted || report.tasksSummary || '');

                return (
                  <div
                    key={report.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow duration-200 overflow-hidden"
                  >
                    {/* Header Bar */}
                    <div className="p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60">
                      <div
                        onClick={() => setSelectedModalReport(report)}
                        className="flex items-start gap-3 cursor-pointer group/user flex-1 min-w-0"
                        title="Click to view full report in modal"
                      >
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0 group-hover/user:scale-105 transition-transform">
                          {report.userName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-slate-900 group-hover/user:text-blue-600 transition-colors flex items-center gap-1.5">
                              <span>{report.userName}</span>
                              <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover/user:text-blue-600 opacity-0 group-hover/user:opacity-100 transition-opacity" />
                            </h3>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                              {(report.user?.role || 'employee').replace(/_/g, ' ')}
                            </span>
                            {report.user?.designation && (
                              <span className="text-xs text-slate-500 font-medium truncate">
                                • {report.user.designation}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5 truncate">{report.user?.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                        {/* Hours Badge */}
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{report.workedHours} hrs logged</span>
                        </div>

                        {/* Review Status Badge */}
                        {report.status === 'reviewed' ? (
                          <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold">
                            <Check className="w-3.5 h-3.5" /> Reviewed
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                            Pending Review
                          </span>
                        )}

                        {/* View Full Report Modal Button */}
                        <button
                          type="button"
                          onClick={() => setSelectedModalReport(report)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 transition-colors shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                          <span>View Report</span>
                        </button>

                        {/* Review Modal Button */}
                        <button
                          onClick={() => handleOpenReview(report)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors shadow-2xs"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                          {report.adminFeedback ? 'Review Thread' : 'Add Review'}
                        </button>
                      </div>
                    </div>

                    {/* Report Content - Compact Card Preview with Modal and Inline Expand */}
                    <div className="p-4 md:p-5 space-y-3 w-full min-w-0">
                      <div className="relative">
                        <div
                          className={`transition-all duration-200 overflow-hidden ${
                            isExpanded ? 'max-h-none' : 'max-h-40'
                          }`}
                        >
                          {/* Chat Messages Stream (If Messages Exist) */}
                          {messagesList.length > 0 ? (
                            <div className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 w-full min-w-0">
                              {messagesList.map((m) => {
                                const isMe = m.sender === 'employee';
                                return (
                                  <div
                                    key={m.id}
                                    className={`group relative flex items-start gap-2.5 w-full min-w-0 ${isMe ? 'justify-start' : 'justify-end'}`}
                                  >
                                    <div
                                      className={`max-w-[90%] min-w-0 rounded-xl p-3 text-xs shadow-2xs break-words [overflow-wrap:anywhere] ${
                                        isMe
                                          ? 'bg-white border border-slate-200 text-slate-800'
                                          : 'bg-indigo-50 border border-indigo-200 text-indigo-950'
                                      }`}
                                    >
                                      {/* WhatsApp-Style Quoted Reply Snippet */}
                                      {m.replyTo && (
                                        <div className="mb-2 p-1.5 rounded-lg border-l-4 border-blue-500 bg-blue-50/70 text-[10px] overflow-hidden">
                                          <div className="flex items-center gap-1 font-bold text-blue-900 uppercase">
                                            <CornerDownRight className="w-3 h-3" />
                                            <span>{m.replyTo.senderName}</span>
                                          </div>
                                          <p className="truncate italic text-slate-600 mt-0.5">{m.replyTo.text}</p>
                                        </div>
                                      )}

                                      <div className="flex items-center justify-between gap-3 text-[10px] text-slate-400 font-semibold mb-1 pb-1 border-b border-slate-100">
                                        <span className="flex items-center gap-1">
                                          <span>{m.senderName}</span>
                                          {m.isEdited && !m.deletedForEveryone && (
                                            <span className="text-[9px] opacity-75 italic font-normal">(edited)</span>
                                          )}
                                        </span>
                                        <div className="flex items-center gap-2">
                                          {!m.deletedForEveryone && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setReplyingToPerReport(prev => ({
                                                  ...prev,
                                                  [report.id]: { id: m.id, senderName: m.senderName, text: m.text.slice(0, 100) },
                                                }));
                                              }}
                                              title="Quote & Reply to this message"
                                              className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 text-blue-600 hover:underline"
                                            >
                                              <Reply className="w-3 h-3" /> Reply
                                            </button>
                                          )}
                                          <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                      </div>
                                      {m.deletedForEveryone || m.text === 'This message was deleted' ? (
                                        <div className="flex items-center gap-2 py-1 text-slate-400 italic text-xs">
                                          <Ban className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                          <span>This message was deleted by employee</span>
                                        </div>
                                      ) : (
                                        <FormattedReportContent text={m.text} isDark={false} />
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            /* Single Pasted Report Message Body */
                            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 text-xs text-slate-800 w-full min-w-0 break-words [overflow-wrap:anywhere]">
                              {fullText === 'This message was deleted' || isReportDeleted ? (
                                <div className="flex items-center gap-2 py-1 text-slate-400 italic text-xs">
                                  <Ban className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>This message was deleted by employee</span>
                                </div>
                              ) : (
                                <FormattedReportContent text={fullText} isDark={false} />
                              )}
                            </div>
                          )}
                        </div>

                        {/* Bottom Gradient Fade when collapsed */}
                        {!isExpanded && (
                          <div
                            onClick={() => setSelectedModalReport(report)}
                            className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white via-white/85 to-transparent flex items-end justify-center pb-1 cursor-pointer pointer-events-auto"
                          >
                            <span className="text-[11px] font-bold text-blue-600 bg-white/95 px-3 py-0.5 rounded-full shadow-2xs border border-blue-100 flex items-center gap-1 hover:bg-blue-50 transition-colors">
                              <Eye className="w-3 h-3" /> Click to view full report
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Card Bottom Controls: Expand Inline Toggle + Open Modal */}
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => toggleExpand(report.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                              <span>Show Less</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                              <span>Expand Inline</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedModalReport(report)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Open Full Modal</span>
                        </button>
                      </div>

                      {/* Admin Feedback Display if exists */}
                      {report.adminFeedback && messagesList.length <= 1 && (
                        <div className="bg-indigo-50/80 border border-indigo-200/80 rounded-xl p-3 flex items-start gap-2.5">
                          <Award className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-indigo-900">Super Admin Feedback / Acknowledgement</p>
                            <p className="text-xs text-indigo-800 mt-0.5">{report.adminFeedback}</p>
                          </div>
                        </div>
                      )}

                      {/* WhatsApp Style Reply Quote Preview Bar for Admin */}
                      {replyingToPerReport[report.id] && (
                        <div className="flex items-center justify-between px-3 py-1.5 bg-blue-50 border-l-4 border-blue-600 rounded-lg text-xs">
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-blue-900 text-[10px] block">
                              Replying to {replyingToPerReport[report.id].senderName}
                            </span>
                            <span className="text-slate-600 text-[11px] truncate block">
                              {replyingToPerReport[report.id].text}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingToPerReport(prev => {
                                const next = { ...prev };
                                delete next[report.id];
                                return next;
                              });
                            }}
                            className="text-slate-400 hover:text-slate-600 p-1"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Quick Chat Reply Bar Directly on Card */}
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <input
                          type="text"
                          placeholder={
                            replyingToPerReport[report.id]
                              ? `Replying to ${replyingToPerReport[report.id].senderName}...`
                              : `Reply to ${report.userName.split(' ')[0]} (e.g. Great work! Approved)...`
                          }
                          value={replyTexts[report.id] || ''}
                          onChange={(e) => setReplyTexts(prev => ({ ...prev, [report.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleQuickReply(report.id);
                          }}
                          className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 placeholder-slate-400"
                        />
                        <button
                          type="button"
                          disabled={replyingId === report.id || !replyTexts[report.id]?.trim()}
                          onClick={() => handleQuickReply(report.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors shrink-0"
                        >
                          {replyingId === report.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>Reply</span>
                        </button>
                      </div>
                    </div>

                    {/* Footer Info */}
                    <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Submitted at: {new Date(report.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                      <span className="text-slate-500 font-medium">Daily Report Chat Verified</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* PLATFORM ANALYTICS TAB */
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-blue-100 p-2.5 rounded-xl text-blue-600">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Candidates</span>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{stats?.totalCandidates || 0}</p>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-indigo-100 p-2.5 rounded-xl text-indigo-600">
                  <Building2 className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Companies & Clients</span>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{stats?.totalCompanies || 0}</p>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-emerald-100 p-2.5 rounded-xl text-emerald-600">
                  <Briefcase className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Job Openings</span>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{stats?.totalJobs || 0}</p>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-purple-100 p-2.5 rounded-xl text-purple-600">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">System Users</span>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{stats?.totalUsers || 0}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-base font-bold text-slate-800 mb-4">Operations Growth & Pipeline Overview</h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-600">Candidate Pipeline Fill</span>
                  <span className="text-slate-900">{stats?.totalCandidates || 0}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div
                    className="bg-blue-600 h-2.5 rounded-full"
                    style={{ width: `${Math.min((stats?.totalCandidates || 0) * 2, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-600">Corporate Partnerships</span>
                  <span className="text-slate-900">{stats?.totalCompanies || 0}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div
                    className="bg-indigo-600 h-2.5 rounded-full"
                    style={{ width: `${Math.min((stats?.totalCompanies || 0) * 5, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-600">Active Job Postings</span>
                  <span className="text-slate-900">{stats?.totalJobs || 0}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div
                    className="bg-emerald-600 h-2.5 rounded-full"
                    style={{ width: `${Math.min((stats?.totalJobs || 0) * 3, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Super Admin Dedicated Full Report View Modal */}
      {selectedModalReport && (
        <div 
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedModalReport(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-100 bg-slate-50/80">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-sm shrink-0">
                  {selectedModalReport.userName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-bold text-slate-900 truncate">{selectedModalReport.userName}</h2>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {(selectedModalReport.user?.role || 'employee').replace(/_/g, ' ')}
                    </span>
                    {selectedModalReport.user?.designation && (
                      <span className="text-xs text-slate-500 font-medium truncate">
                        • {selectedModalReport.user.designation}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{selectedModalReport.user?.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Copy Report Button */}
                <button
                  type="button"
                  onClick={() => handleCopyReport(selectedModalReport)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs"
                  title="Copy full report text to clipboard"
                >
                  {copiedReportId === selectedModalReport.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700 font-bold">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                {/* Close Modal Button */}
                <button
                  type="button"
                  onClick={() => setSelectedModalReport(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Meta Bar */}
            <div className="px-5 py-2.5 bg-slate-100/70 border-b border-slate-200/60 flex items-center justify-between text-xs flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 text-slate-600 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>Date: <strong>{selectedModalReport.date}</strong></span>
                </span>
                <span className="flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{selectedModalReport.workedHours} hrs logged</span>
                </span>
              </div>
              <div>
                {selectedModalReport.status === 'reviewed' ? (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                    <Check className="w-3 h-3" /> Reviewed by Management
                  </span>
                ) : (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
                    Pending Management Review
                  </span>
                )}
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-blue-600" /> Full Daily Work Report & Deliverables
                </h4>

                {selectedModalReport.messages && selectedModalReport.messages.length > 0 ? (
                  <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    {selectedModalReport.messages.map((m) => {
                      const isMe = m.sender === 'employee';
                      return (
                        <div key={m.id} className={`flex items-start gap-2.5 ${isMe ? 'justify-start' : 'justify-end'}`}>
                          <div
                            className={`max-w-[85%] rounded-xl p-3.5 text-xs shadow-2xs break-words [overflow-wrap:anywhere] ${
                              isMe
                                ? 'bg-white border border-slate-200 text-slate-800'
                                : 'bg-indigo-50 border border-indigo-200 text-indigo-950'
                            }`}
                          >
                            {m.replyTo && (
                              <div className="mb-2 p-1.5 rounded-lg border-l-4 border-blue-500 bg-blue-50/70 text-[10px] overflow-hidden">
                                <div className="flex items-center gap-1 font-bold text-blue-900 uppercase">
                                  <CornerDownRight className="w-3 h-3" />
                                  <span>{m.replyTo.senderName}</span>
                                </div>
                                <p className="truncate italic text-slate-600 mt-0.5">{m.replyTo.text}</p>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-3 text-[10px] text-slate-400 font-semibold mb-1 pb-1 border-b border-slate-100">
                              <span>{m.senderName}</span>
                              <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <FormattedReportContent text={m.text} isDark={false} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-slate-50 p-4 sm:p-5 rounded-xl border border-slate-200 text-xs text-slate-800 break-words [overflow-wrap:anywhere]">
                    <FormattedReportContent
                      text={selectedModalReport.reportText || selectedModalReport.tasksCompleted || selectedModalReport.tasksSummary || 'No report content found.'}
                      isDark={false}
                    />
                  </div>
                )}
              </div>

              {/* Management Feedback */}
              {selectedModalReport.adminFeedback && (
                <div className="bg-indigo-50/90 border border-indigo-200 rounded-xl p-4 flex items-start gap-3">
                  <Award className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-indigo-950">Management Feedback & Notes</p>
                    <p className="text-xs text-indigo-900 leading-relaxed">{selectedModalReport.adminFeedback}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const rep = selectedModalReport;
                  setSelectedModalReport(null);
                  handleOpenReview(rep);
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl transition-colors shadow-2xs"
              >
                <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                <span>{selectedModalReport.adminFeedback ? 'Edit Review & Feedback' : 'Add Review & Feedback'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedModalReport(null)}
                className="w-full sm:w-auto px-5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl shadow-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Super Admin Review Feedback Modal */}
      {reviewingReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                  <Award className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Review Daily Work Report</h3>
                  <p className="text-xs text-slate-500">
                    {reviewingReport.userName} • {reviewingReport.date}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReviewingReport(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-700 max-h-56 overflow-y-auto w-full min-w-0 overflow-hidden break-words [overflow-wrap:anywhere]">
                <span className="font-bold text-slate-900 block mb-1">Employee Report:</span>
                <FormattedReportContent
                  text={reviewingReport.reportText || reviewingReport.tasksCompleted || reviewingReport.tasksSummary || 'No content provided.'}
                  isDark={false}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Management Feedback / Notes / Acknowledgement:
                </label>
                <textarea
                  rows={4}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="e.g. Great progress on candidate reachouts! Focus on scheduled interviews for tomorrow."
                  className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewingReport(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingReview}
                onClick={handleSaveReview}
                className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-colors disabled:opacity-50"
              >
                {submittingReview ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Save Feedback
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
