'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { User, LogIn, Menu, X, ChevronDown, LogOut } from 'lucide-react';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { useEmployerAuth } from '@/context/EmployerAuthContext';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import HomeJobFairBanner from '@/app/components/HomeJobFairBanner';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const isActive = (path: string) => pathname === path;

  const [mounted, setMounted] = useState(false);

  const { candidate, logout: candidateLogout } = useCandidateAuth();
  const { employer, logout: employerLogout } = useEmployerAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  let loggedInUser: { name: string; role: string; profileUrl: string; logout: () => void } | null = null;
  if (candidate) {
    loggedInUser = { name: candidate.name, role: 'Candidate', profileUrl: '/careers', logout: candidateLogout };
  } else if (employer) {
    loggedInUser = { name: employer.companyName || employer.contactPerson, role: 'Employer', profileUrl: '/employer/dashboard', logout: employerLogout };
  }

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/about', label: 'About Us' },
    { href: '/companies', label: 'Companies' },
    { href: '/plans', label: 'Explore Plans' },
    { href: '/careers', label: 'Job Seekers' },
    { href: '/contact', label: 'Contact Us' },
  ];

  return (
    <>
      {/* Mobile Menu Backdrop */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[95]"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <motion.nav
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        className={`fixed w-full top-0 z-[100] transition-all duration-300 ${scrolled || isOpen
          ? 'bg-white shadow-[0_4px_20px_rgba(15,23,42,0.08)] border-b border-slate-200'
          : 'bg-white/95 border-b border-transparent'
          }`}
      >
        <HomeJobFairBanner />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">

            {/* Logo */}
            <Link href="/" className="flex-shrink-0 flex items-center gap-3 group">
              <img
                src="/gojobsync-logo.png"
                alt="GoJobSync Logo"
                width="40"
                height="40"
                className="h-10 w-auto object-contain"
              />
              <span className="font-black text-2xl tracking-tight text-[var(--color-heading)]">
                GoJob<span className="text-[var(--color-primary)]">Sync</span>
              </span>
            </Link>

            {/* Desktop Nav Links */}
            <div className="hidden lg:flex items-center space-x-1 bg-[var(--color-track-bg)] p-1 rounded-2xl border border-[var(--color-border)]">
              {navLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={`relative px-4 py-2 rounded-xl font-semibold text-[15px] transition-all duration-200 ${isActive(href)
                    ? 'bg-[var(--color-primary)] text-white shadow-sm'
                    : 'text-[var(--color-text-body)] hover:text-[var(--color-primary-hover)] hover:bg-white/80'
                    }`}
                >
                  {label}
                </Link>
              ))}
            </div>

            {/* Desktop Buttons */}
            <div className="hidden md:flex items-center space-x-3">
              {mounted && loggedInUser ? (
                <div className="relative">
                  <button onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-2 px-4 py-2 border border-[#2563EB]/30 bg-white rounded-xl hover:bg-[#2563EB]/10 transition-colors">
                    <User size={16} className="text-[#2563EB] dark:text-[#60A5FA]" />
                    <span className="font-semibold text-sm text-slate-800 dark:text-[#F8FAFC] max-w-[120px] truncate">{loggedInUser.name}</span>
                    <ChevronDown size={14} className="text-slate-500" />
                  </button>
                  <AnimatePresence>
                    {profileOpen && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-[200]">
                        <Link href={loggedInUser.profileUrl} className="flex items-center gap-2 px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors" onClick={() => setProfileOpen(false)}>
                          <User size={16} />
                          My Profile
                        </Link>
                        <button onClick={() => { setProfileOpen(false); loggedInUser?.logout(); }} className="flex w-full items-center gap-2 px-4 py-3 text-sm font-semibold text-[var(--color-danger)] hover:bg-red-50 hover:text-[var(--color-danger-hover)] transition-colors">
                          <LogOut size={16} />
                          Log Out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="flex items-center gap-2 px-5 py-2.5 border border-slate-200 dark:border-white/10 text-[#4F46E5] dark:text-white rounded-xl font-semibold text-sm hover:bg-[#4F46E5]/10 dark:hover:bg-white/5 transition-all duration-300"
                  >
                    <User size={16} strokeWidth={2.5} />
                    Register
                  </Link>
                  <Link
                    href="/login"
                    className="relative flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white overflow-hidden shadow-[0_0_20px_rgba(99,102,241,0.35)] hover:shadow-[0_0_30px_rgba(99,102,241,0.55)] transition-all duration-300 group"
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#4F46E5]" />
                    <span className="absolute inset-0 bg-gradient-to-r from-[#6366F1] to-[#4F46E5] opacity-0 group-hover:opacity-100 transition-opacity duration-400" />
                    <LogIn size={16} strokeWidth={2.5} className="relative" />
                    <span className="relative">Sign In</span>
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Controls */}
            <div className="lg:hidden flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white transition-colors p-2 cursor-pointer"
                aria-label={isOpen ? 'Close menu' : 'Open menu'}
              >
                {isOpen ? <X size={26} /> : <Menu size={26} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu Drawer (rendered inside fixed nav below banner + topbar so it never overlaps navbar or lets background interfere) */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden w-full bg-white border-t border-slate-200 px-5 py-6 space-y-2 shadow-[0_16px_40px_rgba(15,23,42,0.16)] max-h-[calc(100dvh-7.5rem)] overflow-y-auto"
            >
              {navLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setIsOpen(false)}
                  className={`block px-4 py-3 rounded-xl font-semibold text-[15px] transition-all duration-200 ${isActive(href)
                    ? 'bg-[#4F46E5]/10 dark:bg-[#161626] text-[#4F46E5] dark:text-white border border-[#4F46E5]/20 dark:border-white/10'
                    : 'text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  {label}
                </Link>
              ))}
              <div className="pt-4 border-t border-slate-200 dark:border-[#2563EB]/20 flex flex-col space-y-3">
                {mounted && loggedInUser ? (
                  <>
                    <Link
                      href={loggedInUser.profileUrl}
                      onClick={() => setIsOpen(false)}
                      className="flex justify-center items-center gap-2 w-full px-5 py-3 border border-[#2563EB]/50 bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA] rounded-xl font-semibold hover:bg-[#2563EB]/20 transition-all"
                    >
                      <User size={16} strokeWidth={2.5} />
                      {loggedInUser.name} - Profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => { setIsOpen(false); loggedInUser?.logout(); }}
                      className="flex justify-center items-center gap-2 w-full px-5 py-3 border border-red-500/50 text-red-600 dark:text-red-400 rounded-xl font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
                    >
                      <LogOut size={16} strokeWidth={2.5} />
                      Log Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/register"
                      onClick={() => setIsOpen(false)}
                      className="flex justify-center items-center gap-2 w-full px-5 py-3 border border-[#2563EB]/50 text-[#2563EB] dark:text-[#60A5FA] rounded-xl font-semibold hover:bg-[#2563EB]/10 transition-all"
                    >
                      <User size={16} strokeWidth={2.5} />
                      Register
                    </Link>
                    <Link
                      href="/login"
                      onClick={() => setIsOpen(false)}
                      className="relative flex justify-center items-center gap-2 w-full px-5 py-3 rounded-xl font-bold text-white overflow-hidden shadow-[0_0_20px_rgba(0,119,182,0.3)]"
                    >
                      <span className="absolute inset-0 bg-gradient-to-r from-[#2563EB] to-[#60A5FA]" />
                      <LogIn size={16} strokeWidth={2.5} className="relative" />
                      <span className="relative">Sign In</span>
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </>
  );
}
