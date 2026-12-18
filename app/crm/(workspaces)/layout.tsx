'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Sidebar from '@/components/crm/Sidebar';
import Topbar from '@/components/crm/Topbar';
import { useAuth } from '@/context/AuthContext';
import { NotificationProvider } from '@/context/NotificationContext';
import NotificationSideToast from '@/components/crm/common/NotificationSideToast';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Crown } from 'lucide-react';

function FounderWorkspaceReturnBar({
  pathname,
  user,
}: {
  pathname: string;
  user: any;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isFromFounder, setIsFromFounder] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const fromParam = searchParams?.get('from') === 'all-workspaces';
      const fromStorage = sessionStorage.getItem('fromFounderWorkspaces') === 'true';
      if (fromParam || fromStorage) {
        setIsFromFounder(true);
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (pathname.startsWith('/crm/founder') && typeof window !== 'undefined') {
      sessionStorage.removeItem('fromFounderWorkspaces');
      setIsFromFounder(false);
    }
  }, [pathname]);

  const userRole = (user?.role || '').toLowerCase();
  const userDesig = (user?.designation || '').toLowerCase();
  const userEmail = (user?.email || '').toLowerCase();

  const isTechLead =
    userDesig.includes('tech lead') ||
    userDesig.includes('technical lead') ||
    userRole === 'tech_lead';

  const isFounderOrAdmin = !isTechLead && (
    userRole.includes('super_admin') ||
    userRole.includes('founder') ||
    userDesig.includes('founder') ||
    userDesig.includes('director') ||
    userEmail === 'thejobsyncit@gmail.com'
  );

  const shouldShowBack = (isFromFounder || isFounderOrAdmin) && !pathname.startsWith('/crm/founder') && !isTechLead;

  if (!shouldShowBack) return null;

  const handleReturn = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('fromFounderWorkspaces');
    }
    router.push('/crm/founder/all-workspaces');
  };

  const getDepartmentName = (path: string) => {
    if (path.includes('/crm/hr')) return 'Human Resources (HR)';
    if (path.includes('/crm/recruitment')) return 'Talent Acquisition & Sourcing';
    if (path.includes('/crm/sales')) return 'Business Development & Sales';
    if (path.includes('/crm/tech')) return 'Technology & Development';
    if (path.includes('/crm/marketing')) return 'Marketing & Creative Studio';
    if (path.includes('/crm/campus')) return 'Campus & Mega Job Fair';
    if (path.includes('/crm/support')) return 'Support & Portal Operations';
    if (path.includes('/crm/common')) return 'Common CRM Modules';
    return 'Department Workspace';
  };

  return (
    <>
      {/* In-Page Top Return Banner */}
      <div className="mb-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-purple-500/40 text-slate-800 dark:text-white p-3.5 sm:p-4 rounded-2xl shadow-sm dark:shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200 transition-colors">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleReturn}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-95 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>← Back to All Workspaces</span>
          </button>
          <div className="text-xs text-slate-600 dark:text-slate-300 min-w-0">
            <span className="font-semibold text-slate-900 dark:text-white">Founder Preview:</span> Viewing{' '}
            <strong className="text-purple-600 dark:text-purple-300 font-bold">{getDepartmentName(pathname)}</strong>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReturn}
          className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 self-end sm:self-auto transition-colors font-medium cursor-pointer"
        >
          <span>Return to Hub</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Floating Action Return Pill on Bottom Right */}
      <button
        type="button"
        onClick={handleReturn}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-slate-900 via-indigo-900 to-purple-900 hover:from-slate-800 hover:to-purple-800 text-white font-bold text-xs rounded-full shadow-2xl border border-purple-500/40 transition-all hover:scale-105 active:scale-95 cursor-pointer backdrop-blur-xs group"
        title="Click to return to Founder All Workspaces"
      >
        <ArrowLeft className="w-4 h-4 text-purple-300 group-hover:-translate-x-0.5 transition-transform" />
        <span>Back to Workspaces</span>
      </button>
    </>
  );
}

export default function CRMWorkspacesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Protect the route
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const redirectTarget = pathname ? `/crm?redirect=${encodeURIComponent(pathname)}` : '/crm';
      router.replace(redirectTarget);
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B0F19]">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <NotificationProvider>
      <div className="flex h-screen overflow-hidden font-sans relative bg-slate-100/70 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
        <div className="flex-1 flex flex-col h-screen overflow-hidden w-full">
          <Topbar onMenuClick={() => setSidebarOpen(true)} />

          <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-slate-100/70 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 transition-colors duration-200">
            <div className="w-full">
              <Suspense fallback={null}>
                <FounderWorkspaceReturnBar pathname={pathname} user={user} />
              </Suspense>
              {children}
            </div>
          </main>
        </div>
        <NotificationSideToast />
      </div>
    </NotificationProvider>
  );
}
