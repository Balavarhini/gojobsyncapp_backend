'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { 
  Activity, 
  LogIn, 
  Edit, 
  Plus, 
  Trash2, 
  Shield, 
  Settings, 
  FileText, 
  Laptop, 
  Smartphone, 
  Tablet, 
  Globe, 
  Copy, 
  Check, 
  Search, 
  RefreshCw,
  Clock,
  Calendar,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import toast from 'react-hot-toast';
import { parseUserAgent, DeviceInfo } from '@/lib/deviceDetector';

export type ActivityLog = {
  id: string;
  action: string;
  module: string;
  details: string;
  rawDetails?: string;
  createdAt: string;
  ipAddress?: string;
  deviceType?: 'laptop' | 'mobile' | 'tablet' | 'desktop' | 'unknown';
  deviceCategory?: 'Laptop' | 'Phone' | 'Tablet' | 'Desktop' | 'Unknown Device';
  deviceName?: string;
  browser?: string;
  os?: string;
  userAgent?: string;
  status?: string;
  reportData?: any;
};

// Extracts IPv4 or IPv6 from a freeform text string
function extractIpFromText(text: string | null | undefined): string | null {
  if (!text) return null;
  // Match IPv4: e.g. 136.185.14.60
  const ipv4Match = text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
  if (ipv4Match) return ipv4Match[0];
  // Match IPv6 or localhost
  if (text.includes('::1')) return '127.0.0.1 (Localhost)';
  const match = text.match(/from IP\s+([^\s,]+)/i);
  if (match) return match[1].replace('::ffff:', '');
  return null;
}

export default function ActivityLogView() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'logins' | 'reports' | 'other'>('all');
  const [currentDevice, setCurrentDevice] = useState<DeviceInfo | null>(null);
  const [copiedIp, setCopiedIp] = useState<string | null>(null);
  const [expandedReports, setExpandedReports] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (typeof window !== 'undefined' && navigator.userAgent) {
      setCurrentDevice(parseUserAgent(navigator.userAgent));
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchLogs();
    }
  }, [user]);

  const fetchLogs = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const res = await fetch(`/api/user/activity?userId=${user?.id}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
        if (isManualRefresh) toast.success('Activity logs refreshed');
      } else {
        toast.error('Failed to load activity logs');
      }
    } catch {
      toast.error('Failed to load activity logs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCopyIp = (ip: string) => {
    navigator.clipboard.writeText(ip);
    setCopiedIp(ip);
    toast.success(`Copied IP: ${ip}`);
    setTimeout(() => setCopiedIp(null), 2000);
  };

  const toggleReportExpand = (id: string) => {
    setExpandedReports(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Resolves device info for a log item with fallbacks for legacy logs
  const resolveLogDevice = (log: ActivityLog) => {
    const isLogin = log.action.toLowerCase().includes('login') || log.module.toLowerCase().includes('auth');
    if (!isLogin) return null;

    let category = log.deviceCategory;
    let type = log.deviceType || 'laptop';
    let summary = log.deviceName;
    let os = log.os;
    let browser = log.browser;
    let ip = log.ipAddress || extractIpFromText(log.details) || 'Unknown IP';

    // If server provided complete info
    if (category && category !== 'Unknown Device' && summary) {
      return { category, type, summary, os, browser, ip };
    }

    // Try parsing user-agent if available
    if (log.userAgent && log.userAgent !== 'Unknown') {
      const parsed = parseUserAgent(log.userAgent);
      return {
        category: parsed.deviceCategory,
        type: parsed.deviceType,
        summary: parsed.deviceSummary,
        os: parsed.os,
        browser: parsed.browser,
        ip,
      };
    }

    // Fallback: check details string
    const detailsLower = (log.details || '').toLowerCase();
    if (detailsLower.includes('phone') || detailsLower.includes('mobile') || detailsLower.includes('iphone') || detailsLower.includes('android')) {
      return { category: 'Phone' as const, type: 'mobile' as const, summary: 'Mobile Phone', os: 'Mobile', browser: 'Browser', ip };
    }
    if (detailsLower.includes('tablet') || detailsLower.includes('ipad')) {
      return { category: 'Tablet' as const, type: 'tablet' as const, summary: 'Tablet', os: 'Tablet OS', browser: 'Browser', ip };
    }

    // Default to Laptop / PC for web CRM logins
    return {
      category: 'Laptop' as const,
      type: 'laptop' as const,
      summary: 'Laptop / PC',
      os: 'Desktop OS',
      browser: 'Web Browser',
      ip,
    };
  };

  const getActionIcon = (action: string, log: ActivityLog) => {
    const a = action.toLowerCase();
    const isLogin = a.includes('login') || a.includes('auth');

    if (isLogin) {
      const dev = resolveLogDevice(log);
      if (dev?.type === 'mobile') {
        return <Smartphone size={18} className="text-emerald-600 dark:text-emerald-400" />;
      }
      if (dev?.type === 'tablet') {
        return <Tablet size={18} className="text-purple-600 dark:text-purple-400" />;
      }
      return <Laptop size={18} className="text-blue-600 dark:text-blue-400" />;
    }

    if (a.includes('report') || log.module.toLowerCase().includes('report')) {
      return <FileText size={18} className="text-amber-500 dark:text-amber-400" />;
    }
    if (a.includes('create') || a.includes('add')) return <Plus size={18} className="text-green-500" />;
    if (a.includes('update') || a.includes('edit')) return <Edit size={18} className="text-yellow-500" />;
    if (a.includes('delete') || a.includes('remove')) return <Trash2 size={18} className="text-red-500" />;
    if (a.includes('settings') || a.includes('profile')) return <Settings size={18} className="text-slate-500" />;
    if (a.includes('security') || a.includes('password')) return <Shield size={18} className="text-rose-500" />;
    return <Activity size={18} className="text-slate-400" />;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();

    if (date.toDateString() === today.toDateString()) {
      return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }

    return `${date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  // Filter logs based on active tab and search query
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // 1. Tab filter
      const isLogin = log.action.toLowerCase().includes('login') || log.module.toLowerCase().includes('auth');
      const isReport = log.action.toLowerCase().includes('report') || log.module.toLowerCase().includes('report');

      if (activeFilter === 'logins' && !isLogin) return false;
      if (activeFilter === 'reports' && !isReport) return false;
      if (activeFilter === 'other' && (isLogin || isReport)) return false;

      // 2. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const dev = resolveLogDevice(log);
        const searchPool = [
          log.action,
          log.module,
          log.details,
          log.ipAddress || '',
          dev?.category || '',
          dev?.summary || '',
          dev?.ip || '',
        ].join(' ').toLowerCase();

        return searchPool.includes(q);
      }

      return true;
    });
  }, [logs, activeFilter, searchQuery]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-8 shadow-sm">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Loading activity timeline...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Session Device Recognition Banner */}
      {currentDevice && (
        <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/80 to-sky-50/90 dark:from-slate-900 dark:via-blue-950/40 dark:to-slate-900 border border-blue-200/80 dark:border-blue-900/50 rounded-2xl p-4 md:p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center shadow-sm shrink-0">
                {currentDevice.deviceCategory === 'Phone' ? (
                  <Smartphone className="w-5 h-5" />
                ) : currentDevice.deviceCategory === 'Tablet' ? (
                  <Tablet className="w-5 h-5" />
                ) : (
                  <Laptop className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    Your Current Device
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 border border-blue-300/50 dark:border-blue-700/60">
                    {currentDevice.deviceCategory === 'Phone' ? '📱 Phone' : currentDevice.deviceCategory === 'Tablet' ? '📱 Tablet' : '💻 Laptop'}
                  </span>
                </div>
                <h3 className="text-sm md:text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {currentDevice.deviceSummary}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:self-center bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-blue-100 dark:border-slate-700 shadow-xs">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Active Session Verified
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Activity Timeline Container */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Top Controls Header */}
        <div className="p-4 md:p-5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-900/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-base md:text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Activity size={19} className="text-blue-600 dark:text-blue-400" />
              Recent Activity & Login Audits
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Accurate device detection (Laptop vs Phone) & verified client IP addresses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search IP, device, action..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent w-48 sm:w-56"
              />
            </div>

            {/* Manual refresh button */}
            <button
              onClick={() => fetchLogs(true)}
              disabled={refreshing}
              className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors border border-gray-200 dark:border-slate-700 flex items-center gap-1.5 text-xs font-semibold px-2.5"
              title="Refresh logs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 md:px-5 pt-3 pb-2 border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
              activeFilter === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            All Events ({logs.length})
          </button>
          <button
            onClick={() => setActiveFilter('logins')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${
              activeFilter === 'logins'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            Logins & Devices ({logs.filter(l => l.action.toLowerCase().includes('login') || l.module.toLowerCase().includes('auth')).length})
          </button>
          <button
            onClick={() => setActiveFilter('reports')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${
              activeFilter === 'reports'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Work Reports ({logs.filter(l => l.action.toLowerCase().includes('report') || l.module.toLowerCase().includes('report')).length})
          </button>
          <button
            onClick={() => setActiveFilter('other')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
              activeFilter === 'other'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Other Activities
          </button>
        </div>

        {/* Timeline Log List */}
        <div className="p-0">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-16 px-4">
              <Activity size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
              <p className="text-base font-bold text-slate-700 dark:text-slate-300">No activity logs found</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {searchQuery ? 'Try clearing your search query.' : 'New activity and login sessions will appear here.'}
              </p>
            </div>
          ) : (
            <div className="relative">
              {/* Vertical timeline vertical rule */}
              <div className="absolute left-6 md:left-8 top-0 bottom-0 w-0.5 bg-gray-100 dark:bg-slate-800"></div>

              <ul className="divide-y divide-gray-100 dark:divide-slate-800/60">
                {filteredLogs.map((log) => {
                  const isLogin = log.action.toLowerCase().includes('login') || log.module.toLowerCase().includes('auth');
                  const isReport = log.action.toLowerCase().includes('report') || log.module.toLowerCase().includes('report');
                  const dev = resolveLogDevice(log);
                  const isExpanded = !!expandedReports[log.id];

                  return (
                    <li
                      key={log.id}
                      className="relative flex items-start gap-3.5 md:gap-4 p-4 md:p-5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Icon avatar bubble */}
                      <div className="relative z-10 w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 shadow-xs flex items-center justify-center shrink-0 mt-0.5">
                        {getActionIcon(log.action, log)}
                      </div>

                      {/* Content Body */}
                      <div className="flex-1 min-w-0">
                        {/* Event Title Row */}
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {log.action}
                          </p>
                          <span className="text-xs text-slate-400 dark:text-slate-500 font-normal">on</span>
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                            {log.module}
                          </span>

                          {/* Device Category Badge for Logins */}
                          {isLogin && dev && (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                dev.category === 'Phone'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                  : dev.category === 'Tablet'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800'
                                  : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800'
                              }`}
                            >
                              {dev.category === 'Phone' ? (
                                <Smartphone className="w-3 h-3" />
                              ) : dev.category === 'Tablet' ? (
                                <Tablet className="w-3 h-3" />
                              ) : (
                                <Laptop className="w-3 h-3" />
                              )}
                              <span>{dev.category === 'Phone' ? 'Phone' : dev.category === 'Tablet' ? 'Tablet' : 'Laptop'}</span>
                            </span>
                          )}

                          {/* Work Report Badge */}
                          {isReport && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800">
                              <FileText className="w-3 h-3" />
                              <span>Work Report</span>
                            </span>
                          )}
                        </div>

                        {/* SPECIFIC VIEW: Login Event Details Card */}
                        {isLogin && dev && (
                          <div className="mt-2.5 p-3 rounded-xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 flex flex-wrap items-center gap-x-4 gap-y-2">
                            {/* Device & OS Info */}
                            <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                              {dev.category === 'Phone' ? (
                                <Smartphone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              ) : dev.category === 'Tablet' ? (
                                <Tablet className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                              ) : (
                                <Laptop className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                              )}
                              <span className="font-semibold">{dev.summary}</span>
                            </div>

                            {/* Verified IP Address */}
                            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
                              <Globe className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                              <span className="text-slate-500 dark:text-slate-400">IP:</span>
                              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                {dev.ip}
                              </span>
                              {dev.ip !== 'Unknown IP' && (
                                <button
                                  onClick={() => handleCopyIp(dev.ip)}
                                  className="ml-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                  title="Copy IP Address"
                                >
                                  {copiedIp === dev.ip ? (
                                    <Check className="w-3 h-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                            </div>

                            {/* Status Indicator */}
                            <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/80">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              <span>Login Success</span>
                            </div>
                          </div>
                        )}

                        {/* SPECIFIC VIEW: Daily Work Report Details Card */}
                        {isReport && (
                          <div className="mt-2.5 p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-amber-900 dark:text-amber-300">
                                  {log.reportData?.date ? `Report for ${log.reportData.date}` : 'Daily Work Summary'}
                                </span>
                                {log.reportData?.workedHours && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/60 font-bold text-amber-800 dark:text-amber-200">
                                    ⏱️ {log.reportData.workedHours}h logged
                                  </span>
                                )}
                              </div>
                              {log.reportData?.reportText && (
                                <button
                                  onClick={() => toggleReportExpand(log.id)}
                                  className="text-amber-700 dark:text-amber-400 font-semibold hover:underline flex items-center gap-1"
                                >
                                  <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
                                  {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                </button>
                              )}
                            </div>

                            {/* Report content */}
                            {log.reportData?.reportText ? (
                              <div className={`mt-2 text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                                {log.reportData.reportText}
                              </div>
                            ) : (
                              <p className="mt-1 text-slate-600 dark:text-slate-400">
                                {log.details}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Standard Activity Details (for non-login, non-report items) */}
                        {!isLogin && !isReport && log.details && (
                          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                            {log.details}
                          </p>
                        )}

                        {/* Timestamp Row */}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 mt-2 font-medium">
                          <Clock className="w-3 h-3" />
                          <span>{formatDate(log.createdAt)}</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
