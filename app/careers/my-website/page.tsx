'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '../DashboardLayout';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { Copy, ExternalLink, Globe, Loader2, ArrowLeft, Share2, Check, Smartphone, Laptop, MessageCircle, FileText, CheckCircle2, ArrowRight, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { usePortalTheme } from '@/context/PortalThemeContext';
import { motion } from 'framer-motion';

export default function MyWebsitePage() {
  const { candidate, isLoading } = useCandidateAuth();
  const { isDark } = usePortalTheme();
  const router = useRouter();
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (candidate) {
      fetch(`/api/candidate-auth/profile?id=${candidate.id}`)
        .then(res => res.json())
        .then(data => {
          setSlug(data.portfolioSlug || '');
          setLoading(false);
        })
        .catch(console.error);
    }
  }, [candidate]);

  if (isLoading || loading) {
    return (
      <DashboardLayout>
        <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 size={36} color="#00B4D8" style={{ animation: 'spin 1s linear infinite' }} />
        </div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </DashboardLayout>
    );
  }

  if (!slug) {
    return (
      <DashboardLayout>
        <div style={{ maxWidth: 880, margin: '2rem auto', padding: '0 1rem' }}>
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
            {/* Back button */}
            <button
              onClick={() => router.back()}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: 'none', border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)'}`,
                color: isDark ? '#94a3b8' : '#64748b', borderRadius: 10,
                padding: '0.5rem 1rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600,
                marginBottom: '1.25rem', transition: 'all 0.2s'
              }}
              className="hover:border-sky-400/40 hover:text-sky-400"
            >
              <ArrowLeft size={16} /> Back
            </button>

            {/* Main Guidance Hero Card */}
            <div style={{
              background: isDark ? 'linear-gradient(135deg, rgba(0,119,182,0.18), rgba(99,102,241,0.14))' : 'linear-gradient(135deg, rgba(0,119,182,0.08), rgba(99,102,241,0.06))',
              border: `1px solid ${isDark ? 'rgba(0,180,216,0.35)' : 'rgba(0,119,182,0.25)'}`,
              borderRadius: 24,
              padding: '2.5rem 2rem',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Badge */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', borderRadius: 100,
                background: 'linear-gradient(135deg, #0077B6, #00B4D8)',
                color: 'white', fontSize: '0.8rem', fontWeight: 800,
                letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '1.25rem',
                boxShadow: '0 4px 15px rgba(0,180,216,0.3)'
              }}>
                <Zap size={14} /> 2-in-1 Automatic Flow
              </div>

              <h1 style={{ color: isDark ? 'white' : '#0f172a', fontWeight: 900, fontSize: '1.85rem', marginBottom: '0.75rem', lineHeight: 1.3 }}>
                Generate Free AI Resume ➔ Your Portfolio is Created Automatically!
              </h1>

              <p style={{ color: isDark ? '#cbd5e1' : '#475569', fontSize: '1rem', lineHeight: 1.7, maxWidth: 680, margin: '0 auto 2rem' }}>
                You don{"'"}t need to manually design or code a website. When you generate your <strong>Free AI ATS Resume</strong>, our system automatically compiles your profile, skills, work experience, and projects into a live <strong>Personal Portfolio Website</strong> (<code style={{ color: '#00B4D8', fontWeight: 700 }}>gojobsync.com/portfolio/your-name</code>)!
              </p>

              {/* 3 Steps Visual Cards */}
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem', marginBottom: '2.25rem', textAlign: 'left'
              }}>
                <div style={{
                  background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.85)',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
                  borderRadius: 16, padding: '1.25rem'
                }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: '#0077B6', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', marginBottom: 12 }}>
                    1
                  </div>
                  <h4 style={{ color: isDark ? 'white' : '#0f172a', fontWeight: 700, fontSize: '0.95rem', margin: '0 0 6px' }}>
                    Open Free AI Resume
                  </h4>
                  <p style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.82rem', margin: 0, lineHeight: 1.5 }}>
                    Enter your headline, skills, education, and experience or upload your existing resume.
                  </p>
                </div>

                <div style={{
                  background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.85)',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
                  borderRadius: 16, padding: '1.25rem'
                }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: '#6366F1', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', marginBottom: 12 }}>
                    2
                  </div>
                  <h4 style={{ color: isDark ? 'white' : '#0f172a', fontWeight: 700, fontSize: '0.95rem', margin: '0 0 6px' }}>
                    Click Generate Resume
                  </h4>
                  <p style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.82rem', margin: 0, lineHeight: 1.5 }}>
                    Our AI builds your 90+ score ATS resume PDF and sends it directly to your email.
                  </p>
                </div>

                <div style={{
                  background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.85)',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
                  borderRadius: 16, padding: '1.25rem'
                }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: '#10B981', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', marginBottom: 12 }}>
                    3
                  </div>
                  <h4 style={{ color: isDark ? 'white' : '#0f172a', fontWeight: 700, fontSize: '0.95rem', margin: '0 0 6px' }}>
                    Live Portfolio Ready!
                  </h4>
                  <p style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.82rem', margin: 0, lineHeight: 1.5 }}>
                    Your personal portfolio website is generated automatically with a public shareable URL.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center' }}>
                <button
                  id="portfolio-build-resume-btn"
                  onClick={() => router.push('/careers/ats-score')}
                  style={{
                    padding: '0.95rem 2rem', borderRadius: 14,
                    background: 'linear-gradient(135deg, #0077B6 0%, #00B4D8 100%)',
                    border: 'none', color: 'white', fontWeight: 800, fontSize: '1rem',
                    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 10,
                    boxShadow: '0 6px 25px rgba(0,180,216,0.35)', transition: 'all 0.2s'
                  }}
                  className="hover:scale-[1.02] active:scale-[0.98]"
                >
                  <FileText size={18} />
                  <span>Generate Free AI Resume to Build Portfolio</span>
                  <ArrowRight size={16} />
                </button>

                <button
                  onClick={() => router.push('/careers/portfolio')}
                  style={{
                    padding: '0.95rem 1.75rem', borderRadius: 14,
                    background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)'}`,
                    color: isDark ? 'white' : '#0f172a', fontWeight: 700, fontSize: '0.95rem',
                    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8
                  }}
                  className="hover:bg-slate-500/10"
                >
                  <Globe size={18} color="#00B4D8" />
                  <span>Configure Video & Social Links</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </DashboardLayout>
    );
  }

  // Always generate the public live URL so anyone can open it on mobile & laptop
  const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const publicBaseUrl = isLocal ? 'https://www.gojobsync.com' : (typeof window !== 'undefined' ? window.location.origin : 'https://www.gojobsync.com');
  const publicUrl = `${publicBaseUrl}/portfolio/${slug}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${candidate?.name || 'Professional'} Portfolio | GoJobSync`,
          text: `Check out my verified professional portfolio website:`,
          url: publicUrl,
        });
        return;
      } catch (err) {
        // User cancelled or share failed, fallback to copy
      }
    }
    handleCopy();
  };

  const whatsappShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `Hi! Check out my professional portfolio on GoJobSync:\n${publicUrl}`
  )}`;

  return (
    <DashboardLayout>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>

          {/* Back Button */}
          <button
            onClick={() => router.back()}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: 'none', border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)'}`,
              color: isDark ? '#94a3b8' : '#64748b', borderRadius: 10,
              padding: '0.5rem 1rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600,
              marginBottom: '1.25rem', transition: 'all 0.2s'
            }}
            className="hover:border-sky-400/40 hover:text-sky-400"
          >
            <ArrowLeft size={16} /> Back
          </button>

          {/* Top Banner Card */}
          <div style={{ 
            marginBottom: '1.5rem', background: isDark ? 'linear-gradient(135deg, rgba(0,180,216,0.12), rgba(124,58,237,0.08))' : 'linear-gradient(135deg, rgba(0,119,182,0.06), rgba(124,58,237,0.04))', 
            border: `1px solid ${isDark ? 'rgba(0,180,216,0.3)' : 'rgba(0,119,182,0.2)'}`,
            padding: '1.75rem', borderRadius: 20 
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 100, background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981', fontSize: '0.78rem', fontWeight: 700, marginBottom: 8 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 6px #10b981' }} />
                  Public & Live Globally
                </div>
                <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Globe size={24} color="#00B4D8" /> Your Premium Portfolio
                </h1>
                <p style={{ margin: '0.4rem 0 0', color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span>Works on any device:</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600 }}>
                    <Smartphone size={14} color="#00B4D8" /> Mobile
                  </span>
                  <span>•</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600 }}>
                    <Laptop size={14} color="#8b5cf6" /> Laptop / PC
                  </span>
                  <span>(No sign-in required for recruiters)</span>
                </p>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button 
                  onClick={handleCopy} 
                  style={{ 
                    display: 'flex', alignItems: 'center', gap: '0.5rem', 
                    background: copied ? '#10b981' : 'linear-gradient(135deg, #0077B6, #00B4D8)', color: 'white', 
                    border: 'none', padding: '0.75rem 1.25rem', borderRadius: 12, cursor: 'pointer', fontWeight: 700,
                    boxShadow: '0 4px 15px rgba(0,180,216,0.25)', transition: 'all 0.2s', fontSize: '0.9rem'
                  }}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Public URL Copied!' : 'Copy Public Link'}
                </button>

                <a 
                  href={whatsappShareUrl} 
                  target="_blank" 
                  rel="noreferrer" 
                  style={{ 
                    display: 'flex', alignItems: 'center', gap: '0.5rem', 
                    background: '#25D366', color: 'white', textDecoration: 'none',
                    padding: '0.75rem 1.15rem', borderRadius: 12, fontWeight: 700,
                    boxShadow: '0 4px 15px rgba(37,211,102,0.25)', fontSize: '0.9rem'
                  }}
                >
                  <MessageCircle size={16} /> WhatsApp
                </a>

                <button 
                  onClick={handleShare} 
                  style={{ 
                    display: 'flex', alignItems: 'center', gap: '0.5rem', 
                    background: isDark ? 'rgba(139,92,246,0.18)' : 'rgba(124,58,237,0.1)', 
                    color: isDark ? '#c4b5fd' : '#7c3aed', 
                    border: `1px solid ${isDark ? 'rgba(139,92,246,0.35)' : 'rgba(124,58,237,0.25)'}`,
                    padding: '0.75rem 1.15rem', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem'
                  }}
                >
                  <Share2 size={16} /> Share
                </button>

                <a 
                  href={`/portfolio/${slug}`} 
                  target="_blank" 
                  rel="noreferrer" 
                  style={{ 
                    display: 'flex', alignItems: 'center', gap: '0.5rem', 
                    background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)', 
                    color: isDark ? 'white' : 'black', textDecoration: 'none', 
                    padding: '0.75rem 1.15rem', borderRadius: 12, fontWeight: 700, fontSize: '0.9rem',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`
                  }}
                >
                  <ExternalLink size={16} /> Open Fullscreen
                </a>
              </div>
            </div>

            {/* Public URL Box */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              background: isDark ? 'rgba(0,0,0,0.4)' : 'white',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'}`,
              borderRadius: 12, padding: '0.65rem 1rem', flexWrap: 'wrap'
            }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#00B4D8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Public URL:
              </span>
              <span style={{ fontSize: '0.9rem', fontFamily: 'monospace', color: isDark ? '#e2e8f0' : '#1e293b', flex: 1, minWidth: 220, wordBreak: 'break-all' }}>
                {publicUrl}
              </span>
              <button 
                onClick={handleCopy} 
                style={{
                  background: 'none', border: 'none', color: copied ? '#10b981' : (isDark ? '#94a3b8' : '#64748b'),
                  cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', fontWeight: 700
                }}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Free AI Resume Auto-Sync Info Pill */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem',
            padding: '0.85rem 1.25rem', borderRadius: 14, marginBottom: '1.5rem',
            background: isDark ? 'rgba(0,180,216,0.08)' : 'rgba(0,119,182,0.05)',
            border: `1px solid ${isDark ? 'rgba(0,180,216,0.2)' : 'rgba(0,119,182,0.15)'}`
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.85rem', color: isDark ? '#94a3b8' : '#475569' }}>
              <Globe size={16} color="#00B4D8" className="shrink-0" />
              <span>
                <strong>Auto-Synced with Free AI Resume:</strong> Your bio, skills, education, and projects are generated and updated automatically from your Free AI Resume.
              </span>
            </div>
            <button
              onClick={() => router.push('/careers/ats-score')}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: 'none', border: 'none', color: '#00B4D8',
                fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', padding: 0
              }}
              className="hover:underline"
            >
              <span>Edit Free AI Resume</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ 
            borderRadius: 24, overflow: 'hidden', 
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'}`, 
            height: '70vh', minHeight: 600, background: isDark ? '#0f172a' : 'white',
            boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
          }}>
            <div style={{ background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', padding: '0.75rem 1.25rem', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`, display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ef4444' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#10b981' }} />
              </div>
              <div style={{ fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b', background: isDark ? 'rgba(0,0,0,0.3)' : 'white', padding: '0.25rem 1rem', borderRadius: 20, flex: 1, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                <span>{publicUrl}</span>
              </div>
            </div>
            <iframe src={`/portfolio/${slug}`} style={{ width: '100%', height: 'calc(100% - 46px)', border: 'none' }} title="Portfolio Preview" />
          </div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
