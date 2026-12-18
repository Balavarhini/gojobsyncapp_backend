'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Crown,
  Lock,
  AlertTriangle,
  Check,
  CheckCircle2,
  Shield,
  ChevronRight,
  ExternalLink,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Eye,
  EyeOff
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { useEmployerAuth } from '@/context/EmployerAuthContext';

import EmployerPlansView from './EmployerPlansView';
import ForgotPasswordModal from '@/components/ForgotPasswordModal';

const INDUSTRY_OPTIONS = [
  'IT Services & Consulting',
  'Software Products & SaaS',
  'Internet & Technology',
  'Banking & Financial Services',
  'Healthcare & Life Sciences',
  'E-Commerce & Retail',
  'Manufacturing & Engineering',
  'Education & EdTech',
  'Recruitment & Staffing',
  'Telecommunications',
  'Media, Marketing & Advertising',
  'Logistics & Supply Chain',
  'Real Estate & Construction',
  'Automotive',
  'Other'
];

interface PlanModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function UpgradePlanModal({ isOpen, onClose }: PlanModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-10 shadow-2xl border border-slate-200 relative animate-scale-up space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center font-bold">
              <Crown size={20} />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Explore & Upgrade Employer Plans</h3>
              <p className="text-xs text-slate-500">Accelerate your hiring with premium recruitment packages</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <EmployerPlansView />
      </div>
    </div>
  );
}

interface EmployerSettingsViewProps {
  onNavigateToPlans?: () => void;
}

export default function EmployerSettingsView({ onNavigateToPlans }: EmployerSettingsViewProps = {}) {
  const router = useRouter();
  const { employer, refresh, logout } = useEmployerAuth();

  // Card 1: Company & Hiring Team Details
  const [companyName, setCompanyName] = useState('Zoho Corporation');
  const [leadRecruiter, setLeadRecruiter] = useState('Zoho HR Recruiting Team');
  const [email, setEmail] = useState('recruiter@zoho.com');
  const [phone, setPhone] = useState('+91 91762 47159');
  const [industry, setIndustry] = useState('IT Services & Consulting');
  const [location, setLocation] = useState('Chennai, Tamil Nadu, India');
  const [savingCompany, setSavingCompany] = useState(false);

  // Card 2: Plan
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // Card 3: Security & Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Card 4: Danger Zone Modal
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  // Load existing settings
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/employer/settings');
        if (res.ok) {
          const data = await res.json();
          if (data.settings) {
            setCompanyName(data.settings.companyName || 'Zoho Corporation');
            setLeadRecruiter(data.settings.contactPerson || 'Zoho HR Recruiting Team');
            setEmail(data.settings.email || 'recruiter@zoho.com');
            setPhone(data.settings.contactPhone || '+91 91762 47159');
            setIndustry(data.settings.industry || 'IT Services & Consulting');
            setLocation(data.settings.address || 'Chennai, Tamil Nadu, India');
          }
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
      }
    }
    loadSettings();
  }, []);

  // Save Company Details handler
  const handleSaveCompanyDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCompany(true);

    try {
      const res = await fetch('/api/employer/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          contactPerson: leadRecruiter,
          email,
          contactPhone: phone,
          industry,
          address: location
        })
      });

      const data = await res.json();
      if (res.ok) {
        toast.success('Company & Hiring Team details updated successfully!');
        if (refresh) refresh();
      } else {
        toast.error(data.error || 'Failed to update company details');
      }
    } catch (err) {
      console.error('Error updating company details:', err);
      toast.error('Network error. Failed to save changes.');
    } finally {
      setSavingCompany(false);
    }
  };

  // Update Password handler
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword) {
      toast.error('Please enter your current password, or click "Forgot Password?" to reset it.');
      return;
    }

    if (!newPassword) {
      toast.error('Please enter a new password');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setUpdatingPassword(true);

    try {
      const res = await fetch('/api/employer/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword
        })
      });

      const data = await res.json();
      if (res.ok) {
        toast.success('Password updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast.error(data.error || 'Failed to update password');
      }
    } catch (err) {
      console.error('Error updating password:', err);
      toast.error('Network error. Failed to update password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  // Close / Deactivate Account handler
  const handleDeactivateAccount = async () => {
    setDeactivating(true);

    try {
      const res = await fetch('/api/employer/settings', {
        method: 'DELETE'
      });

      if (res.ok) {
        toast.success('Hiring account closed. Redirecting...');
        setShowDeactivateModal(false);
        setTimeout(() => {
          if (logout) logout();
          router.push('/employer/login');
        }, 1200);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to deactivate account');
      }
    } catch (err) {
      console.error('Error deactivating account:', err);
      toast.error('Network error deactivating account.');
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in font-sans">
      {/* Top Header & Breadcrumb (Matching Screenshot 2) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Employer Settings
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Manage company account settings, recruiter preferences, job posting plan, and portal theme.
          </p>
        </div>

        {/* Breadcrumb right */}
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 self-start sm:self-auto">
          <span>Dashboard</span>
          <ChevronRight size={13} className="text-slate-400" />
          <span className="text-slate-900 font-bold">Settings</span>
        </div>
      </div>

      {/* =========================================================================
          CARD 1: COMPANY & HIRING TEAM DETAILS (Matching Screenshot 2)
          ========================================================================= */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 md:p-10 border border-slate-200/80 shadow-xs space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center font-bold shadow-2xs shrink-0">
            <Building2 size={22} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              Company & Hiring Team Details
            </h2>
            <p className="text-slate-500 text-xs mt-0.5">
              Update contact details and primary hiring account preferences.
            </p>
          </div>
        </div>

        {/* 2-Column Form */}
        <form onSubmit={handleSaveCompanyDetails} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Company Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Company Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Zoho Corporation"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Lead Recruiter / Team Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Lead Recruiter / Team Name
              </label>
              <input
                type="text"
                value={leadRecruiter}
                onChange={(e) => setLeadRecruiter(e.target.value)}
                placeholder="Zoho HR Recruiting Team"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Official Contact Email */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Official Contact Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="recruiter@zoho.com"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Recruiter Hotline / Phone */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Recruiter Hotline / Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 91762 47159"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Primary Industry */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Primary Industry
              </label>
              <div className="relative">
                <select
                  value={INDUSTRY_OPTIONS.includes(industry) ? industry : 'Other'}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 appearance-none cursor-pointer"
                >
                  {INDUSTRY_OPTIONS.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
              {(industry === 'Other' || (industry !== '' && !INDUSTRY_OPTIONS.includes(industry))) && (
                <input
                  type="text"
                  value={industry === 'Other' ? '' : industry}
                  onChange={(e) => setIndustry(e.target.value === '' ? 'Other' : e.target.value)}
                  placeholder="Specify your company's industry / nature of work *"
                  className="mt-2.5 w-full px-4 py-3 bg-white border border-indigo-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900"
                />
              )}
            </div>

            {/* Headquarters Location */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Headquarters Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Chennai, Tamil Nadu, India"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Action button bottom right */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingCompany}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer disabled:opacity-60"
            >
              {savingCompany ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Check size={16} />
              )}
              Save Company Details
            </button>
          </div>
        </form>
      </div>

      {/* =========================================================================
          CARD 2: JOB POSTING PLAN (Matching Screenshot 3)
          ========================================================================= */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 md:p-10 border border-slate-200/80 shadow-xs space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center font-bold shadow-2xs shrink-0">
            <Crown size={22} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              Job Posting Plan
            </h2>
            <p className="text-slate-500 text-xs mt-0.5">
              View your current active tier, plan details, and upgrade options.
            </p>
          </div>
        </div>

        {/* Dark Obsidian Indigo Banner Card */}
        <div className="bg-gradient-to-r from-[#0B0B14] via-[#1E1B4B] to-[#12121E] border border-indigo-900/40 rounded-3xl p-6 sm:p-8 text-white relative shadow-md">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              {/* Active Plan Pill */}
              <span className="inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 mb-3">
                ACTIVE PLAN
              </span>

              {/* Plan Title */}
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Standard Plan
              </h3>

              {/* Plan Features Line */}
              <p className="text-indigo-100/90 text-xs sm:text-sm font-medium mt-1.5">
                ₹550/month + GST • 1 + 1 Job Postings (1 Free) • Unlimited Applies • Job Boost
              </p>
            </div>

            {/* Upgrade Plan Button */}
            <button
              type="button"
              onClick={() => {
                if (onNavigateToPlans) {
                  onNavigateToPlans();
                } else {
                  setShowUpgradeModal(true);
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs sm:text-sm font-bold transition-all shadow-md cursor-pointer self-start md:self-auto shrink-0"
            >
              <Crown size={15} />
              Upgrade Plan
            </button>
          </div>
        </div>

        {/* Feature Badges Row (Matching Screenshot 3) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* Badge 1 */}
          <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200/90 rounded-2xl flex items-center gap-2.5 text-xs font-bold text-slate-800 shadow-2xs">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>Verified Employer Badge</span>
          </div>

          {/* Badge 2 */}
          <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200/90 rounded-2xl flex items-center gap-2.5 text-xs font-bold text-slate-800 shadow-2xs">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>Top Search Visibility Boost</span>
          </div>

          {/* Badge 3 */}
          <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200/90 rounded-2xl flex items-center gap-2.5 text-xs font-bold text-slate-800 shadow-2xs">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>Direct PDF Resume Export</span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          CARD 3: SECURITY & PASSWORD (Matching Screenshot 1)
          ========================================================================= */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 md:p-10 border border-slate-200/80 shadow-xs space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center font-bold shadow-2xs shrink-0">
            <Lock size={22} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              Security & Password
            </h2>
            <p className="text-slate-500 text-xs mt-0.5">
              Ensure your recruiter account and candidate data remain secure.
            </p>
          </div>
        </div>

        {/* 3-Column Password Inputs */}
        <form onSubmit={handleUpdatePassword} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Current Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Current Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] hover:underline transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-4 pr-11 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 focus:outline-none transition-colors"
                  title={showCurrentPassword ? "Hide password" : "Show password"}
                >
                  {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full pl-4 pr-11 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 focus:outline-none transition-colors"
                  title={showNewPassword ? "Hide password" : "Show password"}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-4 pr-11 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 focus:outline-none transition-colors"
                  title={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          {/* Update Password button */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={updatingPassword}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-indigo-500/50 hover:border-indigo-600 bg-white hover:bg-indigo-50/50 text-[#4F46E5] text-xs sm:text-sm font-bold transition-all shadow-2xs cursor-pointer disabled:opacity-60"
            >
              <Shield size={16} />
              {updatingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      {/* =========================================================================
          CARD 4: DANGER ZONE (Matching Screenshot 1)
          ========================================================================= */}
      <div className="bg-[#fff5f5] rounded-3xl p-6 sm:p-8 md:p-10 border border-rose-200 shadow-2xs space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold shadow-2xs shrink-0">
            <AlertTriangle size={22} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-rose-950 leading-snug">
              Danger Zone
            </h2>
            <p className="text-rose-700/80 text-xs mt-0.5">
              Deactivate company hiring portal or delete recruiter account.
            </p>
          </div>
        </div>

        {/* Deactivate Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Deactivate Employer Account
            </h3>
            <p className="text-slate-500 text-xs mt-0.5">
              Permanently close active job postings, remove company listings, and archive applicant data.
            </p>
          </div>

          {/* Close Hiring Account Button */}
          <button
            type="button"
            onClick={() => setShowDeactivateModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Trash2 size={16} />
            Close Hiring Account
          </button>
        </div>
      </div>

      {/* Plan Upgrade Modal */}
      <UpgradePlanModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
      />

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        role="employer"
        initialEmail={employer?.email || email}
      />

      {/* Deactivate Account Confirmation Modal */}
      {showDeactivateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-rose-200 relative animate-scale-up space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>

            <div className="text-center">
              <h3 className="text-lg font-extrabold text-slate-900">Close Hiring Account?</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Are you sure you want to close the company hiring portal for <strong className="text-slate-800">{companyName}</strong>? All active job vacancies will be closed immediately.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowDeactivateModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                No, Keep Active
              </button>
              <button
                type="button"
                onClick={handleDeactivateAccount}
                disabled={deactivating}
                className="px-5 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
              >
                {deactivating ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 size={14} />
                )}
                Yes, Close Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
