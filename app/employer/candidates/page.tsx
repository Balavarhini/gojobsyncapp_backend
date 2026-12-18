'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEmployerAuth } from '@/context/EmployerAuthContext';
import {
  LayoutDashboard,
  Briefcase,
  PlusCircle,
  Users,
  Building2,
  Settings,
  HelpCircle,
  LogOut,
  X,
  Search,
  MessageSquare,
  Bell,
  Shield,
  ChevronDown,
  CheckCircle2,
  CreditCard
} from 'lucide-react';
import CandidateApplicationsView from '@/components/employer/CandidateApplicationsView';

export default function EmployerCandidatesPage() {
  const router = useRouter();
  const { employer, isLoading, logout } = useEmployerAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = () => {
      setAccountDropdownOpen(false);
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  // Authentication protection
  useEffect(() => {
    if (!isLoading && !employer) {
      router.push('/employer/login');
    }
  }, [employer, isLoading, router]);

  if (isLoading || !employer) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <div className="w-9 h-9 border-3 border-[#4F46E5] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const companyNameDisplay = employer?.companyName || 'THE JOBSYNC';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col md:flex-row font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* =========================================================================
          1. LEFT SIDEBAR NAVIGATION (Matching Screenshots 1 & 2)
          ========================================================================= */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200/90 flex flex-col justify-between transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${
          mobileMenuOpen
            ? 'translate-x-0 shadow-2xl'
            : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Logo Header */}
          <div className="h-20 flex items-center justify-between px-6 border-b border-slate-100">
            <Link href="/employer/dashboard" className="flex items-center gap-3 group">
              <img
                src="/loooo.jpeg"
                alt="GoJobSync Logo"
                className="w-9 h-9 object-contain rounded-full border border-slate-200 shadow-sm"
              />
              <span className="font-extrabold text-xl tracking-tight text-slate-900">
                GoJobSync
              </span>
            </Link>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1.5 font-medium text-sm">
            {/* Dashboard */}
            <Link
              href="/employer/dashboard"
              className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            >
              <LayoutDashboard size={20} className="text-slate-500" />
              <span>Dashboard</span>
            </Link>

            {/* Jobs */}
            <Link
              href="/employer/dashboard?tab=jobs"
              className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            >
              <Briefcase size={20} className="text-slate-500" />
              <span>Jobs</span>
            </Link>

            {/* Post a Job */}
            <Link
              href="/employer/dashboard?action=post-job"
              className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            >
              <PlusCircle size={20} className="text-slate-500" />
              <span>Post a Job</span>
            </Link>

            {/* Applications (ACTIVE in Screenshot) */}
            <Link
              href="/employer/candidates"
              className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left bg-[#EEF2FF] text-[#4F46E5] font-bold shadow-xs"
            >
              <Users size={20} className="text-[#4F46E5]" />
              <span>Applications</span>
            </Link>

            {/* Company Profile */}
            <Link
              href="/employer/dashboard?tab=profile"
              className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            >
              <Building2 size={20} className="text-slate-500" />
              <span>Company Profile</span>
            </Link>

            {/* Settings */}
            <Link
              href="/employer/dashboard?tab=settings"
              className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            >
              <Settings size={20} className="text-slate-500" />
              <span>Settings</span>
            </Link>

            {/* Help & Support */}
            <Link
              href="/employer/dashboard?tab=support"
              className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            >
              <HelpCircle size={20} className="text-slate-500" />
              <span>Help & Support</span>
            </Link>

            {/* Explore Plans */}
            <Link
              href="/employer/dashboard?tab=plans"
              className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all text-left text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            >
              <CreditCard size={20} className="text-slate-500" />
              <span>Explore Plans</span>
            </Link>
          </nav>
        </div>

        {/* Bottom Log Out */}
        <div className="p-4 border-t border-slate-100">
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-rose-500 font-semibold hover:bg-rose-50 transition-colors text-left"
          >
            <LogOut size={20} className="text-rose-500" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-30 md:hidden"
        />
      )}

      {/* Main Right Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* =========================================================================
            2. TOP HEADER BAR (Matching Screenshots)
            ========================================================================= */}
        <header className="h-20 bg-white border-b border-slate-200/90 px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              <LayoutDashboard size={20} />
            </button>

            {/* Search Bar */}
            <div className="relative max-w-md w-full">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search candidates by name, skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200/90 rounded-xl text-xs focus:outline-none focus:border-[#4F46E5] focus:bg-white text-slate-800 transition-colors"
              />
            </div>
          </div>

          {/* Top Right Utilities */}
          <div className="flex items-center gap-4">
            {/* Messages / Notifications Icons */}
            <button
              className="relative p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50 transition-colors"
              title="Messages"
            >
              <MessageSquare size={19} />
              <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#10b981] text-white text-[10px] font-bold flex items-center justify-center">
                3
              </span>
            </button>

            <button
              className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50 transition-colors relative"
              title="Notifications"
            >
              <Bell size={19} />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
            </button>

            <button
              className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50 transition-colors hidden sm:block"
              title="Verification Status"
            >
              <Shield size={19} className="text-[#4F46E5]" />
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setAccountDropdownOpen(!accountDropdownOpen);
                }}
                className="flex items-center gap-2.5 pl-2 cursor-pointer hover:opacity-90 select-none"
              >
                {employer?.logoUrl ? (
                  <img
                    src={employer.logoUrl}
                    alt="Logo"
                    className="w-8 h-8 rounded-lg object-contain border border-slate-200"
                  />
                ) : (
                  <div className="w-7 h-7 grid grid-cols-2 gap-0.5 p-0.5 rounded-md bg-slate-100">
                    <div className="bg-[#ef4444] rounded-[2px]" />
                    <div className="bg-[#10b981] rounded-[2px]" />
                    <div className="bg-[#0284c7] rounded-[2px]" />
                    <div className="bg-[#f59e0b] rounded-[2px]" />
                  </div>
                )}

                <div className="text-left hidden sm:block">
                  <div className="text-sm font-bold text-slate-900 leading-tight">
                    {companyNameDisplay}
                  </div>
                  <div className="text-[11px] text-slate-400 font-medium leading-tight">
                    Company Account
                  </div>
                </div>
                <ChevronDown size={14} className="text-slate-400" />
              </div>

              {/* Account Dropdown Menu */}
              {accountDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50 animate-fade-in">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <div className="text-sm font-bold text-slate-900">{companyNameDisplay}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {employer?.email || 'hr@company.com'}
                    </div>
                  </div>
                  <Link
                    href="/employer/dashboard?tab=profile"
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Building2 size={14} /> Edit Company Profile
                  </Link>
                  <Link
                    href="/employer/dashboard?tab=plans"
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <CheckCircle2 size={14} /> Packages & Subscriptions
                  </Link>
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button
                      onClick={() => logout()}
                      className="w-full px-4 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-semibold"
                    >
                      <LogOut size={14} /> Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* =========================================================================
            3. MAIN VIEW: CANDIDATE APPLICATIONS (Screenshot 1-4)
            ========================================================================= */}
        <main className="p-4 md:p-8 max-w-7xl w-full mx-auto space-y-6">
          <CandidateApplicationsView externalSearchQuery={searchQuery} onSearchChange={setSearchQuery} />
        </main>
      </div>
    </div>
  );
}
