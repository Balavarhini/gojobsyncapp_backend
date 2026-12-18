'use client';

import {
  useState, useEffect
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { usePortalTheme } from '@/context/PortalThemeContext';
import UpgradeModal from './components/UpgradeModal';
import BirdAdPopup from './components/BirdAdPopup';
import { formatLocation } from '@/lib/utils';
import TechQuizWidget from './components/TechQuizWidget';
import MatchedHRContactsWidget from './components/MatchedHRContactsWidget';
import { DEPARTMENTS } from '@/lib/constants';
import {
  Search, MapPin, Briefcase, DollarSign, Users, Clock, ChevronRight, Star, Building2, Code, TrendingUp, Heart, BookOpen, BarChart3, Cpu, Globe, LogOut, User, Bell, Menu, X, Zap, ArrowRight, FileText, MessageSquare, CheckCircle2, Phone, ExternalLink
} from 'lucide-react';
import { parseJobApplyInfo } from '@/lib/jobApplyUtils';
import Image from 'next/image';

const CATEGORY_ICONS: Record<string, any> = {
  'IT Services': <Cpu size={24} />,
  'Software Development': <Code size={24} />,
  'Banking & Finance': <BarChart3 size={24} />,
  'Healthcare IT': <Heart size={24} />,
  'EdTech': <BookOpen size={24} />,
  'Cloud Infrastructure': <Globe size={24} />,
};

const HERO_STATS = [
  { label: 'Active Jobs', value: '500+' },
  { label: 'Top Companies', value: '50+' },
  { label: 'Placements', value: '200+' },
  { label: 'Syncs Daily', value: '10K+' },
];


export default function CareersClient({ initialJobs, initialCategories, initialAd }: any) {
  const { isDark } = usePortalTheme();

  const { candidate, logout } = useCandidateAuth();
  const router = useRouter();
  const [jobs, setJobs] = useState<any[]>(initialJobs || []);
  const [recommendedJobs, setRecommendedJobs] = useState<any[]>([]);
  const [categories, setCategories] = useState<{ industry: string; count: number }[]>(initialCategories || []);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isPlansModalOpen, setIsPlansModalOpen] = useState(false);
  const [adBanner, setAdBanner] = useState<any>(initialAd || null);

  useEffect(() => {

    // Fetch recommendations if logged in
    if (candidate) {
      fetch(`/api/candidate-auth/recommendations?id=${candidate.id}`)
        .then(async r => {
          if (!r.ok) {
            const text = await r.text();
            console.error('Failed to fetch recommendations:', r.status, text);
            return null;
          }
          const contentType = r.headers.get("content-type");
          if (contentType && contentType.indexOf("application/json") !== -1) {
            return r.json();
          } else {
            console.error('Response is not JSON:', await r.text());
            return null;
          }
        })
        .then(data => {
          if (data && data.recommendations) {
            setRecommendedJobs(data.recommendations);
          }
        })
        .catch(console.error);
    }
  }, [candidate]);

  const filtered = jobs.filter(j => {
    const q = search.toLowerCase();

    let jobLocStr = j.location || '';
    if (jobLocStr.startsWith('{')) {
      try {
        const l = JSON.parse(jobLocStr);
        jobLocStr = `${l.state || ''} ${l.district || ''} ${l.city || ''} ${l.address || ''}`;
      } catch (e) { }
    }

    const matchesQ = !q || j.title?.toLowerCase().includes(q) || j.client?.companyName?.toLowerCase().includes(q) || j.client?.industry?.toLowerCase().includes(q);
    const matchesLoc = !locationFilter || jobLocStr.toLowerCase().includes(locationFilter.toLowerCase());

    // Some jobs might have field stored in j.field (EmployerJob) or j.client.industry (JobRequirement)
    const matchesDept = !departmentFilter ||
      j.field === departmentFilter ||
      j.client?.industry === departmentFilter ||
      j.client?.department === departmentFilter;

    return matchesQ && matchesLoc && matchesDept;
  });

  const PRIORITY_COLORS: Record<string, string> = { urgent: '#ef4444', high: '#f97316', medium: '#eab308', low: '#22c55e' };

  return (
    <div style={{
      minHeight: '100vh',
      background: isDark ? '#071F45' : '#F4F7FB',
      color: isDark ? '#f8fafc' : '#071F45',
      fontFamily: "var(--font-source-sans, 'Source Sans 3', sans-serif)",
      overflowX: 'clip',
      transition: 'background 0.3s ease, color 0.3s ease'
    }}>

      {/* ===== NAVBAR (Glassmorphism) ===== */}
      <nav style={{
        position: 'fixed', top: 0, zIndex: 100, width: '100%',
        background: isDark ? 'rgba(15, 23, 42, 0.7)' : 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
        transition: 'all 0.3s ease'
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 76 }}>
          {/* Logo */}
          <Link href="/careers" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <Image src="/gojobsync-logo.png" alt="GoJobSync Logo" width={36} height={36} priority={true} style={{ objectFit: 'contain' }} />
            <span className="brand-text" style={{ fontWeight: 800, fontSize: '1.5rem', color: isDark ? 'white' : '#071F45', letterSpacing: '-0.5px', transition: 'color 0.3s' }}>GoJob<span style={{ color: '#057B95' }}>Sync</span></span>
          </Link>

          {/* Desktop Nav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }} className="hidden-mobile">
            <Link href="/" style={{ color: isDark ? '#94a3b8' : '#475569', fontWeight: 500, fontSize: '0.95rem', textDecoration: 'none', transition: 'color 0.2s' }} className="hover:text-[#04667C]">Home</Link>
            <Link href="/careers" style={{ color: '#057B95', fontWeight: 600, fontSize: '0.95rem', textDecoration: 'none', transition: 'color 0.2s' }}>Explore Jobs</Link>
            <Link href="/careers/my-applications" style={{ color: isDark ? '#94a3b8' : '#475569', fontWeight: 500, fontSize: '0.95rem', textDecoration: 'none', transition: 'color 0.2s' }} className="hover:text-[#04667C]">My Applications</Link>
            <button onClick={() => setIsPlansModalOpen(true)} style={{ color: isDark ? '#94a3b8' : '#475569', fontWeight: 500, fontSize: '0.95rem', background: 'none', border: 'none', cursor: 'pointer', transition: 'color 0.2s' }} className="hover:text-[#04667C]">Pricing</button>
          </div>

          {/* Auth */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {candidate ? (
              <>
                <Link href="/careers/profile" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', padding: '0.5rem 1rem', background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', borderRadius: 10, color: isDark ? 'white' : '#0f172a', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s' }} className="hover:bg-white/20">
                  <User size={18} />{candidate.name.split(' ')[0]}
                </Link>
                <button onClick={() => logout()} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.5rem 1rem', background: 'none', border: `1px solid ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)'}`, borderRadius: 10, color: isDark ? '#94a3b8' : '#475569', fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.2s' }} className="hover:text-red-500 hidden-mobile">
                  <LogOut size={18} /> Sign Out
                </button>
              </>
            ) : (
              <>
                <Link href="/careers/login?redirect=/careers" style={{ color: isDark ? '#e2e8f0' : '#1e293b', fontWeight: 600, fontSize: '0.95rem', textDecoration: 'none', transition: 'color 0.2s' }} className="hover:text-[#2563EB]">Sign In</Link>
                <Link href="/careers/register" style={{ padding: '0.6rem 1.5rem', background: '#057B95', color: 'white', borderRadius: 12, fontWeight: 700, fontSize: '0.95rem', textDecoration: 'none', boxShadow: '0 4px 16px rgba(5,123,149,0.28)', transition: 'background-color 0.2s' }} className="hover:bg-[#04667C] hidden-mobile">
                  Join The jobsync
                </Link>
              </>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="mobile-menu-btn"
              style={{
                background: 'none',
                border: 'none',
                color: isDark ? 'white' : '#0f172a',
                cursor: 'pointer',
                padding: '0.5rem',
                display: 'none',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s'
              }}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Dropdown Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'fixed',
              top: 76,
              left: 0,
              right: 0,
              background: isDark ? 'rgba(15, 23, 42, 0.98)' : 'rgba(255, 255, 255, 0.98)',
              borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              zIndex: 99,
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
              backdropFilter: 'blur(12px)'
            }}
          >
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              style={{ color: isDark ? '#e2e8f0' : '#1e293b', fontWeight: 600, fontSize: '1.1rem', textDecoration: 'none', padding: '0.5rem 0' }}
            >
              Home
            </Link>
            <Link
              href="/careers"
              onClick={() => setMobileMenuOpen(false)}
              style={{ color: '#00B4D8', fontWeight: 700, fontSize: '1.1rem', textDecoration: 'none', padding: '0.5rem 0' }}
            >
              Explore Jobs
            </Link>
            <Link
              href="/careers/my-applications"
              onClick={() => setMobileMenuOpen(false)}
              style={{ color: isDark ? '#e2e8f0' : '#1e293b', fontWeight: 600, fontSize: '1.1rem', textDecoration: 'none', padding: '0.5rem 0' }}
            >
              My Applications
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setIsPlansModalOpen(true);
              }}
              style={{ background: 'none', border: 'none', color: isDark ? '#e2e8f0' : '#1e293b', fontWeight: 600, fontSize: '1.1rem', padding: '0.5rem 0', textAlign: 'left', cursor: 'pointer' }}
            >
              Pricing
            </button>

            <div style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`, paddingTop: '1rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {candidate ? (
                <>
                  <Link
                    href="/careers/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', padding: '0.75rem 1rem', background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', borderRadius: 10, color: isDark ? 'white' : '#0f172a', fontWeight: 600 }}
                  >
                    <User size={18} /> My Profile ({candidate.name.split(' ')[0]})
                  </Link>
                  <button
                    onClick={() => { if (logout()) setMobileMenuOpen(false); }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '0.75rem 1rem', background: 'rgba(239, 68, 68, 0.1)', border: 'none', borderRadius: 10, color: '#ef4444', fontWeight: 700, cursor: 'pointer' }}
                  >
                    <LogOut size={18} /> Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/careers/login?redirect=/careers"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ color: isDark ? '#cbd5e1' : '#475569', fontWeight: 600, textDecoration: 'none', textAlign: 'center', padding: '0.5rem 0' }}
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/careers/register"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ padding: '0.75rem', background: 'linear-gradient(135deg, #0ea5e9, #0077B6)', color: 'white', borderRadius: 10, fontWeight: 700, textDecoration: 'none', textAlign: 'center', boxShadow: '0 4px 15px rgba(14,165,233,0.3)' }}
                  >
                    Join The jobsync
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== HERO SECTION ===== */}
      <section style={{ paddingTop: '140px', paddingBottom: '6rem', position: 'relative', maxWidth: 1400, margin: '0 auto', padding: '140px 1.5rem 6rem' }}>
        {/* Abstract Background Orbs */}
        {isDark && (
          <>
            <div style={{ position: 'absolute', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, rgba(0,0,0,0) 70%)', top: -100, left: -200, pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(14,165,233,0.15) 0%, rgba(0,0,0,0) 70%)', top: 200, right: -150, pointerEvents: 'none' }} />
          </>
        )}

        <div className="hero-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4rem', position: 'relative', zIndex: 2 }}>
          {/* Left Column: Text & Search */}
          <div style={{ flex: '1 1 auto', maxWidth: 800, textAlign: 'left' }}>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`, borderRadius: 50, padding: '0.5rem 1.25rem', marginBottom: '2rem' }}>
                <Briefcase size={16} color="#38bdf8" />
                <span style={{ color: isDark ? '#e2e8f0' : '#475569', fontSize: '0.875rem', fontWeight: 500 }}>The New Standard in Tech Recruitment</span>
              </div>

              <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4.5rem)', fontWeight: 900, color: isDark ? 'white' : '#0f172a', lineHeight: 1.1, marginBottom: '1.5rem', letterSpacing: '-1px', transition: 'color 0.3s' }}>
                Sync Your Skills With <br />
                <span style={{ position: 'relative', display: 'inline-block' }}>
                  <span style={{ background: 'linear-gradient(90deg, #38bdf8, #00B4D8, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    Your Dream Career
                  </span>

                  {/* Floating Hero Ad with Bird Animation */}
                  <BirdAdPopup
                    adBanner={adBanner}
                    isDark={isDark}
                    onOpenModal={() => setIsPlansModalOpen(true)}
                  />
                </span>
              </h1>
              <p style={{ color: isDark ? '#94a3b8' : '#475569', fontSize: '1.25rem', marginBottom: '3rem', lineHeight: 1.6, maxWidth: 600, transition: 'color 0.3s' }}>
                The jobsync connects elite talent with top-tier companies seamlessly. Discover {jobs.length}+ opportunities tailored to your expertise.
              </p>
            </motion.div>

            {/* Search Box (Glass) */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} style={{ background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.9)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, borderRadius: 24, padding: '0.75rem', display: 'flex', gap: '0.5rem', boxShadow: isDark ? '0 25px 50px -12px rgba(0,0,0,0.5)' : '0 15px 30px rgba(0,0,0,0.05)', flexWrap: 'wrap', backdropFilter: 'blur(16px)', transition: 'all 0.3s' }}>
              <div className="search-input-container" style={{ flex: '1 1 180px', display: 'flex', alignItems: 'center', gap: 12, padding: '0.5rem 1rem' }}>
                <Search size={20} color="#64748b" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Job title, skill..."
                  style={{ border: 'none', outline: 'none', fontSize: '1rem', color: isDark ? 'white' : '#0f172a', background: 'transparent', width: '100%', padding: '0.5rem 0' }}
                  className={isDark ? "placeholder-slate-500" : "placeholder-slate-400"}
                />
              </div>
              <div className="search-input-container" style={{ flex: '1 1 140px', display: 'flex', alignItems: 'center', gap: 12, padding: '0.5rem 1rem' }}>
                <MapPin size={20} color="#64748b" />
                <input
                  value={locationFilter}
                  onChange={e => setLocationFilter(e.target.value)}
                  placeholder="Locality"
                  style={{ border: 'none', outline: 'none', fontSize: '1rem', color: isDark ? 'white' : '#0f172a', background: 'transparent', width: '100%', padding: '0.5rem 0' }}
                  className={isDark ? "placeholder-slate-500" : "placeholder-slate-400"}
                />
              </div>
              <div className="search-input-container" style={{ flex: '1 1 140px', display: 'flex', alignItems: 'center', gap: 12, padding: '0.5rem 1rem' }}>
                <select
                  value={departmentFilter}
                  onChange={e => setDepartmentFilter(e.target.value)}
                  style={{ border: 'none', outline: 'none', fontSize: '1rem', color: isDark ? (departmentFilter ? 'white' : '#64748b') : (departmentFilter ? '#0f172a' : '#94a3b8'), background: 'transparent', width: '100%', padding: '0.5rem 0', cursor: 'pointer' }}
                  className="appearance-none"
                >
                  <option value="" style={{ color: '#000' }}>All Depts</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d} style={{ color: '#000' }}>{d}</option>)}
                </select>
              </div>
              <button
                onClick={() => document.getElementById('jobs-list')?.scrollIntoView({ behavior: 'smooth' })}
                style={{ background: 'linear-gradient(135deg, #0ea5e9, #0077B6)', color: 'white', border: 'none', borderRadius: 16, padding: '0 2rem', fontWeight: 700, fontSize: '1rem', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s', height: '54px', flex: '1 1 auto' }}
                className="hover:shadow-[0_0_20px_rgba(14,165,233,0.5)] hover:scale-[1.02]"
              >
                Sync Jobs
              </button>
            </motion.div>

            {/* Quick Feature Launch Pills (Directly Under Search) */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} style={{ marginTop: '1.25rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Zap size={13} className="text-[#00B4D8]" /> Quick Tools:
              </span>

              {/* 1. Free AI Resume */}
              <Link
                href="/careers/ats-score"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '7px 14px',
                  borderRadius: 50,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  background: isDark ? 'rgba(0,180,216,0.14)' : 'rgba(0,119,182,0.08)',
                  border: `1px solid ${isDark ? 'rgba(0,180,216,0.35)' : 'rgba(0,119,182,0.22)'}`,
                  color: isDark ? '#38bdf8' : '#0077B6',
                  boxShadow: '0 2px 8px rgba(0,180,216,0.12)',
                  transition: 'all 0.2s'
                }}
                className="hover:scale-105 hover:shadow-md transition-all active:scale-95 group"
              >
                <FileText size={14} className="text-[#00B4D8] group-hover:scale-110 transition-transform" />
                <span>Free AI ATS Resume</span>
                <span style={{ fontSize: '0.65rem', fontWeight: 900, background: '#10B981', color: 'white', padding: '1px 6px', borderRadius: 10 }}>90+ Score</span>
              </Link>

              {/* 2. Live Portfolio */}
              <Link
                href="/careers/my-website"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '7px 14px',
                  borderRadius: 50,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  background: isDark ? 'rgba(99,102,241,0.14)' : 'rgba(99,102,241,0.08)',
                  border: `1px solid ${isDark ? 'rgba(99,102,241,0.35)' : 'rgba(99,102,241,0.22)'}`,
                  color: isDark ? '#a5b4fc' : '#4f46e5',
                  boxShadow: '0 2px 8px rgba(99,102,241,0.12)',
                  transition: 'all 0.2s'
                }}
                className="hover:scale-105 hover:shadow-md transition-all active:scale-95 group"
              >
                <Globe size={14} className="text-[#818CF8] group-hover:scale-110 transition-transform" />
                <span>Live Portfolio Website</span>
                <span style={{ fontSize: '0.65rem', fontWeight: 900, background: 'linear-gradient(135deg, #4f46e5, #818cf8)', color: 'white', padding: '1px 6px', borderRadius: 10 }}>Auto</span>
              </Link>

              {/* 3. AI Mock Interview */}
              <Link
                href="/careers/mock-interview"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '7px 14px',
                  borderRadius: 50,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  background: isDark ? 'rgba(245,158,11,0.14)' : 'rgba(245,158,11,0.08)',
                  border: `1px solid ${isDark ? 'rgba(245,158,11,0.35)' : 'rgba(245,158,11,0.22)'}`,
                  color: isDark ? '#fbbf24' : '#d97706',
                  boxShadow: '0 2px 8px rgba(245,158,11,0.12)',
                  transition: 'all 0.2s'
                }}
                className="hover:scale-105 hover:shadow-md transition-all active:scale-95 group"
              >
                <MessageSquare size={14} className="text-[#F59E0B] group-hover:scale-110 transition-transform" />
                <span>AI Mock Interview</span>
              </Link>

              {/* 4. Mega Job Fair Pass */}
              <Link
                href="/careers/mega-job-fair"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '7px 14px',
                  borderRadius: 50,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  background: isDark ? 'rgba(236,72,153,0.14)' : 'rgba(236,72,153,0.08)',
                  border: `1px solid ${isDark ? 'rgba(236,72,153,0.35)' : 'rgba(236,72,153,0.22)'}`,
                  color: isDark ? '#f472b6' : '#db2777',
                  boxShadow: '0 2px 8px rgba(236,72,153,0.12)',
                  transition: 'all 0.2s'
                }}
                className="hover:scale-105 hover:shadow-md transition-all active:scale-95 group"
              >
                <span style={{ fontSize: '0.9rem' }}>🎟️</span>
                <span>Mega Job Fair 2026</span>
                <span style={{ fontSize: '0.65rem', fontWeight: 900, background: '#10B981', color: 'white', padding: '1px 6px', borderRadius: 10 }}>Free Pass</span>
              </Link>

              {/* 5. Verified HR Contacts */}
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('hr-contacts-widget') || document.getElementById('how-it-works');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '7px 14px',
                  borderRadius: 50,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: isDark ? 'rgba(16,185,129,0.14)' : 'rgba(16,185,129,0.08)',
                  border: `1px solid ${isDark ? 'rgba(16,185,129,0.35)' : 'rgba(16,185,129,0.22)'}`,
                  color: isDark ? '#34d399' : '#059669',
                  boxShadow: '0 2px 8px rgba(16,185,129,0.12)',
                  transition: 'all 0.2s'
                }}
                className="hover:scale-105 hover:shadow-md transition-all active:scale-95 group"
              >
                <Phone size={14} className="text-[#10B981] group-hover:scale-110 transition-transform" />
                <span>Verified HR Contacts</span>
              </button>

              {/* 6. How It Works Guide */}
              <button
                type="button"
                onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 50,
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)'}`,
                  color: isDark ? '#ffffff' : '#0f172a',
                  transition: 'all 0.2s'
                }}
                className="hover:scale-105 hover:shadow-md transition-all active:scale-95"
              >
                <span>How It Works</span>
                <ArrowRight size={13} />
              </button>
            </motion.div>

            {/* Popular Tags */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} style={{ marginTop: '2rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Trending:</span>
              {['React', 'Node.js', 'Python', 'AWS', 'UI/UX'].map(tag => (
                <button key={tag} onClick={() => setSearch(tag)} style={{ background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`, color: isDark ? '#cbd5e1' : '#475569', borderRadius: 50, padding: '0.35rem 1rem', fontSize: '0.8125rem', cursor: 'pointer', fontWeight: 500, transition: 'all 0.2s' }} className="hover:bg-[#2563EB] hover:text-white">
                  {tag}
                </button>
              ))}
            </motion.div>
          </div>

          {/* Right Column: Puzzles Widget */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="hero-widget-container"
            style={{ width: '340px', flexShrink: 0 }}
          >
            <TechQuizWidget isDark={isDark} />
          </motion.div>
        </div>

        {/* Stats */}
        <motion.div className="stats-grid" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} style={{ maxWidth: 900, margin: '4rem 0 0', padding: '0' }}>
          {HERO_STATS.map(s => (
            <div key={s.label} style={{ textAlign: 'center', padding: '1.5rem', background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', borderRadius: 20, border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'}`, transition: 'all 0.3s' }}>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: isDark ? 'white' : '#0f172a', marginBottom: 4, transition: 'color 0.3s' }}>{s.value}</div>
              <div style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: 500 }}>{s.label}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ===== 4-STEP VISUAL WORKFLOW CARDS SECTION ===== */}
      <section id="how-it-works" style={{ maxWidth: 1320, margin: '0 auto', padding: '1rem 1.5rem 5rem', position: 'relative' }}>
        {/* Section Header */}
        <div style={{ textAlign: 'center', maxWidth: 760, margin: '0 auto 3rem' }}>
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 16px',
              borderRadius: 100,
              background: isDark ? 'rgba(0,180,216,0.12)' : 'rgba(0,119,182,0.08)',
              border: `1px solid ${isDark ? 'rgba(0,180,216,0.3)' : 'rgba(0,119,182,0.2)'}`,
              color: '#00B4D8',
              fontSize: '0.8rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '1rem'
            }}
          >
            <Briefcase size={14} /> 4-Step Career Launchpad • How It Works
          </motion.div>

          <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', fontWeight: 900, color: isDark ? 'white' : '#0f172a', letterSpacing: '-0.03em', lineHeight: 1.2, margin: '0 0 1rem' }}>
            Your 4-Step Path to Landing Your Dream Job
          </h2>
          <p style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '1.05rem', lineHeight: 1.6, margin: 0 }}>
            New to GoJobSync? Follow this simple 4-step workflow to build an ATS resume, get your automatic personal portfolio website, apply to 500+ top companies, and crack interviews.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1.5rem',
          position: 'relative'
        }}>
          {/* STEP 1: ATS Resume */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.1 }}
            style={{
              background: isDark ? 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)' : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
              border: `1px solid ${isDark ? 'rgba(0,180,216,0.25)' : 'rgba(0,119,182,0.18)'}`,
              borderRadius: 24,
              padding: '2rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '100%',
              minHeight: '430px',
              position: 'relative',
              boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.3)' : '0 10px 30px rgba(0,119,182,0.06)'
            }}
            className="hover:scale-[1.02] hover:-translate-y-1 transition-all group"
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', minHeight: '52px' }}>
                <div style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #0077B6, #00B4D8)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  boxShadow: '0 8px 20px rgba(0,180,216,0.35)'
                }}>
                  <FileText size={26} />
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: '4px 10px',
                  borderRadius: 100,
                  background: 'rgba(0,180,216,0.15)',
                  color: '#00B4D8',
                  border: '1px solid rgba(0,180,216,0.3)'
                }}>
                  Step 01 • Free
                </span>
              </div>

              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: '0 0 0.5rem', minHeight: '3.2rem', display: 'flex', alignItems: 'center' }}>
                Build Free AI ATS Resume
              </h3>
              <p style={{ fontSize: '0.88rem', color: isDark ? '#94a3b8' : '#64748b', lineHeight: 1.6, margin: '0 0 1.25rem', minHeight: '4.8rem' }}>
                Generate a 90+ score ATS-proof resume PDF in minutes. Optimized for top corporate applicant tracking systems with keyword suggestions.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginBottom: '1.5rem', minHeight: '1.5rem', marginTop: 'auto' }}>
                <CheckCircle2 size={14} /> 90+ ATS Score Guarantee
              </div>
            </div>

            <Link
              href="/careers/ats-score"
              style={{
                width: '100%',
                minHeight: '48px',
                height: '48px',
                boxSizing: 'border-box',
                padding: '0.85rem',
                borderRadius: 14,
                background: 'linear-gradient(135deg, #0077B6, #00B4D8)',
                color: 'white',
                fontWeight: 800,
                fontSize: '0.9rem',
                textAlign: 'center',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 4px 15px rgba(0,180,216,0.3)'
              }}
              className="hover:opacity-95 active:scale-95 transition-all"
            >
              <span>Build Free Resume</span>
              <ArrowRight size={15} />
            </Link>
          </motion.div>

          {/* STEP 2: Live Portfolio */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.2 }}
            style={{
              background: isDark ? 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)' : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
              border: `1px solid ${isDark ? 'rgba(99,102,241,0.25)' : 'rgba(99,102,241,0.18)'}`,
              borderRadius: 24,
              padding: '2rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '100%',
              minHeight: '430px',
              position: 'relative',
              boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.3)' : '0 10px 30px rgba(99,102,241,0.06)'
            }}
            className="hover:scale-[1.02] hover:-translate-y-1 transition-all group"
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', minHeight: '52px' }}>
                <div style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #4F46E5, #6366F1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  boxShadow: '0 8px 20px rgba(99,102,241,0.35)'
                }}>
                  <Globe size={26} />
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: '4px 10px',
                  borderRadius: 100,
                  background: 'rgba(99,102,241,0.15)',
                  color: '#818CF8',
                  border: '1px solid rgba(99,102,241,0.3)'
                }}>
                  Step 02 • Auto Sync
                </span>
              </div>

              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: '0 0 0.5rem', minHeight: '3.2rem', display: 'flex', alignItems: 'center' }}>
                Auto Live Portfolio
              </h3>
              <p style={{ fontSize: '0.88rem', color: isDark ? '#94a3b8' : '#64748b', lineHeight: 1.6, margin: '0 0 1.25rem', minHeight: '4.8rem' }}>
                Your resume details auto-generate a sleek, live portfolio website (<code>gojobsync.com/portfolio/your-name</code>). Share your projects, video intro, and skills.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginBottom: '1.5rem', minHeight: '1.5rem', marginTop: 'auto' }}>
                <CheckCircle2 size={14} /> Live Public Link Generated
              </div>
            </div>

            <Link
              href="/careers/my-website"
              style={{
                width: '100%',
                minHeight: '48px',
                height: '48px',
                boxSizing: 'border-box',
                padding: '0.85rem',
                borderRadius: 14,
                background: 'linear-gradient(135deg, #4F46E5, #6366F1)',
                color: 'white',
                fontWeight: 800,
                fontSize: '0.9rem',
                textAlign: 'center',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 4px 15px rgba(99,102,241,0.3)'
              }}
              className="hover:opacity-95 active:scale-95 transition-all"
            >
              <span>View Portfolio Website</span>
              <ArrowRight size={15} />
            </Link>
          </motion.div>

          {/* STEP 3: Apply to 500+ Jobs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.3 }}
            style={{
              background: isDark ? 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)' : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
              border: `1px solid ${isDark ? 'rgba(16,185,129,0.25)' : 'rgba(16,185,129,0.18)'}`,
              borderRadius: 24,
              padding: '2rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '100%',
              minHeight: '430px',
              position: 'relative',
              boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.3)' : '0 10px 30px rgba(16,185,129,0.06)'
            }}
            className="hover:scale-[1.02] hover:-translate-y-1 transition-all group"
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', minHeight: '52px' }}>
                <div style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #059669, #10B981)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  boxShadow: '0 8px 20px rgba(16,185,129,0.35)'
                }}>
                  <Briefcase size={26} />
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: '4px 10px',
                  borderRadius: 100,
                  background: 'rgba(16,185,129,0.15)',
                  color: '#10B981',
                  border: '1px solid rgba(16,185,129,0.3)'
                }}>
                  Step 03 • 1-Click Apply
                </span>
              </div>

              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: '0 0 0.5rem', minHeight: '3.2rem', display: 'flex', alignItems: 'center' }}>
                Explore & Sync Jobs
              </h3>
              <p style={{ fontSize: '0.88rem', color: isDark ? '#94a3b8' : '#64748b', lineHeight: 1.6, margin: '0 0 1.25rem', minHeight: '4.8rem' }}>
                Browse 500+ active openings across Software, Engineering, Banking, and Sales. One-click apply using your synced profile data.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginBottom: '1.5rem', minHeight: '1.5rem', marginTop: 'auto' }}>
                <CheckCircle2 size={14} /> 500+ Verified Companies
              </div>
            </div>

            <button
              onClick={() => document.getElementById('jobs-list')?.scrollIntoView({ behavior: 'smooth' })}
              style={{
                width: '100%',
                minHeight: '48px',
                height: '48px',
                boxSizing: 'border-box',
                padding: '0.85rem',
                borderRadius: 14,
                background: 'linear-gradient(135deg, #059669, #10B981)',
                color: 'white',
                fontWeight: 800,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'center',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 4px 15px rgba(16,185,129,0.3)'
              }}
              className="hover:opacity-95 active:scale-95 transition-all"
            >
              <span>Explore Latest Jobs</span>
              <ArrowRight size={15} />
            </button>
          </motion.div>

          {/* STEP 4: Mock Interview & HR */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.4 }}
            style={{
              background: isDark ? 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)' : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
              border: `1px solid ${isDark ? 'rgba(245,158,11,0.25)' : 'rgba(245,158,11,0.18)'}`,
              borderRadius: 24,
              padding: '2rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '100%',
              minHeight: '430px',
              position: 'relative',
              boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.3)' : '0 10px 30px rgba(245,158,11,0.06)'
            }}
            className="hover:scale-[1.02] hover:-translate-y-1 transition-all group"
          >
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', minHeight: '52px' }}>
                <div style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #D97706, #F59E0B)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  boxShadow: '0 8px 20px rgba(245,158,11,0.35)'
                }}>
                  <MessageSquare size={26} />
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: '4px 10px',
                  borderRadius: 100,
                  background: 'rgba(245,158,11,0.15)',
                  color: '#F59E0B',
                  border: '1px solid rgba(245,158,11,0.3)'
                }}>
                  Step 04 • Interview Ready
                </span>
              </div>

              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: '0 0 0.5rem', minHeight: '3.2rem', display: 'flex', alignItems: 'center' }}>
                AI Mock & HR Connect
              </h3>
              <p style={{ fontSize: '0.88rem', color: isDark ? '#94a3b8' : '#64748b', lineHeight: 1.6, margin: '0 0 1.25rem', minHeight: '4.8rem' }}>
                Practice real technical and HR questions with instant AI feedback. Connect directly with hiring managers via verified WhatsApp/Email contacts.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginBottom: '1.5rem', minHeight: '1.5rem', marginTop: 'auto' }}>
                <CheckCircle2 size={14} /> Direct Recruiter Access
              </div>
            </div>

            <Link
              href="/careers/mock-interview"
              style={{
                width: '100%',
                minHeight: '48px',
                height: '48px',
                boxSizing: 'border-box',
                padding: '0.85rem',
                borderRadius: 14,
                background: 'linear-gradient(135deg, #D97706, #F59E0B)',
                color: 'white',
                fontWeight: 800,
                fontSize: '0.9rem',
                textAlign: 'center',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 4px 15px rgba(245,158,11,0.3)'
              }}
              className="hover:opacity-95 active:scale-95 transition-all"
            >
              <span>Practice AI Mock Interview</span>
              <ArrowRight size={15} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ===== UPGRADE BANNER ===== */}
      {adBanner && (
        <section style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem 4rem' }}>
          <div
            onClick={() => setIsPlansModalOpen(true)}
            style={{
              background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.1), rgba(0, 119, 182, 0.2))',
              border: `1px solid ${isDark ? 'rgba(14, 165, 233, 0.3)' : 'rgba(14, 165, 233, 0.5)'}`,
              borderRadius: 24,
              padding: '2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1.5rem',
              cursor: 'pointer',
              transition: 'all 0.3s'
            }}
            className="hover:scale-[1.01] hover:shadow-[0_10px_30px_rgba(14,165,233,0.15)] group"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{ background: 'linear-gradient(135deg, #0ea5e9, #0077B6)', width: 60, height: 60, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Zap size={30} color="white" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ background: '#f59e0b', color: 'white', fontSize: '0.7rem', fontWeight: 800, padding: '2px 8px', borderRadius: 10, textTransform: 'uppercase' }}>{adBanner.badgeText}</span>
                  <span style={{ color: isDark ? '#94a3b8' : '#475569', fontSize: '0.9rem', fontWeight: 600 }}>{adBanner.subText}</span>
                </div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: 0 }}>{adBanner.title}</h3>
              </div>
            </div>
            <button
              style={{
                background: '#057B95',
                color: 'white',
                border: 'none',
                borderRadius: 12,
                padding: '0.75rem 1.5rem',
                fontWeight: 700,
                fontSize: '1rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                transition: 'transform 0.2s'
              }}
              className="group-hover:scale-105"
            >
              View Package <ChevronRight size={18} />
            </button>
          </div>
        </section>
      )}

      {/* ===== PREMIUM HR CONTACTS WIDGET ===== */}
      {candidate && (
        <MatchedHRContactsWidget
          candidate={candidate}
          isDark={isDark}
          onUpgrade={() => {
            setIsPlansModalOpen(true);
          }}
        />
      )}

      {/* ===== AI RECOMMENDED JOBS (CRM LINKED) ===== */}
      {candidate && recommendedJobs.length > 0 && (
        <section style={{ maxWidth: 1280, margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(139, 92, 246, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={20} color="#00B4D8" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', letterSpacing: '-0.5px', transition: 'color 0.3s' }}>Recommended For You</h2>
              <p style={{ color: isDark ? '#94a3b8' : '#475569', fontSize: '0.95rem' }}>Based on your skills & profile</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 350px), 1fr))', gap: '1.5rem' }}>
            {recommendedJobs.slice(0, 3).map((job, idx) => (
              <JobCard key={job.id} job={job} candidate={candidate} delay={idx * 0.1} isRecommended={true} isDark={isDark} />
            ))}
          </div>
        </section>
      )}

      {/* ===== CATEGORIES ===== */}
      {categories.length > 0 && (
        <section style={{ maxWidth: 1280, margin: '0 auto', padding: '2rem 1.5rem 5rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', marginBottom: 12, letterSpacing: '-0.5px', transition: 'color 0.3s' }}>Explore by Industry</h2>
            <p style={{ color: isDark ? '#94a3b8' : '#475569', fontSize: '1.1rem' }}>Find your niche across {categories.length} specialized sectors</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '1.25rem' }}>
            {categories.map((cat, idx) => (
              <motion.button
                key={cat.industry}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => setSearch(cat.industry)}
                style={{
                  background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
                  borderRadius: 20,
                  padding: '2rem 1.25rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: isDark ? 'none' : '0 4px 12px rgba(0,0,0,0.02)'
                }}
                className="hover:border-[#2563EB]/50 hover:shadow-[0_10px_30px_rgba(14,165,233,0.15)] group"
              >
                <div style={{ width: 56, height: 56, borderRadius: 16, background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: '#00B4D8', transition: 'all 0.3s' }} className="group-hover:scale-110 group-hover:bg-[#2563EB]/10">
                  {CATEGORY_ICONS[cat.industry] || <Briefcase size={26} />}
                </div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: isDark ? 'white' : '#1e293b', marginBottom: 6, transition: 'color 0.3s' }}>{cat.industry}</div>
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{cat.count} Opportunity{cat.count !== 1 ? 's' : ''}</div>
              </motion.button>
            ))}
          </div>
        </section>
      )}

      {/* ===== ALL JOBS LIST ===== */}
      <section id="jobs-list" style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem 6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyItems: 'space-between', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', marginBottom: 8, letterSpacing: '-0.5px', transition: 'color 0.3s' }}>Latest Openings</h2>
            <p style={{ color: isDark ? '#94a3b8' : '#475569', fontSize: '1rem' }}>
              Showing {filtered.length} position{filtered.length !== 1 ? 's' : ''}{search ? ` for "${search}"` : ''}
            </p>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '5rem', color: '#64748b' }}>
            <div style={{ width: 50, height: 50, borderWidth: '3px', borderStyle: 'solid', borderBottomColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)', borderLeftColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)', borderRightColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)', borderTopColor: '#00B4D8', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1.5rem' }} />
            <p style={{ fontSize: '1.1rem', fontWeight: 500 }}>Syncing Jobs...</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))', gap: '1.5rem' }}>
            <AnimatePresence>
              {filtered.map((job, idx) => (
                <JobCard key={job.id} job={job} candidate={candidate} delay={Math.min(idx * 0.05, 0.5)} isDark={isDark} />
              ))}
            </AnimatePresence>

            {filtered.length === 0 && !loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ gridColumn: '1/-1', textAlign: 'center', padding: '6rem 2rem', background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)', borderRadius: 24, border: `1px dashed ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}` }}>
                <Search size={48} color="#475569" style={{ margin: '0 auto 1.5rem' }} />
                <p style={{ fontSize: '1.25rem', fontWeight: 700, color: isDark ? 'white' : '#0f172a', marginBottom: 8 }}>No matches found</p>
                <p style={{ fontSize: '0.95rem', color: isDark ? '#94a3b8' : '#475569', marginBottom: 24 }}>Try adjusting your search or location filters to find what you're looking for.</p>
                <button onClick={() => { setSearch(''); setLocationFilter(''); setDepartmentFilter(''); }} style={{ padding: '0.75rem 2rem', background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', color: isDark ? 'white' : '#1e293b', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }} className="hover:bg-white/20">Clear All Filters</button>
              </motion.div>
            )}
          </div>
        )}
      </section>

      {/* ===== JOIN BANNER ===== */}
      {!candidate && (
        <section style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem 6rem' }}>
          <div style={{ background: 'var(--gradient-hero)', borderRadius: 32, padding: '4rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2rem', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'relative', zIndex: 2 }}>
              <h2 style={{ color: 'white', fontSize: '2.5rem', fontWeight: 900, marginBottom: 12, letterSpacing: '-1px' }}>Ready to level up?</h2>
              <p style={{ color: 'var(--color-accent-tint-alt)', fontSize: '1.125rem', maxWidth: 500 }}>Create your GoJobSync profile today. Upload your resume and let our AI match you with perfect opportunities instantly.</p>
            </div>
            <Link href="/careers/register" style={{ position: 'relative', zIndex: 2, background: 'var(--color-primary)', color: 'white', padding: '1rem 2.5rem', borderRadius: 16, fontWeight: 800, fontSize: '1.125rem', textDecoration: 'none', boxShadow: '0 10px 30px rgba(7,31,69,0.25)', display: 'flex', alignItems: 'center', gap: 10, transition: 'background-color 0.2s' }} className="hover:bg-[var(--color-primary-hover)]">
              Create Profile <ArrowRight size={20} />
            </Link>
          </div>
        </section>
      )}

      {/* ===== FOOTER ===== */}
      <footer style={{ background: 'var(--color-navy-footer)', color: 'var(--color-accent-tint-alt)', padding: '4rem 2rem 2rem', borderTop: '1px solid var(--color-navy-inner-border)', transition: 'all 0.3s' }}>
        <div className="footer-content" style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Image src="/gojobsync-logo.png" alt="GoJobSync Logo" width={28} height={28} style={{ objectFit: 'contain' }} />
            <span style={{ fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.5px', color: 'white' }}>GoJob<span style={{ color: 'var(--color-accent-tint)' }}>Sync</span></span>
          </div>

        </div>
        <div style={{ maxWidth: 1280, margin: '2rem auto 0', textAlign: 'center', fontSize: '0.85rem', borderTop: '1px solid var(--color-navy-inner-border)', paddingTop: '2rem', color: 'var(--color-text-muted)' }}>
          © 2026 GoJobSync. All rights reserved.
        </div>
      </footer>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Hide desktop nav on mobile */
        @media(max-width:768px) { 
          .hidden-mobile { display: none !important; } 
          .floating-quiz { display: none !important; }
        }
        input::placeholder { color: #64748b; }
        
        .brand-text { display: inline; }
        .search-input-container {
          border-right: 1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'};
        }
        .stats-grid {
          display: grid !important;
          grid-template-columns: repeat(4, 1fr) !important;
          gap: 1rem !important;
        }
        
        @media(max-width: 768px) {
          /* Hero section */
          section[style*="paddingTop: '140px'"],
          section { padding-left: 1rem !important; padding-right: 1rem !important; }
          .hero-container {
            flex-direction: column !important;
            gap: 2.5rem !important;
          }
          .hero-widget-container {
            width: 100% !important;
            max-width: 400px !important;
            margin: 0 auto !important;
          }
          
          /* Search box — stack inputs vertically */
          .search-input-container {
            border-right: none !important;
            border-bottom: 1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'} !important;
            padding-bottom: 0.75rem !important;
            flex: 1 1 100% !important;
          }

          /* Job grids — single column */
          [style*="minmax(350px"] {
            grid-template-columns: 1fr !important;
          }
          [style*="minmax(320px"] {
            grid-template-columns: 1fr !important;
          }
          [style*="minmax(280px"] {
            grid-template-columns: 1fr !important;
          }
          [style*="minmax(190px"] {
            grid-template-columns: repeat(2, 1fr) !important;
          }

          /* Footer */
          .footer-content {
            flex-direction: column !important;
            text-align: center !important;
            justify-content: center !important;
          }
        }

        @media(max-width: 640px) {
          .brand-text { display: none !important; }
          .stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 0.75rem !important;
            margin-top: 2rem !important;
          }
          .footer-content {
            flex-direction: column !important;
            text-align: center !important;
            justify-content: center !important;
          }
          /* Category cards — 2 per row on small phones */
          [style*="minmax(190px"] {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 0.75rem !important;
          }
          /* Job apply button full width on tiny screens */
          [style*="linear-gradient(135deg, #0ea5e9"] {
            width: 100%;
            justify-content: center;
          }
        }

        @media(max-width: 400px) {
          .stats-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 0.5rem !important;
          }
        }
      `}</style>

      <UpgradeModal isOpen={isPlansModalOpen} onClose={() => setIsPlansModalOpen(false)} lockedFeatureName="AI Mock Interview" />
    </div>
  );
}

function JobCard({ job, candidate, delay = 0, isRecommended = false, isDark = true }: { job: any; candidate: any, delay?: number, isRecommended?: boolean, isDark?: boolean }) {
  const router = useRouter();
  const { appliedJobs, applyToJob, requireCompleteProfile } = useCandidateAuth();
  const [applying, setApplying] = useState(false);
  const applied = appliedJobs?.has(job.id) || false;

  const applyInfo = parseJobApplyInfo(job.description);
  const isExternal = applyInfo.isExternal;
  const externalUrl = applyInfo.applyUrl;

  const handleApply = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (isExternal && externalUrl) {
      if (candidate) {
        applyToJob(job.id).catch(() => { });
      }
      window.open(externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (!candidate) { router.push('/careers/login'); return; }

    requireCompleteProfile(async () => {
      setApplying(true);
      await applyToJob(job.id);
      setApplying(false);
    });
  };

  const companyInitial = (job.client?.companyName || 'C')[0].toUpperCase();
  const hue = job.client?.companyName ? [...job.client.companyName].reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360 : 200;

  const jLocation = formatLocation(job.location);

  return (
    <Link href={`/careers/jobs/${job.id}`} style={{ textDecoration: 'none', display: 'block' }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.4, delay }}
        style={{
          background: isDark ? 'var(--color-navy-inner)' : 'var(--color-card-bg)',
          border: `1px solid ${isDark ? 'var(--color-navy-inner-border)' : 'var(--color-border)'}`,
          borderRadius: 24,
          padding: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
          cursor: 'pointer',
          boxShadow: 'var(--shadow-card)',
          transition: 'all 0.2s ease',
          height: '100%'
        }}
        className="hover:border-[var(--color-primary)] hover:-translate-y-1 transition-all duration-200"
      >
        {isRecommended && (
          <div style={{ position: 'absolute', top: 0, right: 0, background: 'var(--color-accent-tint)', color: 'var(--color-accent-tint-text)', padding: '0.3rem 1rem', fontSize: '0.75rem', fontWeight: 700, borderBottomLeftRadius: 16 }}>
            {job.matchPercentage ? `${job.matchPercentage}% Match` : 'Recommended'}
          </div>
        )}

        {/* Company header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: 'var(--color-accent-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-accent-tint-text)', fontWeight: 800, fontSize: '1.25rem', flexShrink: 0, border: '1px solid var(--color-border)' }}>
              {companyInitial}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: isDark ? 'white' : 'var(--color-heading)', marginBottom: 4, transition: 'color 0.3s' }}>{job.client?.companyName || 'Confidential'}</div>
              <div style={{ fontSize: '0.85rem', color: isDark ? '#94a3b8' : 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 6, transition: 'color 0.3s' }}>
                <MapPin size={12} color="var(--color-text-muted)" />{jLocation}
              </div>
            </div>
          </div>
        </div>

        {/* Application Method Badge (Indeed style) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: '0.75rem' }}>
          {isExternal ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#3b82f6', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)', padding: '0.15rem 0.6rem', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700 }}>
              <Globe size={11} /> Apply on company site
            </span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#10b981', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', padding: '0.15rem 0.6rem', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700 }}>
              <Zap size={11} /> Easily apply
            </span>
          )}
        </div>

        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: isDark ? 'white' : 'var(--color-heading)', marginBottom: '1rem', lineHeight: 1.4, letterSpacing: '-0.3px', transition: 'color 0.3s' }}>{job.title}</h3>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
          {job.skills?.slice(0, 4).map((skill: string) => (
            <span key={skill} style={{ background: isDark ? 'var(--color-navy-800)' : 'var(--color-track-bg)', color: isDark ? '#cbd5e1' : 'var(--color-text-body)', borderRadius: 8, padding: '0.25rem 0.75rem', fontSize: '0.75rem', fontWeight: 600 }}>{skill}</span>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.85rem', color: isDark ? '#94a3b8' : 'var(--color-text-muted)', marginBottom: '1.5rem', transition: 'color 0.3s' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Briefcase size={14} color="var(--color-text-muted)" />{job.experience}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--color-accent-tint)', color: 'var(--color-accent-tint-text)', padding: '2px 10px', borderRadius: 999, fontWeight: 700 }}><DollarSign size={14} color="var(--color-accent-tint-text)" />{job.salaryRange}</span>
        </div>

        <div style={{ marginTop: 'auto', borderTop: `1px solid ${isDark ? 'var(--color-navy-inner-border)' : 'var(--color-border)'}`, paddingTop: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'all 0.3s' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>
            <Clock size={14} /> Recently Updated
          </span>

          {applied ? (
            <span style={{ color: '#34d399', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(52,211,153,0.1)', padding: '0.4rem 1rem', borderRadius: 10 }}>
              ✓ {isExternal ? 'Applied on Site' : 'Applied'}
            </span>
          ) : isExternal ? (
            <button
              onClick={handleApply}
              style={{
                background: 'var(--color-primary)',
                color: 'white',
                border: 'none', borderRadius: 10, padding: '0.5rem 1.15rem',
                fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                transition: 'background-color 0.2s', boxShadow: 'var(--shadow-card)',
                display: 'inline-flex', alignItems: 'center', gap: 5
              }}
              className="hover:bg-[var(--color-primary-hover)]"
              title={`Apply directly on ${job.client?.companyName || 'company'} careers page`}
            >
              <span>Apply on Site</span>
              <ExternalLink size={13} />
            </button>
          ) : (
            <button
              onClick={handleApply}
              disabled={applying}
              style={{
                background: applying ? 'var(--color-track-bg)' : 'var(--color-primary)',
                color: applying ? 'var(--color-text-muted)' : 'white',
                border: 'none', borderRadius: 10, padding: '0.5rem 1.25rem',
                fontWeight: 700, fontSize: '0.85rem', cursor: applying ? 'wait' : 'pointer',
                transition: 'background-color 0.2s', boxShadow: applying ? 'none' : 'var(--shadow-card)',
              }}
              className={!applying ? "hover:bg-[var(--color-primary-hover)]" : ""}
            >
              {applying ? 'Sending...' : 'Apply Now'}
            </button>
          )}
        </div>
      </motion.div>
    </Link>
  );
}
