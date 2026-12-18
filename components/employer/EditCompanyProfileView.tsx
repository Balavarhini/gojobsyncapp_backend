'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Building2,
  Globe,
  MapPin,
  Mail,
  Calendar,
  Users,
  Camera,
  Upload,
  Eye,
  Check,
  RotateCcw,
  Sparkles,
  ExternalLink,
  X,
  ChevronDown,
  Briefcase,
  Heart,
  ShieldCheck
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useEmployerAuth } from '@/context/EmployerAuthContext';

// Zoho 4-color brand logo for Zoho accounts or fallback
const ZohoBrandLogo = () => (
  <div className="flex items-center gap-0.5">
    <div className="w-3.5 h-3.5 rounded-xs bg-[#e11d48] flex items-center justify-center text-white text-[9px] font-black leading-none">Z</div>
    <div className="w-3.5 h-3.5 rounded-xs bg-[#16a34a] flex items-center justify-center text-white text-[9px] font-black leading-none">O</div>
    <div className="w-3.5 h-3.5 rounded-xs bg-[#2563eb] flex items-center justify-center text-white text-[9px] font-black leading-none">H</div>
    <div className="w-3.5 h-3.5 rounded-xs bg-[#ca8a04] flex items-center justify-center text-white text-[9px] font-black leading-none">O</div>
  </div>
);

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

const COMPANY_SIZE_OPTIONS = [
  '1 - 10 employees (Startup)',
  '11 - 50 employees (Small)',
  '51 - 200 employees (Medium)',
  '201 - 500 employees (Growing)',
  '501 - 1,000 employees (Mid-Enterprise)',
  '1,001 - 5,000 employees (Large)',
  '5,001 - 10,000 employees (Enterprise)',
  '10,000+ employees (Enterprise)'
];

export default function EditCompanyProfileView() {
  const { employer, refresh } = useEmployerAuth();

  // Form states
  const [companyName, setCompanyName] = useState('Zoho Corporation');
  const [website, setWebsite] = useState('https://www.zoho.com');
  const [industry, setIndustry] = useState('IT Services & Consulting');
  const [companySize, setCompanySize] = useState('10,000+ employees (Enterprise)');
  const [location, setLocation] = useState('Chennai, Tamil Nadu, India');
  const [foundedYear, setFoundedYear] = useState('1996');
  const [tagline, setTagline] = useState('People Products Possibilities');
  const [bannerUrl, setBannerUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [about, setAbout] = useState(
    'Zoho offers beautifully smart software to help you grow your business. Over 100 million users worldwide across 150+ countries trust Zoho with their workplace productivity, customer relationship management, cloud applications, and business operations.'
  );
  const [culture, setCulture] = useState(
    'At Zoho, we believe in building conviction-driven technology without venture capital pressure. We prioritize deep engineering, long-term autonomy, continuous innovation, and employee wellness.'
  );
  const [benefits, setBenefits] = useState(
    'Comprehensive Health & Wellness Insurance\nFlexible Remote & Hybrid Work Policies\nLearning Stipends & Continuous Upskilling\nFree Gourmet Cafeteria & Recreation Lounges'
  );
  const [hrEmail, setHrEmail] = useState('recruiter@zoho.com');
  const [linkedinUrl, setLinkedinUrl] = useState('https://www.linkedin.com/company/zoho');

  // Stored original data for "Reset to Saved"
  const [savedData, setSavedData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // File input refs
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Fetch initial profile
  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        const res = await fetch('/api/employer/me');
        if (res.ok) {
          const data = await res.json();
          const emp = data.employer;
          if (emp) {
            const initialObj = {
              companyName: emp.companyName || 'Zoho Corporation',
              website: emp.website || 'https://www.zoho.com',
              industry: emp.industry || 'IT Services & Consulting',
              companySize: emp.companySize || '10,000+ employees (Enterprise)',
              location: emp.address || 'Chennai, Tamil Nadu, India',
              foundedYear: emp.foundedYear || '1996',
              tagline: emp.tagline || 'People Products Possibilities',
              bannerUrl: emp.bannerUrl || '',
              logoUrl: emp.logoUrl || '',
              about: emp.about || (
                emp.companyName?.toLowerCase().includes('zoho')
                  ? 'Zoho offers beautifully smart software to help you grow your business. Over 100 million users worldwide across 150+ countries trust Zoho with their workplace productivity, customer relationship management, cloud applications, and business operations.'
                  : ''
              ),
              culture: emp.culture || (
                emp.companyName?.toLowerCase().includes('zoho')
                  ? 'At Zoho, we believe in building conviction-driven technology without venture capital pressure. We prioritize deep engineering, long-term autonomy, continuous innovation, and employee wellness.'
                  : ''
              ),
              benefits: emp.benefits || (
                emp.companyName?.toLowerCase().includes('zoho')
                  ? 'Comprehensive Health & Wellness Insurance\nFlexible Remote & Hybrid Work Policies\nLearning Stipends & Continuous Upskilling\nFree Gourmet Cafeteria & Recreation Lounges'
                  : ''
              ),
              hrEmail: emp.hrEmail || emp.email || 'recruiter@zoho.com',
              linkedinUrl: emp.linkedinUrl || 'https://www.linkedin.com/company/zoho'
            };

            setSavedData(initialObj);
            setCompanyName(initialObj.companyName);
            setWebsite(initialObj.website);
            setIndustry(initialObj.industry);
            setCompanySize(initialObj.companySize);
            setLocation(initialObj.location);
            setFoundedYear(initialObj.foundedYear);
            setTagline(initialObj.tagline);
            setBannerUrl(initialObj.bannerUrl);
            setLogoUrl(initialObj.logoUrl);
            setAbout(initialObj.about);
            setCulture(initialObj.culture);
            setBenefits(initialObj.benefits);
            setHrEmail(initialObj.hrEmail);
            setLinkedinUrl(initialObj.linkedinUrl);
          }
        }
      } catch (err) {
        console.error('Failed to load company profile:', err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  // Handle image upload conversions to Base64
  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be under 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setBannerUrl(reader.result as string);
      toast.success('Cover banner updated');
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error('Logo image size must be under 3MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogoUrl(reader.result as string);
      toast.success('Company logo updated');
    };
    reader.readAsDataURL(file);
  };

  // Reset to Saved
  const handleReset = () => {
    if (!savedData) return;
    setCompanyName(savedData.companyName);
    setWebsite(savedData.website);
    setIndustry(savedData.industry);
    setCompanySize(savedData.companySize);
    setLocation(savedData.location);
    setFoundedYear(savedData.foundedYear);
    setTagline(savedData.tagline);
    setBannerUrl(savedData.bannerUrl);
    setLogoUrl(savedData.logoUrl);
    setAbout(savedData.about);
    setCulture(savedData.culture);
    setBenefits(savedData.benefits);
    setHrEmail(savedData.hrEmail);
    setLinkedinUrl(savedData.linkedinUrl);
    toast.success('Form reset to saved state');
  };

  // Save changes
  const handleSave = async () => {
    if (!companyName.trim()) {
      toast.error('Company Name is required');
      return;
    }
    if (!location.trim()) {
      toast.error('Headquarters / Location is required');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        companyName,
        website,
        industry,
        companySize,
        address: location,
        foundedYear,
        tagline,
        bannerUrl,
        logoUrl,
        about,
        culture,
        benefits,
        hrEmail,
        linkedinUrl
      };

      const res = await fetch('/api/employer/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setSavedData(payload);
        toast.success('Company profile updated successfully!');
        if (refresh) refresh();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to save changes');
      }
    } catch (err) {
      console.error('Error saving profile:', err);
      toast.error('Failed to save profile. Please check your network.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      {/* Top Page Header (Matching Screenshot) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Edit Company Profile
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Manage your company branding, overview, culture, and public appearance on GoJobSync.
          </p>
        </div>

        {/* Action Buttons Top */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-500/30 hover:border-indigo-500 bg-white hover:bg-indigo-50/50 text-[#4F46E5] text-xs sm:text-sm font-bold transition-all shadow-2xs cursor-pointer"
          >
            <Eye size={16} /> Preview Public Page
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Check size={16} />
            )}
            Save Changes
          </button>
        </div>
      </div>

      {/* Main Profile Form Card Container */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 md:p-10 border border-slate-200/80 shadow-xs space-y-10">
        {/* =========================================================================
            SECTION 1: BRANDING & COVER IMAGERY
            ========================================================================= */}
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Branding & Cover Imagery
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            Customize how your company looks to seekers and top applicants.
          </p>

          {/* Cover Banner Area (Matching Screenshot with sleek slate gradient) */}
          <div className="mt-5">
            <div
              className="h-48 sm:h-60 md:h-72 w-full rounded-2xl relative overflow-hidden flex items-end justify-between p-6 shadow-xs"
              style={{
                backgroundImage: bannerUrl
                  ? `url(${bannerUrl})`
                  : 'linear-gradient(135deg, #475569 0%, #64748b 50%, #94a3b8 100%)',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            >
              {/* Bottom Left: Tagline / Slogan on Banner */}
              <p className="text-white font-bold text-base sm:text-lg tracking-wide drop-shadow-sm select-none">
                {tagline || 'People Products Possibilities'}
              </p>

              {/* Bottom Right: Change Cover Banner Button */}
              <div>
                <input
                  type="file"
                  ref={bannerInputRef}
                  onChange={handleBannerUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white/95 hover:bg-white text-slate-800 text-xs font-bold rounded-xl shadow-md backdrop-blur-xs transition-transform hover:scale-102 cursor-pointer"
                >
                  <Camera size={14} className="text-slate-700" /> Change Cover Banner
                </button>
              </div>
            </div>

            {/* Below Banner: Company Logo + Tagline Input Row */}
            <div className="flex flex-col md:flex-row md:items-center gap-6 mt-6">
              {/* Logo block */}
              <div className="flex items-center gap-3.5 shrink-0">
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-center justify-center overflow-hidden shrink-0">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-1" />
                  ) : companyName.toLowerCase().includes('zoho') ? (
                    <ZohoBrandLogo />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#4F46E5] to-[#6366F1] flex items-center justify-center text-white font-extrabold text-xl">
                      {companyName ? companyName.charAt(0).toUpperCase() : 'C'}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Company Logo</span>
                  <input
                    type="file"
                    ref={logoInputRef}
                    onChange={handleLogoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer transition-all"
                  >
                    <Upload size={13} className="text-slate-500" /> Upload Logo
                  </button>
                </div>
              </div>

              {/* Tagline block */}
              <div className="flex-1 min-w-0">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Banner Tagline / Slogan
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="People Products Possibilities"
                  className="w-full px-4 py-2.5 sm:py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            SECTION 2: GENERAL INFORMATION (Matching Screenshot 2)
            ========================================================================= */}
        <div className="pt-6 border-t border-slate-100">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">
            General Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Company Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Company Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Zoho Corporation"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Official Website */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Official Website <span className="text-rose-500">*</span>
              </label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://www.zoho.com"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Industry */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Industry <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={INDUSTRY_OPTIONS.includes(industry) ? industry : 'Other'}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full appearance-none px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 cursor-pointer pr-10"
                >
                  {INDUSTRY_OPTIONS.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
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

            {/* Company Size */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Company Size <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={companySize}
                  onChange={(e) => setCompanySize(e.target.value)}
                  className="w-full appearance-none px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 cursor-pointer pr-10"
                >
                  {COMPANY_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Headquarters / Location */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Headquarters / Location <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Chennai, Tamil Nadu, India"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Founded Year */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Founded Year
              </label>
              <input
                type="text"
                value={foundedYear}
                onChange={(e) => setFoundedYear(e.target.value)}
                placeholder="1996"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        {/* =========================================================================
            SECTION 3: ABOUT COMPANY & CULTURE (Matching Screenshot 2)
            ========================================================================= */}
        <div className="pt-6 border-t border-slate-100 space-y-5">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            About Company & Culture
          </h2>

          {/* About Company */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              About Company
            </label>
            <textarea
              rows={4}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Provide a comprehensive summary of your organization, mission, and products..."
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400 leading-relaxed resize-y"
            />
          </div>

          {/* Work Culture & Philosophy */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Work Culture & Philosophy
            </label>
            <textarea
              rows={4}
              value={culture}
              onChange={(e) => setCulture(e.target.value)}
              placeholder="Describe what makes your work environment unique, autonomy, work-life balance..."
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400 leading-relaxed resize-y"
            />
          </div>
        </div>

        {/* =========================================================================
            SECTION 4: PERKS & EMPLOYEE BENEFITS (Matching Screenshot 3)
            ========================================================================= */}
        <div className="pt-6 border-t border-slate-100">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Perks & Employee Benefits
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5 mb-3">
            Enter one benefit per line to showcase in your candidate view.
          </p>

          <textarea
            rows={5}
            value={benefits}
            onChange={(e) => setBenefits(e.target.value)}
            placeholder="Comprehensive Health & Wellness Insurance&#10;Flexible Remote & Hybrid Work Policies&#10;Learning Stipends & Continuous Upskilling&#10;Free Gourmet Cafeteria & Recreation Lounges"
            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400 leading-relaxed resize-y font-sans"
          />
        </div>

        {/* =========================================================================
            SECTION 5: CONTACT & SOCIAL MEDIA (Matching Screenshot 3)
            ========================================================================= */}
        <div className="pt-6 border-t border-slate-100">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">
            Contact & Social Media
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Recruiting / HR Email */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Recruiting / HR Email
              </label>
              <input
                type="email"
                value={hrEmail}
                onChange={(e) => setHrEmail(e.target.value)}
                placeholder="recruiter@zoho.com"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* LinkedIn Profile URL */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                LinkedIn Profile URL
              </label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://www.linkedin.com/company/zoho"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        {/* =========================================================================
            BOTTOM ACTION BAR (Matching Screenshot 3)
            ========================================================================= */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-100">
          {/* Left: Reset to Saved */}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-all shadow-2xs cursor-pointer"
          >
            <RotateCcw size={14} className="text-slate-400" /> Reset to Saved
          </button>

          {/* Right: Preview & Save */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-500/30 hover:border-indigo-500 bg-white hover:bg-indigo-50/50 text-[#4F46E5] text-xs sm:text-sm font-bold transition-all shadow-2xs cursor-pointer"
            >
              <Eye size={16} /> Preview Public Page
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Check size={16} />
              )}
              Save Changes
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          PREVIEW PUBLIC PAGE MODAL
          ========================================================================= */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 relative animate-scale-up">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-slate-100 flex items-center justify-between z-20">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Public Candidate View Preview
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* Hero Banner */}
              <div
                className="h-44 sm:h-56 w-full rounded-2xl relative overflow-hidden flex items-end justify-between p-6 shadow-sm"
                style={{
                  backgroundImage: bannerUrl
                    ? `url(${bannerUrl})`
                    : 'linear-gradient(135deg, #475569 0%, #64748b 50%, #94a3b8 100%)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <p className="text-white font-bold text-lg tracking-wide drop-shadow-md">
                  {tagline || 'People Products Possibilities'}
                </p>
                <span className="px-3 py-1 bg-white/90 text-[#4F46E5] text-xs font-bold rounded-full shadow-xs">
                  Active Hiring Partner
                </span>
              </div>

              {/* Company Header Identity */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 -mt-12 sm:-mt-10 px-4">
                <div className="flex items-end gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-white border-2 border-slate-100 shadow-md flex items-center justify-center overflow-hidden shrink-0">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-2" />
                    ) : companyName.toLowerCase().includes('zoho') ? (
                      <ZohoBrandLogo />
                    ) : (
                      <div className="w-full h-full bg-linear-to-br from-[#4F46E5] to-[#6366F1] flex items-center justify-center text-white font-extrabold text-2xl">
                        {companyName.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl font-extrabold text-slate-900">{companyName}</h2>
                    <p className="text-xs text-[#4F46E5] font-bold mt-0.5">{industry}</p>
                  </div>
                </div>

                {website && (
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 transition-all self-start sm:self-auto"
                  >
                    <Globe size={13} className="text-[#4F46E5]" /> Visit Website <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {/* Quick Info Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Location</span>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1 mt-0.5 truncate">
                    <MapPin size={12} className="text-[#4F46E5] shrink-0" /> {location}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Company Size</span>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1 mt-0.5 truncate">
                    <Users size={12} className="text-[#4F46E5] shrink-0" /> {companySize.split(' ')[0]}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Founded</span>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                    <Calendar size={12} className="text-[#4F46E5] shrink-0" /> {foundedYear || '1996'}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Recruitment</span>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1 mt-0.5 truncate">
                    <Mail size={12} className="text-[#4F46E5] shrink-0" /> {hrEmail}
                  </span>
                </div>
              </div>

              {/* About section */}
              {about && (
                <div className="p-5 bg-white rounded-2xl border border-slate-100 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-2">About {companyName}</h3>
                  <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{about}</p>
                </div>
              )}

              {/* Culture section */}
              {culture && (
                <div className="p-5 bg-white rounded-2xl border border-slate-100 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-2">Work Culture & Philosophy</h3>
                  <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{culture}</p>
                </div>
              )}

              {/* Perks & Benefits Chips */}
              {benefits && (
                <div className="p-5 bg-white rounded-2xl border border-slate-100 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Perks & Employee Benefits</h3>
                  <div className="flex flex-wrap gap-2">
                    {benefits.split('\n').filter(Boolean).map((benefit, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EEF2FF] text-[#4F46E5] border border-indigo-200/50 flex items-center gap-1.5"
                      >
                        <Heart size={12} className="text-[#4F46E5]" /> {benefit.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Contact Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 rounded-xl text-xs text-slate-600">
                <span className="font-medium">Direct Inquiries: <strong className="text-slate-900">{hrEmail}</strong></span>
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0077b5] font-bold hover:underline inline-flex items-center gap-1"
                  >
                    View LinkedIn Profile <ExternalLink size={11} />
                  </a>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 rounded-b-3xl">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 shadow-2xs cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
