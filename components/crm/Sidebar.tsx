'use client';

import { useAuth } from '@/context/AuthContext';
import { getWorkspacePath, getUserFeatures, WORKSPACE_DEFAULTS } from '@/lib/crmHierarchy';
import {
  LayoutDashboard, Users, Calendar, CheckSquare, Bell, FileText, Activity,
  Settings, LogOut, ChevronRight, ChevronDown, HelpCircle, Clock, MessageSquare, Video,
  ClipboardList, Star, Crown, Building2, PhoneCall, Briefcase,
  Award, UserCheck, Heart, TestTube2, BarChart3, TrendingUp, Server, FileCheck, ArrowLeft
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

interface OldCrmModule {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
}

const OLD_CRM_MODULES: OldCrmModule[] = [
  { label: 'Overview Dashboard', href: '/dashboard', icon: <LayoutDashboard size={18} /> },
  { label: 'Mega Job Fair Control', href: '/mega-job-fair', icon: <Award size={18} />, badge: 'Live' },
  { label: 'Super Admin Suite', href: '/super-admin', icon: <Crown size={18} />, badge: 'Master' },
  { label: 'Blog & Home CMS', href: '/super-admin?tab=blogs', icon: <FileText size={18} />, badge: 'CMS' },
  { label: 'Candidate Management', href: '/hr-operations-candidates', icon: <Users size={18} /> },
  { label: 'Candidate Registrations', href: '/candidate-registrations', icon: <BarChart3 size={18} /> },
  { label: 'Operations Tracker', href: '/operations-tracker', icon: <Activity size={18} /> },
];

export default function Sidebar({ isOpen, setIsOpen }: { isOpen?: boolean; setIsOpen?: (val: boolean) => void }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [showOldCrm, setShowOldCrm] = useState(true);

  // If no user, show loading or empty sidebar
  if (!user) {
    return <aside className="w-64 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex flex-col h-full border-r border-slate-200 dark:border-slate-800 shrink-0 hidden md:flex"></aside>;
  }

  // Check user role, designation, email
  const r = (user.role || '').toLowerCase();
  const d = (user.designation || '').toLowerCase();
  const e = (user.email || '').toLowerCase();

  // Get dynamic workspace & features based on role/designation
  const workspacePath = getWorkspacePath(user.role, user.designation);
  const workspaceInfo = WORKSPACE_DEFAULTS[workspacePath];
  const workspaceLabel = workspaceInfo?.label ? `${workspaceInfo.label} Workspace` : `${user.role || 'CRM'} Workspace`;
  const features = getUserFeatures(user.role, user.designation);

  // Check if user is tech lead or engineering staff (strictly excluded from Old CRM & Founder suite)
  const isTechLead =
    d.includes('tech lead') ||
    d.includes('technical lead') ||
    r === 'tech_lead' ||
    workspacePath === 'tech';

  // Only true Super Admins and Founders see the Old CRM suite and Founder Hub (strictly NOT tech lead)
  const isSuperAdminOrAdmin = !isTechLead && (
    r.includes('super_admin') ||
    r.includes('founder') ||
    d.includes('founder') ||
    d.includes('director') ||
    e === 'thejobsyncit@gmail.com'
  );

  // Helper to get feature icons
  const getFeatureIcon = (featureName: string) => {
    const f = featureName.toLowerCase();
    if (f.includes('dashboard') || f.includes('overview')) return <LayoutDashboard size={18} />;
    if (f.includes('candidate') || f.includes('student') || f.includes('lead') || f.includes('contact')) return <Users size={18} />;
    if (f.includes('project') || f.includes('sprint') || f.includes('dev') || f.includes('code')) return <Server size={18} />;
    if (f.includes('test') || f.includes('qa') || f.includes('workflow')) return <TestTube2 size={18} />;
    if (f.includes('bug') || f.includes('defect') || f.includes('fix')) return <Activity size={18} />;
    if (f.includes('report') || f.includes('analytics') || f.includes('metrics')) return <BarChart3 size={18} />;
    if (f.includes('call') || f.includes('tele')) return <PhoneCall size={18} />;
    if (f.includes('job') || f.includes('fair') || f.includes('placement')) return <Briefcase size={18} />;
    if (f.includes('calendar') || f.includes('schedule') || f.includes('drive')) return <Calendar size={18} />;
    if (f.includes('ticket') || f.includes('issue') || f.includes('task')) return <CheckSquare size={18} />;
    if (f.includes('follow')) return <MessageSquare size={18} />;
    if (f.includes('meeting')) return <Video size={18} />;
    return <ChevronRight size={18} />;
  };

  // Helper to generate a URL slug
  const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setIsOpen?.(false)}
        />
      )}
      <aside className={`w-[270px] bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex flex-col h-full border-r border-slate-200 dark:border-slate-800 shrink-0 shadow-2xl md:shadow-none z-50 fixed md:relative md:translate-x-0 transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>

        {/* Brand / Logo */}
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2 transition-colors">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <img src="/loooo.jpeg" alt="The JobSync" className="w-9 h-9 rounded-full object-contain shrink-0 ring-1 ring-slate-200 dark:ring-white/10" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">The JobSync</span>
                {isSuperAdminOrAdmin && (
                  <span className="text-[9px] font-extrabold uppercase tracking-wider bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                    <Crown size={10} className="text-amber-500 dark:text-amber-400" /> Admin
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                {user.email}
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">

          {/* Quick Return to Founder All Workspaces when viewing another workspace */}
          {isSuperAdminOrAdmin && !pathname.startsWith('/crm/founder') && (
            <div className="px-3 mb-3">
              <Link
                href="/crm/founder/all-workspaces"
                onClick={() => setIsOpen?.(false)}
                className="flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-purple-100 to-indigo-100 hover:from-purple-200 hover:to-indigo-200 text-purple-800 dark:from-purple-900/60 dark:to-indigo-900/60 dark:text-purple-200 dark:hover:text-white border border-purple-200 dark:border-purple-500/40 hover:border-purple-400 transition-all text-xs font-bold shadow-xs group"
              >
                <span className="flex items-center gap-2">
                  <ArrowLeft size={14} className="text-purple-600 dark:text-purple-300 group-hover:-translate-x-0.5 transition-transform" />
                  Back to All Workspaces
                </span>
                <span className="text-[10px] bg-purple-200 dark:bg-purple-500/30 text-purple-900 dark:text-purple-200 px-1.5 py-0.5 rounded font-extrabold uppercase">
                  Hub
                </span>
              </Link>
            </div>
          )}

          {/* WORKSPACE SPECIFIC MODULES (DYNAMIC) */}
          <div className="px-3 mb-2">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 px-2 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
              {workspaceLabel}
            </p>
            <ul className="space-y-1">
              {features.map((feature, idx) => {
                const href = `/crm/${workspacePath}/${slugify(feature)}`;
                const isActive = pathname.startsWith(href);

                return (
                  <li key={idx}>
                    <Link
                      href={href}
                      onClick={() => setIsOpen?.(false)}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${isActive
                          ? 'bg-blue-50 dark:bg-gradient-to-r dark:from-blue-600/20 dark:to-blue-600/5 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                        }`}
                    >
                      <span className={isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}>
                        {getFeatureIcon(feature)}
                      </span>
                      <span className="text-sm font-medium">{feature}</span>
                    </Link>
                  </li>
                );
              })}

              {features.length === 0 && (
                <li className="px-3 py-2 text-xs text-slate-500 italic">No specific features assigned.</li>
              )}
            </ul>
          </div>

          {/* RECRUITMENT SUITE (FOR SUPER ADMIN / ADMIN) */}
          {isSuperAdminOrAdmin && (
            <div className="px-3 mt-5">
              <button
                type="button"
                onClick={() => setShowOldCrm(!showOldCrm)}
                className="w-full flex items-center justify-between px-2 mb-2 text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 transition-colors uppercase tracking-wider group cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Crown size={13} className="text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform" />
                  Recruitment Suite
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 px-1.5 py-0.5 rounded-full">
                    {OLD_CRM_MODULES.length}
                  </span>
                  {showOldCrm ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
              </button>

              {showOldCrm && (
                <ul className="space-y-1">
                  {OLD_CRM_MODULES.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      (item.href !== '/dashboard' && pathname.startsWith(item.href + '/')) ||
                      (item.href === '/mega-job-fair' && pathname.startsWith('/crm/founder/mega-job-fair'));
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setIsOpen?.(false)}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg transition-all group ${
                            isActive
                              ? 'bg-amber-50 dark:bg-gradient-to-r dark:from-amber-500/20 dark:to-amber-500/5 text-amber-800 dark:text-amber-200 border-l-4 border-amber-500 dark:border-amber-400 shadow-xs font-bold'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className={isActive ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-amber-600 dark:group-hover:text-amber-300 shrink-0'}>
                              {item.icon}
                            </span>
                            <span className="text-sm font-medium truncate">{item.label}</span>
                          </div>
                          {item.badge && (
                            <span className="text-[9px] font-bold uppercase tracking-wider bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 px-1.5 py-0.5 rounded shrink-0">
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* COMMON MODULES (FOR EVERYONE) */}
          <div className="px-3 mt-6">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 px-2 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500"></span>
              Common Modules
            </p>
            <ul className="space-y-1">
              <li>
                <Link
                  href="/crm/common/daily-report"
                  onClick={() => setIsOpen?.(false)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/daily-report')
                      ? 'bg-emerald-50 dark:bg-gradient-to-r dark:from-emerald-600/25 dark:to-emerald-600/10 text-emerald-800 dark:text-emerald-300 border-l-4 border-emerald-600 dark:border-emerald-500 font-bold shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/70 dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileCheck size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-sm font-semibold">Daily Work Report</span>
                  </div>
                  <span className="text-[9px] font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 px-1.5 py-0.5 rounded shrink-0">
                    Daily
                  </span>
                </Link>
              </li>
              <li>
                <Link 
                  href="/crm/common/tasks" 
                  onClick={() => setIsOpen?.(false)} 
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/tasks') 
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <CheckSquare size={18} className={pathname.includes('/common/tasks') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium">Tasks &amp; To-Do</span>
                </Link>
              </li>
              <li>
                <Link 
                  href="/crm/common/calendar" 
                  onClick={() => setIsOpen?.(false)} 
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/calendar') 
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <Calendar size={18} className={pathname.includes('/common/calendar') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium">Universal Calendar</span>
                </Link>
              </li>
              <li>
                <Link 
                  href="/crm/common/documents" 
                  onClick={() => setIsOpen?.(false)} 
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/documents') 
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <FileText size={18} className={pathname.includes('/common/documents') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium">Document Manager</span>
                </Link>
              </li>
              <li>
                <Link 
                  href="/crm/common/activity" 
                  onClick={() => setIsOpen?.(false)} 
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/activity') 
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <Activity size={18} className={pathname.includes('/common/activity') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium">Activity Logs</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* SELF SERVICE */}
          <div className="px-3 mt-6">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 px-2 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500"></span>
              Self Service
            </p>
            <ul className="space-y-1">
              <li>
                <Link 
                  href="/crm/common/my-onboarding" 
                  onClick={() => setIsOpen?.(false)} 
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/my-onboarding') 
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <ClipboardList size={18} className={pathname.includes('/common/my-onboarding') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium">My Onboarding</span>
                </Link>
              </li>
              <li>
                <Link 
                  href="/crm/common/my-reviews" 
                  onClick={() => setIsOpen?.(false)} 
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/my-reviews') 
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <Star size={18} className={pathname.includes('/common/my-reviews') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium">My Reviews</span>
                </Link>
              </li>
              <li>
                <Link 
                  href="/crm/common/attendance" 
                  onClick={() => setIsOpen?.(false)} 
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/attendance') 
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <Clock size={18} className={pathname.includes('/common/attendance') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium">My Attendance</span>
                </Link>
              </li>
              <li>
                <Link 
                  href="/crm/common/helpdesk" 
                  onClick={() => setIsOpen?.(false)} 
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/helpdesk') 
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <HelpCircle size={18} className={pathname.includes('/common/helpdesk') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium">Helpdesk &amp; Leave</span>
                </Link>
              </li>
              <li>
                <Link 
                  href="/crm/common/settings" 
                  onClick={() => setIsOpen?.(false)} 
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                    pathname.includes('/common/settings') 
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-200 border-l-4 border-blue-600 dark:border-blue-500 font-bold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <Settings size={18} className={pathname.includes('/common/settings') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium">Profile Settings</span>
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* Footer / Logout */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2 transition-colors">
          {user?.detectedShiftName && (
            <div className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300 flex items-center justify-between shadow-xs">
              <span className="font-semibold truncate text-blue-600 dark:text-blue-400">{user.detectedShiftName.split('(')[0].trim()}</span>
              <span className="text-[10px] bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-700/50 shrink-0">
                {user.targetWorkHours ?? 7}h Target
              </span>
            </div>
          )}
          <button
            onClick={() => logout(false)}
            className="flex items-center gap-3 w-full px-3 py-2 text-slate-600 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut size={18} />
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>

      </aside>
    </>
  );
}
