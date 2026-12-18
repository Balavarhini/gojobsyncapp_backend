'use client';

import { useState, ReactNode, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { User, Briefcase, Bookmark, MessageSquare, LogOut, Zap, Menu, X, Mic, Award, Globe, Video, Bell, Lock, Check, FileText, Settings, Link as LinkIcon, Ticket, Search } from 'lucide-react';
import Image from 'next/image';
import { checkFeatureAccess } from '@/lib/feature-utils';
import { usePortalTheme } from '@/context/PortalThemeContext';
import { motion, AnimatePresence } from 'framer-motion';

export default function CandidateDashboardLayout({ children }: { children: ReactNode }) {
  const { candidate, logout, isLoading, refreshProfile } = useCandidateAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { isDark } = usePortalTheme();

  useEffect(() => {
    refreshProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

  useEffect(() => {
    if (candidate) {
      fetch(`/api/candidate-auth/messages?candidateAccountId=${candidate.id}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            const count = data.filter((m: any) => !m.isRead && m.sender === 'hr').length;
            setUnreadMessagesCount(count);
          }
        })
        .catch(console.error);
    }
  }, [candidate]);

  useEffect(() => {
    if (pathname === '/careers/messages') {
      setUnreadMessagesCount(0);
    }
  }, [pathname]);

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [lockedFeatureName, setLockedFeatureName] = useState('');
  const [candidatePackages, setCandidatePackages] = useState<any[]>([]);

  useEffect(() => {
    if (showUpgradeModal && candidatePackages.length === 0) {
      fetch('/api/packages')
        .then(r => r.json())
        .then(d => {
          if (Array.isArray(d)) {
            setCandidatePackages(d.filter((p: any) => p.packageType === 'candidate' && p.isActive));
          }
        })
        .catch(console.error);
    }
  }, [showUpgradeModal]);

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', background: isDark ? '#0f172a' : '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 50, height: 50, border: `3px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, borderTopColor: '#00B4D8', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (!candidate) {
    return null;
  }

  const activeSubscriptions = (candidate as any).subscriptions?.filter((s: any) => s.status === 'active' && new Date(s.expiresAt) > new Date()) || [];

  const candAny = candidate as any;
  const hasAiMockInterview =
    candAny.entitlements?.mockInterview ?? checkFeatureAccess(activeSubscriptions, 'ai_mock_interview');
  const hasPortfolio =
    candAny.entitlements?.portfolio ??
    (Boolean(candAny.hasPortfolioPackage) || checkFeatureAccess(activeSubscriptions, 'portfolio'));

  const navItems = [
    { label: 'My Profile', href: '/careers/profile', icon: <User size={20} /> },
    { label: 'Explore Jobs', href: '/careers', icon: <Search size={20} /> },
    { label: 'Mega Job Fair Pass', href: '/careers/mega-job-fair', icon: <Ticket size={20} /> },
    { label: 'Portfolio Links', href: '/careers/portfolio', icon: <LinkIcon size={20} />, locked: !hasPortfolio },
    { label: 'Portfolio Website', href: '/careers/my-website', icon: <Globe size={20} />, locked: !hasPortfolio },
    { label: 'Portfolio Settings', href: '/careers/portfolio-settings', icon: <Settings size={20} />, locked: !hasPortfolio },
    { label: 'Free ATS Resume', href: '/careers/ats-resume', icon: <FileText size={20} /> },
    { label: 'Saved Jobs', href: '/careers/saved-jobs', icon: <Bookmark size={20} /> },
    { label: 'Applications', href: '/careers/my-applications', icon: <Briefcase size={20} /> },
    { label: 'Messages', href: '/careers/messages', icon: <MessageSquare size={20} />, badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined },
    { label: 'AI Mock Interview', href: '/careers/mock-interview', icon: <Mic size={20} />, locked: !hasAiMockInterview },
    { label: 'My Score Reports', href: '/careers/assessment-reports', icon: <Award size={20} /> },
    { label: 'Pricing', href: '#pricing', icon: <Zap size={20} />, isAction: true },
  ];

  return (
    <div style={{ minHeight: '100vh', background: isDark ? 'var(--color-navy-900)' : 'var(--color-page-bg)', color: isDark ? '#f8fafc' : 'var(--color-heading)', fontFamily: "var(--font-source-sans, 'Source Sans 3', sans-serif)", display: 'flex', width: '100%', maxWidth: '100vw', overflowX: 'clip' }}>

      {/* Mobile Top Header */}
      <div className="candidate-mobile-header" style={{
        display: 'none',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 64,
        background: isDark ? 'rgba(15,23,42,0.82)' : 'rgba(255,255,255,0.82)',
        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 1.5rem',
        zIndex: 40,
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        boxShadow: isDark ? '0 1px 0 0 rgba(255,255,255,0.05)' : '0 1px 0 0 rgba(0,0,0,0.03)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Image src="/loooo.jpeg" alt="The jobsync Logo" width={32} height={32} priority={true} style={{ objectFit: 'contain', borderRadius: '50%' }} />
          <span style={{ fontWeight: 800, fontSize: '1.1rem', color: isDark ? 'white' : '#0f172a' }}>The jobsync</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link href="/careers/messages" onClick={() => setUnreadMessagesCount(0)} style={{ position: 'relative', color: isDark ? 'white' : '#0f172a', display: 'flex', alignItems: 'center' }}>
            <Bell size={22} />
            {unreadMessagesCount > 0 && (
              <span style={{ position: 'absolute', top: -4, right: -4, background: '#ef4444', width: 10, height: 10, borderRadius: '50%', border: `2px solid ${isDark ? '#0f172a' : 'white'}` }} />
            )}
          </Link>
          <button onClick={() => setMobileOpen(!mobileOpen)} style={{ background: 'none', border: 'none', color: isDark ? 'white' : '#0f172a', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
            <Menu size={24} />
          </button>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 45 }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`candidate-sidebar ${mobileOpen ? 'open' : ''}`}
        style={{ width: 280, background: isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)', borderRight: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`, position: 'fixed', top: 0, bottom: 0, left: 0, height: '100vh', display: 'flex', flexDirection: 'column', zIndex: 50 }}
      >
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexShrink: 0 }}>
            <Link href="/careers" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
              <Image src="/gojobsync-logo.png" alt="GoJobSync Logo" width={36} height={36} priority={true} style={{ objectFit: 'contain' }} />
              <span style={{ fontWeight: 800, fontSize: '1.25rem', color: isDark ? 'white' : 'var(--color-heading)', letterSpacing: '-0.5px' }}>GoJob<span style={{ color: 'var(--color-primary)' }}>Sync</span></span>
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="candidate-mobile-close"
              style={{ display: 'none', background: 'none', border: 'none', color: isDark ? '#cbd5e1' : '#475569', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {navItems.map(item => {
              const active = pathname === item.href;

              const itemStyle = {
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', borderRadius: 12,
                background: active ? 'var(--color-primary)' : 'transparent',
                color: active ? '#FFFFFF' : (item.locked ? (isDark ? '#64748b' : '#94a3b8') : (isDark ? '#cbd5e1' : 'var(--color-text-body)')),
                fontWeight: active ? 700 : 600,
                fontSize: '0.9rem',
                transition: 'all 0.16s cubic-bezier(0.16, 1, 0.3, 1)', border: `1px solid ${active ? 'var(--color-primary)' : 'transparent'}`,
                opacity: item.locked ? 0.7 : 1,
              };

              const itemInner = (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {item.icon} {item.label} {item.locked && <Lock size={14} className="ml-1 opacity-70" />}
                  </div>
                  {item.badge !== undefined && (
                    <span style={{
                      background: '#ef4444', color: 'white', fontSize: '0.75rem', fontWeight: 700,
                      padding: '2px 8px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      {item.badge}
                    </span>
                  )}
                </>
              );

              if (item.locked) {
                return (
                  <button
                    key={item.href}
                    onClick={() => {
                      setLockedFeatureName(item.label);
                      setShowUpgradeModal(true);
                      setMobileOpen(false);
                    }}
                    style={{ ...itemStyle, width: '100%', textAlign: 'left', cursor: 'pointer', background: 'transparent', outline: 'none' }}
                    className="hover:bg-gray-500/5 hover:text-gray-400"
                  >
                    {itemInner}
                  </button>
                );
              }

              if (item.isAction) {
                return (
                  <button
                    key={item.href}
                    onClick={() => {
                      setLockedFeatureName('Pricing & Upgrades');
                      setShowUpgradeModal(true);
                      setMobileOpen(false);
                    }}
                    style={{ ...itemStyle, width: '100%', textAlign: 'left', cursor: 'pointer', background: 'transparent', outline: 'none' }}
                    className="hover:bg-sky-900/20 hover:text-sky-300"
                  >
                    {itemInner}
                  </button>
                );
              }

              return (
                <Link key={item.href} href={item.href} style={{ textDecoration: 'none' }} onClick={() => {
                  setMobileOpen(false);
                  if (item.href === '/careers/messages') setUnreadMessagesCount(0);
                }}>
                  <div style={itemStyle} className="hover:bg-sky-900/20 hover:text-sky-300">
                    {itemInner}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div style={{ flexShrink: 0, padding: '1.25rem 1.25rem', borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`, background: isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1rem' }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: 'linear-gradient(135deg, #0077B6 0%, #00B4D8 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#ffffff', flexShrink: 0 }}>
              {candidate.name[0].toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: isDark ? 'white' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{candidate.name}</div>
              <div style={{ fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{candidate.email}</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', width: '100%' }}>
            <button
              onClick={() => {
                setLockedFeatureName('Pricing & Upgrades');
                setShowUpgradeModal(true);
                setMobileOpen(false);
              }}
              style={{
                width: '100%',
                height: '42px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0 1rem',
                margin: 0,
                borderRadius: '10px',
                fontSize: '0.875rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                boxSizing: 'border-box',
                outline: 'none',
                background: 'var(--color-accent-tint)',
                color: 'var(--color-accent-tint-text)',
                border: '1px solid var(--color-primary)',
              }}
              className="hover:scale-[1.01] active:scale-[0.98] hover:bg-sky-500/20"
            >
              <Zap size={18} className="flex-shrink-0" />
              <span>Upgrade Plan</span>
            </button>

            <Link
              href="/careers/messages"
              onClick={() => setUnreadMessagesCount(0)}
              style={{
                width: '100%',
                height: '42px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0 1rem',
                margin: 0,
                borderRadius: '10px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                boxSizing: 'border-box',
                textDecoration: 'none',
                background: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
                color: isDark ? '#f8fafc' : '#0f172a',
                border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
                position: 'relative'
              }}
              className="hover:scale-[1.01] active:scale-[0.98] hover:bg-sky-500/10 hover:border-sky-500/30 dark:hover:bg-white/10 dark:hover:border-white/20"
            >
              <Bell size={18} className="flex-shrink-0" />
              <span>Notifications</span>
              {unreadMessagesCount > 0 && (
                <span style={{
                  position: 'absolute', top: 12, right: 12,
                  background: '#ef4444', color: 'white',
                  fontSize: '0.65rem', fontWeight: 800,
                  padding: '2px 6px', borderRadius: 10,
                  lineHeight: 1
                }}>
                  {unreadMessagesCount}
                </span>
              )}
            </Link>

            <button
              onClick={() => { if (logout()) { router.push('/careers'); } }}
              style={{
                width: '100%',
                height: '42px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0 1rem',
                margin: 0,
                borderRadius: '10px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                boxSizing: 'border-box',
                outline: 'none',
                background: 'var(--color-danger)',
                color: '#FFFFFF',
                border: '1px solid var(--color-danger-hover)',
              }}
              className="hover:scale-[1.01] active:scale-[0.98] hover:bg-[var(--color-danger-hover)]"
              title="Sign Out"
            >
              <LogOut size={18} className="flex-shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="candidate-main" style={{ marginLeft: 280, flex: 1, minWidth: 0, width: '100%', maxWidth: '100%', background: isDark ? 'var(--color-navy-900)' : 'var(--color-page-bg)', minHeight: '100vh', position: 'relative', transition: 'margin-left 0.3s ease', overflowX: 'clip' }}>
        {/* Subtle Background Glow */}
        <div className="candidate-bg-glow" style={{ position: 'absolute', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(14,165,233,0.05) 0%, rgba(0,0,0,0) 70%)', top: 0, left: '20%', pointerEvents: 'none' }} />

        <motion.div className="candidate-content-wrap" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }} style={{ padding: '3rem 1.5rem', position: 'relative', zIndex: 1, maxWidth: 1000, margin: '0 auto', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
          {children}
        </motion.div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="candidate-bottom-nav" style={{
        display: 'none',
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: 64,
        background: isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.85)',
        borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
        zIndex: 40,
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        padding: '0 1rem',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        alignItems: 'center',
        justifyContent: 'flex-start',
        overflowX: 'auto',
        gap: '1.5rem',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}>
        {navItems.map(item => {
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} style={{ textDecoration: 'none', flex: '0 0 auto', position: 'relative', minWidth: '4rem' }} onClick={(e) => {
              if (item.locked) {
                e.preventDefault();
                setLockedFeatureName(item.label);
                setShowUpgradeModal(true);
                setMobileOpen(false);
                return;
              }
              setMobileOpen(false);
              if (item.href === '/careers/messages') setUnreadMessagesCount(0);
            }}>
              {item.badge !== undefined && (
                <span style={{
                  position: 'absolute', top: 4, right: '20%', background: '#ef4444', color: 'white',
                  fontSize: '0.65rem', fontWeight: 800, padding: '1px 5px', borderRadius: 10,
                  zIndex: 10
                }}>
                  {item.badge}
                </span>
              )}
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                gap: 3, padding: '0.5rem 0', borderRadius: 10,
                color: active ? '#00B4D8' : (item.locked ? (isDark ? '#475569' : '#94a3b8') : (isDark ? '#64748b' : '#94a3b8')),
                transition: 'all 0.2s', opacity: item.locked ? 0.7 : 1
              }}>
                <span style={{ fontSize: active ? '1.1em' : '1em', transition: 'all 0.2s', position: 'relative' }}>
                  {item.icon}
                  {item.locked && <Lock size={10} style={{ position: 'absolute', bottom: -2, right: -4 }} />}
                </span>
                <span style={{ fontSize: '0.65rem', fontWeight: active ? 700 : 500, letterSpacing: '0.01em' }}>
                  {item.label.replace('My ', '')}
                </span>
                {active && <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#00B4D8' }} />}
              </div>
            </Link>
          );
        })}
      </nav>

      <style>{`
        @media (max-width: 992px) {
          .candidate-sidebar {
            transform: translateX(-100%);
            transition: transform 0.3s ease;
          }
          .candidate-sidebar.open {
            transform: translateX(0);
          }
          .candidate-mobile-header {
            display: flex !important;
          }
          .candidate-mobile-close {
            display: flex !important;
          }
          .candidate-main {
            margin-left: 0 !important;
            padding-top: 64px !important;
            padding-bottom: 120px !important;
            width: 100% !important;
            max-width: 100vw !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
            overflow-x: clip !important;
          }
          .candidate-bg-glow {
            display: none !important;
          }
          .candidate-bottom-nav {
            display: flex !important;
            z-index: 50 !important;
          }
          .candidate-bottom-nav::-webkit-scrollbar {
            display: none;
          }
        }
        @media (max-width: 640px) {
          .candidate-main .candidate-content-wrap {
            padding: 1rem !important;
          }
        }
        @media (max-width: 400px) {
          .candidate-main .candidate-content-wrap {
            padding: 0.75rem !important;
          }
        }
      
        @media print {
          .candidate-sidebar,
          .candidate-mobile-header,
          .candidate-bottom-nav,
          .no-print {
            display: none !important;
          }
          .candidate-main {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            background: white !important;
          }
          body, html {
            background: white !important;
            color: black !important;
          }
        }
      `}</style>

      {/* Upgrade Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowUpgradeModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-br from-[#2563EB]/10 to-[#60A5FA]/10 dark:from-[#2563EB]/15 dark:to-[#60A5FA]/15 pointer-events-none" />

              <button onClick={() => setShowUpgradeModal(false)} className="absolute top-4 right-4 p-2 rounded-full bg-white/50 dark:bg-black/20 hover:bg-white dark:hover:bg-black/40 backdrop-blur-md transition-colors z-10 text-slate-500 dark:text-slate-400">
                <X size={20} />
              </button>

              <div className="relative p-8 pt-12 flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-[#2563EB] to-[#60A5FA] rounded-2xl flex items-center justify-center text-white mb-6 shadow-xl shadow-[#2563EB]/30 transform -rotate-3 hover:rotate-0 transition-transform duration-300">
                  <Lock size={32} />
                </div>

                <h3 className="text-2xl font-black text-slate-900 dark:text-[#F8FAFC] mb-3">Feature Locked</h3>
                <p className="text-slate-600 dark:text-slate-300 font-medium mb-8">
                  The <span className="font-bold text-slate-900 dark:text-[#F8FAFC]">{lockedFeatureName}</span> feature is locked. Please upgrade your package to gain access to this premium feature.
                </p>

                <div className="flex flex-col gap-3 w-full">
                  <div className="w-full text-left grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[60vh] overflow-y-auto pr-2 mb-4 custom-scrollbar">
                    {candidatePackages.length > 0 ? candidatePackages.map(pkg => {
                      let features: string[] = [];
                      try { features = JSON.parse(pkg.features || '[]'); } catch { features = []; }
                      return (
                        <div key={pkg.id} className="p-6 border border-[#2563EB]/15 dark:border-[#2563EB]/20 rounded-3xl bg-gradient-to-b from-[#2563EB]/[0.03] to-transparent dark:from-[#2563EB]/10 hover:border-[#60A5FA]/50 hover:shadow-[0_8px_30px_rgba(0,119,182,0.12)] transition-all duration-300 flex flex-col h-full hover:-translate-y-1 relative overflow-hidden group">
                          <div className="absolute top-0 right-0 w-32 h-32 bg-[#60A5FA]/10 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-150 duration-700 pointer-events-none" />
                          <h4 className="font-bold text-lg text-slate-900 dark:text-[#F8FAFC] relative z-10">{pkg.name}</h4>
                          <p className="text-3xl font-black text-[#2563EB] dark:text-[#60A5FA] mb-4 relative z-10">₹{pkg.price}</p>
                          <ul className="text-sm space-y-2 mb-5 flex-1 text-slate-600 dark:text-slate-300">
                            {pkg.candidateViews > 0 && (
                              <li className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} />{pkg.candidateViews} Company Contacts</li>
                            )}
                            {features.map((f, i) => {
                              if (f.startsWith("__FOCUS__:txt")) return null;
                              if (f.startsWith("__FOCUS__:dynamic_resume") || f.startsWith("__FEAT__:dynamic_resume")) return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} /><span className="font-semibold text-slate-800 dark:text-slate-200">Dynamic Resume Builder</span></li>;
                              if (f.startsWith("__FOCUS__:portfolio") || f.startsWith("__FEAT__:portfolio")) return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} /><span className="font-semibold text-slate-800 dark:text-slate-200">Portfolio Generator</span></li>;
                              if (f.startsWith("__FOCUS__:ai_mock_interview") || f.startsWith("__FEAT__:ai_mock_interview")) return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} /><span className="font-semibold text-slate-800 dark:text-slate-200">AI Mock Interview</span></li>;
                              if (f.startsWith("__FOCUS__:all")) return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} /><span className="font-semibold text-slate-800 dark:text-slate-200">Full Bundle</span></li>;
                              if (f.startsWith("__FOCUS__:general") || f.startsWith("__FEAT__:")) return null;
                              return <li key={i} className="flex items-start gap-2"><Check className="text-green-500 mt-0.5 shrink-0" size={16} />{f}</li>;
                            })}
                          </ul>
                          <button onClick={() => { setShowUpgradeModal(false); router.push(`/careers/checkout?packageId=${pkg.id}&plan=${encodeURIComponent(pkg.name)}&amount=${pkg.price}`); }} className="relative z-10 w-full py-3 bg-gradient-to-r from-[#2563EB] to-[#60A5FA] hover:shadow-lg hover:shadow-[#2563EB]/30 text-white font-bold rounded-xl transition-all duration-300 hover:-translate-y-0.5">
                            Buy
                          </button>
                        </div>
                      );
                    }) : (
                      <div className="text-center py-4 text-slate-500">Loading packages...</div>
                    )}
                  </div>
                  <button onClick={() => setShowUpgradeModal(false)} className="w-full py-3.5 px-6 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-[15px] hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
