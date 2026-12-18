'use client';

import { useAuth } from '@/context/AuthContext';
import { Bell, Search, User as UserIcon, Menu, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { applyGlobalTheme } from '@/lib/theme';
import { useNotifications } from '@/context/NotificationContext';

export default function Topbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const pathname = usePathname();

  useEffect(() => {
    applyGlobalTheme('light');
  }, []);

  const r = (user?.role || '').toLowerCase();
  const d = (user?.designation || '').toLowerCase();
  const e = (user?.email || '').toLowerCase();

  const isTechLead =
    d.includes('tech lead') ||
    d.includes('technical lead') ||
    r === 'tech_lead';

  const isFounderOrAdmin = !isTechLead && (
    r.includes('super_admin') ||
    r.includes('founder') ||
    d.includes('founder') ||
    d.includes('director') ||
    e === 'thejobsyncit@gmail.com'
  );

  const isOutsideFounder = isFounderOrAdmin && !pathname.startsWith('/crm/founder');

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950 backdrop-blur-md flex items-center justify-between px-4 md:px-6 shrink-0 z-10 sticky top-0 text-slate-800 dark:text-slate-200 transition-colors duration-200">
      <div className="flex-1 flex items-center gap-2 md:gap-4">
        {/* Mobile menu toggle */}
        <button 
          onClick={onMenuClick}
          className="p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-900 rounded-lg md:hidden transition-colors"
          title="Open Menu"
        >
          <Menu size={22} />
        </button>
        
        {/* Back to All Workspaces button for Founder/SuperAdmin */}
        {isOutsideFounder && (
          <Link
            href="/crm/founder/all-workspaces"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-purple-100 to-indigo-100 hover:from-purple-200 hover:to-indigo-200 text-purple-800 hover:text-purple-950 border border-purple-300/60 dark:from-purple-900/60 dark:to-indigo-900/60 dark:hover:from-purple-800 dark:hover:to-indigo-800 dark:text-purple-200 dark:hover:text-white dark:border-purple-500/40 rounded-xl text-xs font-bold transition-all shadow-xs shrink-0"
            title="Return to Founder All Workspaces"
          >
            <ArrowLeft size={13} className="text-purple-600 dark:text-purple-300" />
            <span className="hidden sm:inline">Back to All Workspaces</span>
            <span className="sm:hidden">Workspaces</span>
          </Link>
        )}

        {/* Search Bar Placeholder */}
        <div className="relative w-full max-w-md hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="Search candidates, requirements, leads..." 
            className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications */}
        <Link 
          href="/crm/common/notifications" 
          className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-900 rounded-full transition-colors"
          title={unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'Notifications'}
        >
          <Bell size={20} className={unreadCount > 0 ? 'text-blue-600 dark:text-blue-400' : ''} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] bg-rose-600 text-white rounded-full text-[10px] font-extrabold flex items-center justify-center px-1 border-2 border-white dark:border-slate-950 shadow-xs animate-in zoom-in-75">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>
        
        {/* User Profile Menu */}
        <div className="flex items-center gap-3 pl-4 border-l border-slate-200 dark:border-slate-800">
          <div className="hidden md:flex flex-col items-end text-sm">
            <span className="font-semibold text-slate-800 dark:text-slate-200 leading-tight">{user?.name || user?.email || 'User'}</span>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-medium capitalize">{user?.designation || user?.role || 'Staff'}</span>
          </div>
          <Link 
            href="/crm/common/settings" 
            className="w-9 h-9 rounded-full bg-blue-600/10 dark:bg-blue-600/20 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold overflow-hidden border border-blue-200 dark:border-blue-500/30 hover:border-blue-400 transition-all"
            title="Profile Settings"
          >
            {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon size={18} />}
          </Link>
        </div>
      </div>
    </header>
  );
}
