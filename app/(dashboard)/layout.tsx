'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import CRMSidebar from '@/components/crm/Sidebar';
import CRMTopbar from '@/components/crm/Topbar';
import DailyChecklistWidget from '@/components/DailyChecklistWidget';
import { NotificationProvider } from '@/context/NotificationContext';
import NotificationSideToast from '@/components/crm/common/NotificationSideToast';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 768) {
        setCollapsed(false); 
      } else if (window.innerWidth <= 1024) {
        setCollapsed(true); 
      } else {
        setCollapsed(false); 
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/crm');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--background)',
      }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  // Seamlessly keep the new CRM layout for super_admin, admin, and thejobsyncit@gmail.com
  const isCrmWorkspaceUser =
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    user?.email?.toLowerCase() === 'thejobsyncit@gmail.com';

  if (isCrmWorkspaceUser) {
    return (
      <NotificationProvider>
        <div className="flex h-screen overflow-hidden font-sans relative" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>
          <CRMSidebar isOpen={mobileOpen} setIsOpen={setMobileOpen} />
          <div className="flex-1 flex flex-col h-screen overflow-hidden w-full">
            <CRMTopbar onMenuClick={() => setMobileOpen(true)} />
            <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>
              <div className="w-full">
                {children}
              </div>
            </main>
          </div>
          <DailyChecklistWidget />
          <NotificationSideToast />
        </div>
      </NotificationProvider>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)' }}>
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <Topbar
        sidebarCollapsed={collapsed}
        onMobileMenuToggle={() => setMobileOpen(!mobileOpen)}
      />
      <main
        className="main-content"
        style={{
          marginLeft: collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)',
          paddingTop: 'var(--topbar-height)',
          transition: 'margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          minHeight: '100vh',
        }}
      >
        <div style={{ padding: '1.5rem' }}>
          {children}
        </div>
      </main>
      <DailyChecklistWidget />
    </div>
  );
}
