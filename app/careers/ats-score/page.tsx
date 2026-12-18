'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { usePortalTheme } from '@/context/PortalThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Upload, FileText, User, Briefcase, GraduationCap, Zap,
  ArrowRight, ArrowLeft, CheckCircle, Lock, Download, Plus, Trash2,
  Star, TrendingUp, AlertCircle, Loader2, Globe, Award, Code2, Languages,
  RefreshCw, Check, Lightbulb, Wand2
} from 'lucide-react';
import DashboardLayout from '../DashboardLayout';
import PackageModal from '../../components/PackageModal';
import { checkFeatureAccess } from '@/lib/feature-utils';

// ─── Types ─────────────────────────────────────────────────────────────────
interface WorkEntry    { company: string; role: string; duration: string; description: string; }
interface EduEntry     { degree: string; institution: string; year: string; grade: string; }
interface CertEntry    { name: string; issuer: string; year: string; }
interface LangEntry    { language: string; proficiency: string; }
interface ProjectEntry { name: string; techStack: string; description: string; url: string; }

interface ATSFormData {
  // Personal
  name: string; email: string; phone: string; location: string;
  linkedin: string; github: string; summary: string;
  // Steps
  experience:     WorkEntry[];
  education:      EduEntry[];
  certifications: CertEntry[];
  skills:         string[];
  languages:      LangEntry[];
  projects:       ProjectEntry[];
}

const INITIAL: ATSFormData = {
  name: '', email: '', phone: '', location: '', linkedin: '', github: '', summary: '',
  experience:     [{ company: '', role: '', duration: '', description: '' }],
  education:      [{ degree: '', institution: '', year: '', grade: '' }],
  certifications: [{ name: '', issuer: '', year: '' }],
  skills:         [],
  languages:      [{ language: '', proficiency: 'Fluent' }],
  projects:       [{ name: '', techStack: '', description: '', url: '' }],
};

const STEPS = ['Personal', 'Experience', 'Education', 'Skills & Languages', 'Projects'];
const PROFICIENCY_OPTIONS = ['Native', 'Fluent', 'Professional', 'Conversational', 'Basic'];

// ─── Validation ─────────────────────────────────────────────────────────────
function validateStep(step: number, form: ATSFormData): string | null {
  if (step === 0) {
    if (!form.name.trim())    return 'Full name is required.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Valid email is required.';
    if (!form.phone.trim() || !/^[0-9+\-\s]{7,15}$/.test(form.phone))          return 'Valid phone number is required.';
    if (!form.location.trim()) return 'Location is required.';
    if (!form.summary.trim() || form.summary.length < 30) return 'Professional summary must be at least 30 characters.';
  }
  if (step === 1) {
    const e = form.experience[0];
    if (!e.company.trim()) return 'At least one work experience (Company name) is required.';
    if (!e.role.trim())    return 'Job role is required.';
    if (!e.duration.trim()) return 'Duration is required.';
  }
  if (step === 2) {
    const e = form.education[0];
    if (!e.degree.trim())      return 'Degree is required.';
    if (!e.institution.trim()) return 'Institution name is required.';
    if (!e.year.trim())        return 'Year of passing is required.';
  }
  if (step === 3) {
    if (form.skills.length < 3) return 'Add at least 3 skills.';
    if (form.languages.length > 0 && form.languages[0].language && !form.languages[0].proficiency) return 'Select proficiency for each language.';
  }
  // Step 4 (Projects) is optional
  return null;
}

export default function ATSScorePage() {
  const router = useRouter();
  const { candidate } = useCandidateAuth();
  const { isDark } = usePortalTheme();

  // ── Theme colours ──────────────────────────────────────────────────────────
  const C = {
    bg:             isDark ? '#0f172a'                    : '#f8fafc',
    card:           isDark ? 'rgba(255,255,255,0.04)'    : 'rgba(0,0,0,0.03)',
    cardBorder:     isDark ? 'rgba(255,255,255,0.1)'     : 'rgba(0,0,0,0.1)',
    text:           isDark ? '#f1f5f9'                   : '#0f172a',
    textMuted:      isDark ? 'rgba(255,255,255,0.5)'     : '#64748b',
    input:          isDark ? 'rgba(255,255,255,0.05)'    : 'white',
    inputBorder:    isDark ? 'rgba(255,255,255,0.12)'    : '#cbd5e1',
    inputText:      isDark ? '#f1f5f9'                   : '#0f172a',
    subCard:        isDark ? 'rgba(255,255,255,0.03)'    : 'rgba(0,0,0,0.03)',
    subBorder:      isDark ? 'rgba(255,255,255,0.07)'    : '#e2e8f0',
    errorBg:        isDark ? 'rgba(239,68,68,0.12)'      : '#fef2f2',
    errorBorder:    isDark ? 'rgba(239,68,68,0.3)'       : '#fca5a5',
    stepInactive:   isDark ? 'rgba(255,255,255,0.1)'     : '#e2e8f0',
    btnGhost:       isDark ? 'rgba(255,255,255,0.07)'    : '#f1f5f9',
    btnGhostBorder: isDark ? 'rgba(255,255,255,0.12)'    : '#e2e8f0',
    btnGhostText:   isDark ? 'rgba(255,255,255,0.7)'     : '#475569',
    tagBg:          isDark ? 'rgba(0,180,216,0.12)'      : 'rgba(0,119,182,0.08)',
    tagBorder:      isDark ? 'rgba(0,180,216,0.3)'       : 'rgba(0,119,182,0.2)',
    lockBlur:       isDark ? 'rgba(0,119,182,0.2)'       : 'rgba(0,119,182,0.1)',
    select:         isDark ? 'rgba(255,255,255,0.05)'    : 'white',
  };

  const IS: React.CSSProperties = {
    width: '100%', borderRadius: 12, padding: '0.8rem 1rem',
    background: C.input, border: `1px solid ${C.inputBorder}`,
    color: C.inputText, fontSize: '0.9rem', outline: 'none',
    transition: 'border-color 0.2s', boxSizing: 'border-box', fontFamily: 'inherit',
  };
  const LS: React.CSSProperties = { fontSize: '0.8rem', fontWeight: 600, color: C.textMuted, display: 'block', marginBottom: 6 };
  const CARD: React.CSSProperties = { background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 16, padding: '1.25rem' };
  const SUB: React.CSSProperties  = { background: C.subCard, border: `1px solid ${C.subBorder}`, borderRadius: 12, padding: '1rem', position: 'relative' };

  const [step, setStep]                 = useState(0);
  const [form, setForm]                 = useState<ATSFormData>({ ...INITIAL, name: candidate?.name||'', email: candidate?.email||'', phone: candidate?.phone||'' });
  const [skillInput, setSkillInput]     = useState('');
  const [langInput,  setLangInput]      = useState('');
  const [stepError, setStepError]       = useState('');
  const [uploading, setUploading]       = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [scoringInProgress, setScoringInProgress] = useState(false);
  const [analysing, setAnalysing]       = useState(false);
  const [locked, setLocked]             = useState(false);
  const [showPaywall, setShowPaywall]   = useState(false);
  const [atsResult, setAtsResult]       = useState<{ score: number; strengths: string[]; improvements: string[]; keywords: string[] } | null>(null);
  const [pdfDownloadUrl, setPdfDownloadUrl] = useState('');
  const [initialAnalysis, setInitialAnalysis] = useState<{
    score: number;
    detected_role: string;
    found_keywords: string[];
    missing_keywords: string[];
    feedback: string[];
  } | null>(null);
  const [showWizard, setShowWizard]     = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSkip = () => router.push('/careers/profile');
  const handlePortfolioSuccess = () => router.push('/careers/my-website');

  // ── PDF upload ─────────────────────────────────────────────────────────────
  const handleFileUpload = async (file: File) => {
    if (!file || file.type !== 'application/pdf') { setStepError('Please upload a PDF file.'); return; }
    setUploading(true); setStepError(''); setInitialAnalysis(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/candidate/resume/parse', { method: 'POST', body: fd });
      if (res.ok) {
        const data = await res.json();
        setForm(prev => ({ ...prev, ...data }));
        setUploadedFileName(file.name);
        setUploading(false);

        // Immediately run raw analysis to get score
        setScoringInProgress(true);
        try {
          const rawRes = await fetch('/api/candidate/resume/analyze-raw', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rawText: data.rawText || data.summary || data.name }),
          });
          const rawData = await rawRes.json();
          setInitialAnalysis(rawData);
        } catch {
          // Fallback score if API totally fails
          setInitialAnalysis({
            score: 50,
            detected_role: 'Professional',
            found_keywords: [],
            missing_keywords: ['Quantified achievements', 'Action verbs', 'Technical skills'],
            feedback: ['Resume parsed successfully. Fill in the form below to generate your optimized ATS resume.'],
          });
        }
        setScoringInProgress(false);
        return;
      } else {
        const errorData = await res.json().catch(() => null);
        setStepError(errorData?.error || 'Failed to parse PDF. Server returned an error.');
      }
    } catch { setStepError('Failed to parse PDF. Network error. Please try again.'); }
    setUploading(false);
  };

  // ── Step nav ───────────────────────────────────────────────────────────────
  const next = () => {
    const err = validateStep(step, form);
    if (err) { setStepError(err); return; }
    setStepError('');
    if (step < STEPS.length - 1) { setStep(s => s + 1); return; }
    runAnalyse();
  };
  const prev = () => { setStepError(''); setStep(s => s - 1); };

  // DEV_BYPASS: skip payment wall during local testing
  // Set NEXT_PUBLIC_ATS_DEV_BYPASS=false in .env to re-enable paywall
  const DEV_BYPASS = false; // User requested payment to be active

  const runAnalyse = async () => {
    setAnalysing(true);
    // Fake loading delay for effect
    await new Promise(r => setTimeout(r, 2000));
    await runResults();
  };

  // Extracted: actual AI analysis + PDF generation (called after payment OR dev bypass)
  const runResults = async () => {
    setShowPaywall(false);
    try {
      const [aRes, gRes] = await Promise.all([
        fetch('/api/candidate/resume/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateId: candidate?.id, formData: form }) }),
        fetch('/api/candidate/resume/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateId: candidate?.id, formData: form }) }),
      ]);
      
      if (aRes.ok) {
        setAtsResult(await aRes.json());
      } else {
        const errText = await aRes.text();
        let errMessage = 'Analysis failed (Server Error). Details: ' + errText.substring(0, 100);
        try {
          const errObj = JSON.parse(errText);
          if (errObj.error) errMessage = errObj.error;
        } catch (e) {}
        
        setStepError(errMessage);
        const hasPaidAccess = Boolean((candidate as any)?.hasResumePackage) ||
          Boolean((candidate as any)?.megaJobFairRegistered) ||
          Boolean((candidate as any)?.hasJobFairPass) ||
          ((candidate as any)?.megaJobFairRegistrations && (candidate as any).megaJobFairRegistrations.length > 0);
        if (!hasPaidAccess && (aRes.status === 403 || errMessage.toLowerCase().includes('limit reached'))) {
          setShowPaywall(true);
        }
      }
      
      if (gRes.ok) { 
        const blob = await gRes.blob(); setPdfDownloadUrl(URL.createObjectURL(blob)); 
      }
    } catch (err: any) { 
      setStepError('Network error while generating resume: ' + err.message);
    }
    setAnalysing(false);
    setLocked(false);
  };

  // ─── handlePaymentSuccess wires the paywall modal → wizard ────────────
  const handlePaymentSuccess = async () => {
    // Reload candidate session manually or rely on context to update eventually
    setShowPaywall(false);
    setShowWizard(true);
  };

  const handleStartWizard = () => {
    const activeSubs = (candidate as any)?.subscriptions?.filter((s: any) => s.status === 'active' && new Date(s.expiresAt) > new Date()) || [];
    const hasAccess = Boolean((candidate as any)?.hasResumePackage) ||
      Boolean((candidate as any)?.megaJobFairRegistered) ||
      Boolean((candidate as any)?.hasJobFairPass) ||
      ((candidate as any)?.megaJobFairRegistrations && (candidate as any).megaJobFairRegistrations.length > 0) ||
      checkFeatureAccess(candidate, 'resume') ||
      checkFeatureAccess(activeSubs, 'resume');
    if (hasAccess) {
      setShowWizard(true);
    } else {
      setShowPaywall(true);
    }
  };

  // ─── Analysing ────────────────────────────────────────────────────────────
  if (analysing && !atsResult) return (
    <DashboardLayout>
      <div style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.5rem' }}>
        <div style={{ width: 88, height: 88, borderRadius: '50%', background: C.card, border: '2px solid rgba(0,180,216,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 size={36} color="#00B4D8" style={{ animation: 'spin 1s linear infinite' }} />
        </div>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ color: C.text, fontWeight: 800, fontSize: '1.4rem', marginBottom: 8 }}>Analysing Your Resume...</h2>
          <AnimatingStatus textColor={C.textMuted} />
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </DashboardLayout>
  );

  // ─── Results ──────────────────────────────────────────────────────────────
  if (atsResult) return (
    <DashboardLayout>
      <div style={{ maxWidth: 700, margin: '2rem auto', padding: '0 1rem' }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ background: isDark ? 'linear-gradient(135deg,rgba(0,119,182,0.15),rgba(0,180,216,0.08))' : 'linear-gradient(135deg,rgba(0,119,182,0.06),rgba(0,180,216,0.03))', border: '1px solid rgba(0,180,216,0.3)', borderRadius: 24, padding: '2rem', textAlign: 'center', marginBottom: '1.5rem' }}>
            <p style={{ color: C.textMuted, fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>Your ATS Score</p>
            <div style={{ fontSize: '5rem', fontWeight: 900, color: '#00B4D8', lineHeight: 1, marginBottom: 8 }}>
              {atsResult.score}<span style={{ fontSize: '1.5rem', color: C.textMuted }}>/100</span>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(0,180,216,0.12)', border: '1px solid rgba(0,180,216,0.25)', borderRadius: 100, padding: '4px 14px' }}>
              <Star size={12} fill="#00B4D8" color="#00B4D8" />
              <span style={{ color: '#00B4D8', fontSize: '0.8rem', fontWeight: 700 }}>
                {atsResult.score >= 85 ? 'Excellent — Ready to Apply!' : atsResult.score >= 70 ? 'Good — Minor improvements recommended' : 'Follow tips below to improve'}
              </span>
            </div>
          </div>
          <ResultSection title="✅ Strengths" items={atsResult.strengths} color="#10b981" C={C} />
          <ResultSection title="⚡ Improve" items={atsResult.improvements} color="#f59e0b" C={C} />
          <ResultSection title="🔑 ATS Keywords" items={atsResult.keywords} color="#00B4D8" C={C} />
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
            {pdfDownloadUrl && (
              <>
                <div style={{ marginTop: '1rem', background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 16, overflow: 'hidden' }}>
                  <div style={{ padding: '0.875rem 1.25rem', borderBottom: `1px solid ${C.cardBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)' }}>
                    <span style={{ color: C.text, fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}><FileText size={16} color="#00B4D8" /> Resume Preview</span>
                  </div>
                  <iframe 
                    src={`${pdfDownloadUrl}#toolbar=0&navpanes=0&scrollbar=0`} 
                    style={{ width: '100%', height: '500px', border: 'none', background: 'white' }} 
                    title="Resume Preview"
                  />
                </div>
                <a href={pdfDownloadUrl} download="ATS_Resume_GoJobSync.pdf" style={{ textDecoration: 'none' }}>
                  <button id="ats-download-pdf" style={{ width: '100%', padding: '1rem', borderRadius: 14, background: 'linear-gradient(135deg,#0077B6,#00B4D8)', border: 'none', color: 'white', fontWeight: 700, fontSize: '1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 4px 20px rgba(0,180,216,0.2)' }}>
                    <Download size={18} /> Download Your ATS Resume (PDF)
                  </button>
                </a>
              </>
            )}
            <PortfolioUpsell candidateId={candidate?.id||''} onSkip={handleSkip} onSuccess={handlePortfolioSuccess} hasAccess={checkFeatureAccess((candidate as any)?.subscriptions?.filter((s: any) => s.status === 'active' && new Date(s.expiresAt) > new Date()) || [], 'portfolio')} C={C} isDark={isDark} />
          </div>
        </motion.div>
      </div>
    </DashboardLayout>
  );

  // ─── Locked ───────────────────────────────────────────────────────────────
  if (locked) return (
    <DashboardLayout>
      <div style={{ maxWidth: 600, margin: '3rem auto', padding: '0 1rem', textAlign: 'center' }}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 24, padding: '3rem 2rem' }}>
            <div style={{ position: 'relative', marginBottom: '2rem' }}>
              <div style={{ fontSize: '6rem', fontWeight: 900, color: '#00B4D8', filter: 'blur(14px)', userSelect: 'none' }}>87</div>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ background: C.lockBlur, border: '2px solid rgba(0,180,216,0.4)', borderRadius: '50%', padding: '1rem' }}>
                  <Lock size={32} color="#00B4D8" />
                </div>
              </div>
            </div>
            <h2 style={{ color: C.text, fontWeight: 800, fontSize: '1.5rem', marginBottom: 8 }}>Your ATS Score is Ready! 🎯</h2>
            <p style={{ color: C.textMuted, marginBottom: '2rem', lineHeight: 1.6 }}>
              Unlock your score, expert feedback & an ATS-optimised resume for just <strong style={{ color: '#00B4D8' }}>₹49</strong>.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '2rem' }}>
              {['ATS Score (0-100)', 'Strength Analysis', 'Keyword Gaps', 'ATS Resume PDF', 'Email Delivery', 'Profile Auto-Sync'].map(f => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, background: C.subCard, border: `1px solid ${C.subBorder}`, borderRadius: 10, padding: '0.6rem 0.8rem' }}>
                  <CheckCircle size={14} color="#00B4D8" />
                  <span style={{ color: C.textMuted, fontSize: '0.82rem', fontWeight: 500 }}>{f}</span>
                </div>
              ))}
            </div>
            <button id="ats-unlock-btn" onClick={() => setShowPaywall(true)} style={{ width: '100%', padding: '1.1rem', borderRadius: 14, background: 'linear-gradient(135deg,#0077B6,#00B4D8)', border: 'none', color: 'white', fontWeight: 800, fontSize: '1.05rem', cursor: 'pointer', boxShadow: '0 8px 30px rgba(0,180,216,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Zap size={18} fill="white" /> Unlock My Score & Resume — ₹49
            </button>
            <button onClick={handleSkip} id="ats-skip-locked" style={{ marginTop: '0.75rem', background: 'none', border: 'none', color: C.textMuted, cursor: 'pointer', fontSize: '0.85rem', width: '100%', padding: '0.5rem' }}>
              Skip for now
            </button>
          </div>
        </motion.div>
      </div>
      {showPaywall && <PackageModal packageType="resume" candidateId={candidate?.id||''} onClose={() => setShowPaywall(false)} onSuccess={handlePaymentSuccess} />}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </DashboardLayout>
  );

  // ─── Initial Upload View ──────────────────────────────────────────────────
  if (!showWizard && !atsResult && !locked && !analysing) {
    const scoreColor = initialAnalysis
      ? initialAnalysis.score < 60 ? '#ef4444' : initialAnalysis.score < 80 ? '#f59e0b' : '#10b981'
      : '#00B4D8';

    return (
      <DashboardLayout>
        <div style={{ maxWidth: 760, margin: '2rem auto', padding: '0 1rem' }}>

          {/* Page header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
            <div>
              <h1 style={{ color: C.text, fontWeight: 800, fontSize: '1.5rem', letterSpacing: '-0.03em', margin: 0 }}>ATS Resume Score Check</h1>
              <p style={{ color: C.textMuted, fontSize: '0.88rem', margin: '6px 0 0' }}>Upload your resume and get an instant ATS compatibility score.</p>
            </div>
            <button id="ats-close-btn" onClick={handleSkip} style={{ background: C.btnGhost, border: `1px solid ${C.btnGhostBorder}`, borderRadius: '50%', width: 40, height: 40, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: C.textMuted, marginLeft: 12 }}>
              <X size={18} />
            </button>
          </div>

          {/* Upload zone */}
          <div id="ats-pdf-upload-zone" onClick={() => !uploading && !scoringInProgress && fileRef.current?.click()}
            style={{ border: `2px dashed ${uploading || scoringInProgress ? '#00B4D8' : isDark ? 'rgba(0,180,216,0.3)' : 'rgba(0,119,182,0.25)'}`, borderRadius: 14, padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer', marginBottom: '1.5rem', background: isDark ? 'rgba(0,180,216,0.04)' : 'rgba(0,119,182,0.03)', transition: 'all 0.2s' }}>
            <input ref={fileRef} id="ats-pdf-input" type="file" accept=".pdf" style={{ display: 'none' }} onChange={e => { const file = e.target.files?.[0]; if (file) handleFileUpload(file); e.target.value = ''; }} />
            <div style={{ width: 44, height: 44, borderRadius: 12, background: isDark ? 'rgba(0,180,216,0.15)' : 'rgba(0,119,182,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {(uploading || scoringInProgress) ? <Loader2 size={20} color="#00B4D8" style={{ animation: 'spin 1s linear infinite' }} /> : <Upload size={20} color="#00B4D8" />}
            </div>
            <div style={{ flex: 1 }}>
              <p id="ats-upload-filename" style={{ color: C.text, fontWeight: 600, margin: 0, fontSize: '0.92rem' }}>
                {uploadedFileName || 'Click to upload your resume (PDF)'}
              </p>
              <p style={{ color: C.textMuted, fontSize: '0.8rem', margin: '3px 0 0' }}>
                {uploading ? 'Parsing your resume...' : scoringInProgress ? 'AI is scoring your resume...' : uploadedFileName ? 'Click to upload a different file' : "We'll score it instantly using AI"}
              </p>
            </div>
            <FileText size={18} color={C.textMuted} style={{ flexShrink: 0 }} />
          </div>

          {/* Scoring progress */}
          {scoringInProgress && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center', padding: '2rem', background: C.card, borderRadius: 20, border: `1px solid ${C.cardBorder}` }}>
              <Loader2 size={36} color="#00B4D8" style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
              <p style={{ color: C.text, fontWeight: 700 }}>Gemini AI is analysing your resume...</p>
              <p style={{ color: C.textMuted, fontSize: '0.85rem' }}>Checking ATS compatibility, keywords, and structure</p>
            </motion.div>
          )}

          {/* Score results */}
          {initialAnalysis && !scoringInProgress && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>

              {/* Big score card */}
              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 24, padding: '2rem', textAlign: 'center', marginBottom: '1.25rem' }}>
                <p style={{ color: C.textMuted, fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 8px' }}>Your Current ATS Score</p>
                <div style={{ fontSize: '5.5rem', fontWeight: 900, color: scoreColor, lineHeight: 1, marginBottom: 8 }}>
                  {initialAnalysis.score}<span style={{ fontSize: '1.5rem', color: C.textMuted }}>/100</span>
                </div>
                {initialAnalysis.detected_role && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: isDark ? 'rgba(99,102,241,0.15)' : 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 100, padding: '4px 14px', marginBottom: '1rem' }}>
                    <TrendingUp size={12} color="#6366f1" />
                    <span style={{ color: '#6366f1', fontSize: '0.8rem', fontWeight: 700 }}>Detected Role: {initialAnalysis.detected_role}</span>
                  </div>
                )}
                <div style={{ background: C.subCard, borderRadius: 12, padding: '1rem', border: `1px solid ${C.subBorder}`, textAlign: 'left', marginTop: '1rem' }}>
                  {initialAnalysis.feedback?.map((fb, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: i < initialAnalysis.feedback.length - 1 ? '0.5rem' : 0 }}>
                      <AlertCircle size={14} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span style={{ color: C.textMuted, fontSize: '0.87rem', lineHeight: 1.5 }}>{fb}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Keywords grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>

                {/* Found keywords */}
                {initialAnalysis.found_keywords?.length > 0 && (
                  <div style={{ background: isDark ? 'rgba(16,185,129,0.08)' : 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 16, padding: '1.25rem' }}>
                    <p style={{ color: '#10b981', fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.875rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle size={14} /> Keywords Found ✅
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {initialAnalysis.found_keywords.map((kw, i) => (
                        <span key={i} style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 100, padding: '3px 10px', color: '#10b981', fontSize: '0.78rem', fontWeight: 600 }}>{kw}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missing keywords */}
                {initialAnalysis.missing_keywords?.length > 0 && (
                  <div style={{ background: isDark ? 'rgba(239,68,68,0.08)' : 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 16, padding: '1.25rem' }}>
                    <p style={{ color: '#ef4444', fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.875rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <AlertCircle size={14} /> Missing Keywords ❌
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {initialAnalysis.missing_keywords.map((kw, i) => (
                        <span key={i} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 100, padding: '3px 10px', color: '#ef4444', fontSize: '0.78rem', fontWeight: 600 }}>{kw}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* CTA */}
              <div style={{ background: isDark ? 'linear-gradient(135deg,rgba(0,119,182,0.12),rgba(0,180,216,0.06))' : 'linear-gradient(135deg,rgba(0,119,182,0.05),rgba(0,180,216,0.03))', border: '1px solid rgba(0,180,216,0.25)', borderRadius: 20, padding: '1.75rem', textAlign: 'center' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(0,180,216,0.15)', border: '1px solid rgba(0,180,216,0.3)', borderRadius: 100, padding: '4px 12px', color: '#00B4D8', fontSize: '0.75rem', fontWeight: 800, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <Zap size={12} /> 2-in-1 Flow: ATS Resume + Live Portfolio
                </div>
                <p style={{ color: C.text, fontWeight: 800, fontSize: '1.05rem', marginBottom: 6 }}>Get an ATS-Optimised Resume & Live Portfolio Website!</p>
                <p style={{ color: C.textMuted, fontSize: '0.875rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
                  All the missing keywords for <strong style={{ color: '#00B4D8' }}>{initialAnalysis.detected_role || 'your role'}</strong> will be included. Generating this resume also creates your live personal portfolio website (<code style={{ color: '#00B4D8', fontWeight: 700 }}>gojobsync.com/portfolio/your-name</code>) automatically!
                </p>
                <button id="ats-build-btn" onClick={handleStartWizard} style={{ width: '100%', padding: '1.1rem', borderRadius: 14, background: 'linear-gradient(135deg,#0077B6,#00B4D8)', border: 'none', color: 'white', fontWeight: 800, fontSize: '1.05rem', cursor: 'pointer', boxShadow: '0 8px 30px rgba(0,180,216,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Zap size={18} fill="white" /> Build My ATS Resume
                </button>
              </div>
            </motion.div>
          )}

          {/* No resume option */}
          {!initialAnalysis && !scoringInProgress && (
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <p style={{ color: C.textMuted, fontSize: '0.9rem' }}>No resume yet?</p>
              <button id="ats-scratch-btn" onClick={handleStartWizard} style={{ marginTop: '0.5rem', background: 'none', border: `1px solid ${C.btnGhostBorder}`, borderRadius: 10, padding: '0.75rem 1.5rem', color: C.btnGhostText, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
                Start from scratch — fill in the form
              </button>
            </div>
          )}

          {stepError && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: C.errorBg, border: `1px solid ${C.errorBorder}`, borderRadius: 10, padding: '0.75rem 1rem', marginTop: '1rem' }}>
              <AlertCircle size={16} color="#ef4444" />
              <span style={{ color: '#ef4444', fontSize: '0.88rem' }}>{stepError}</span>
            </div>
          )}
        </div>
        {showPaywall && <PackageModal packageType="resume" candidateId={candidate?.id||''} onClose={() => setShowPaywall(false)} onSuccess={handlePaymentSuccess} />}
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </DashboardLayout>
    );
  }

  // ─── Main Wizard ──────────────────────────────────────────────────────────
  return (
    <DashboardLayout>
      <div style={{ maxWidth: 760, margin: '2rem auto', padding: '0 1rem' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h1 style={{ color: C.text, fontWeight: 800, fontSize: '1.5rem', letterSpacing: '-0.03em', margin: 0 }}>Build 90+ ATS Resume</h1>
            <p style={{ color: C.textMuted, fontSize: '0.88rem', margin: '6px 0 0' }}>Review and edit your auto-filled details to ensure perfection.</p>
          </div>
          <button id="ats-close-btn" onClick={handleSkip} title="Skip to profile" style={{ background: C.btnGhost, border: `1px solid ${C.btnGhostBorder}`, borderRadius: '50%', width: 40, height: 40, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: C.textMuted, marginLeft: 12 }}>
            <X size={18} />
          </button>
        </div>

        {/* 2-in-1 Flow: Live Portfolio Notice */}
        <div style={{
          background: isDark ? 'linear-gradient(135deg, rgba(0,119,182,0.15), rgba(99,102,241,0.12))' : 'linear-gradient(135deg, rgba(0,119,182,0.06), rgba(99,102,241,0.05))',
          border: '1px solid rgba(0,180,216,0.25)',
          borderRadius: 14,
          padding: '0.75rem 1rem',
          marginBottom: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: '0.82rem',
          color: isDark ? '#cbd5e1' : '#334155'
        }}>
          <Zap size={16} className="text-[#00B4D8] shrink-0" />
          <span>
            <strong style={{ color: '#00B4D8' }}>2-in-1 Automatic Flow:</strong> Generating this Free AI Resume also <strong>automatically creates your Live Personal Portfolio Website</strong> for free!
          </span>
        </div>



        {/* Score Booster Banner */}
        {initialAnalysis && (
          <div style={{ background: isDark ? 'rgba(0,180,216,0.08)' : 'rgba(0,119,182,0.05)', border: '1px solid rgba(0,180,216,0.2)', borderRadius: 14, padding: '0.875rem 1.25rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.875rem', flexWrap: 'wrap' }}>
            <div style={{ background: 'rgba(0,180,216,0.15)', borderRadius: 8, padding: '6px 12px', flexShrink: 0 }}>
              <span style={{ color: '#00B4D8', fontWeight: 800, fontSize: '0.95rem' }}>{initialAnalysis.score}<span style={{ fontSize: '0.65rem', color: C.textMuted }}>/100</span></span>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ color: C.text, fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>Boosting your <span style={{ color: '#00B4D8' }}>{initialAnalysis.detected_role}</span> resume to 90+</p>
              <p style={{ color: C.textMuted, fontSize: '0.78rem', margin: '2px 0 0' }}>Fill all fields below — missing: {initialAnalysis.missing_keywords?.slice(0,3).join(', ')}{initialAnalysis.missing_keywords?.length > 3 ? ` +${initialAnalysis.missing_keywords.length - 3} more` : ''}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#10b981', fontSize: '0.8rem', fontWeight: 700 }}>
              <TrendingUp size={14} />
              <span>+{Math.max(0, 90 - initialAnalysis.score)} pts to reach 90</span>
            </div>
          </div>
        )}

        {/* Step indicator */}
        <div style={{ display: 'flex', gap: 6, marginBottom: '1.5rem' }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ height: 4, borderRadius: 100, background: i <= step ? 'linear-gradient(90deg,#0077B6,#00B4D8)' : C.stepInactive, transition: 'background 0.3s' }} />
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: i === step ? '#00B4D8' : i < step ? '#10b981' : C.textMuted, textAlign: 'center' }}>
                {i < step ? '✓ ' : ''}{s}
              </span>
            </div>
          ))}
        </div>

        {/* Step content */}
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}>
            <div style={CARD}>
              {step === 0 && (
                <StepPersonal
                  form={form}
                  setForm={setForm}
                  C={C}
                  IS={IS}
                  LS={LS}
                  isDark={isDark}
                  initialRole={initialAnalysis?.detected_role || candidate?.currentRole || candidate?.headline || (form.experience && form.experience[0]?.role) || ''}
                />
              )}
              {step === 1 && <StepExperience form={form} setForm={setForm} C={C} IS={IS} LS={LS} SUB={SUB} />}
              {step === 2 && <StepEducation form={form} setForm={setForm} C={C} IS={IS} LS={LS} SUB={SUB} />}
              {step === 3 && (
                <StepSkillsLang
                  form={form}
                  setForm={setForm}
                  skillInput={skillInput}
                  setSkillInput={setSkillInput}
                  langInput={langInput}
                  setLangInput={setLangInput}
                  C={C}
                  IS={IS}
                  LS={LS}
                  SUB={SUB}
                  suggestedKeywords={initialAnalysis?.missing_keywords || []}
                  detectedRole={initialAnalysis?.detected_role || candidate?.currentRole || candidate?.headline || (form.experience && form.experience[0]?.role) || 'Tele - Caller'}
                  isDark={isDark}
                />
              )}
              {step === 4 && <StepProjects form={form} setForm={setForm} C={C} IS={IS} LS={LS} SUB={SUB} isDark={isDark} />}
            </div>

            {/* Per-step ATS tips */}
            {step === 0 && (
              <div style={{ background: isDark ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 12, padding: '0.875rem 1.25rem', marginTop: '0.875rem' }}>
                <p style={{ color: '#10b981', fontWeight: 700, fontSize: '0.82rem', marginBottom: '0.5rem' }}>💡 Tips for Personal Step (+10 pts)</p>
                <ul style={{ color: C.textMuted, fontSize: '0.8rem', lineHeight: 1.7, margin: 0, paddingLeft: '1.25rem' }}>
                  <li><strong style={{color:C.text}}>LinkedIn URL</strong> — Required by most ATS. Format: <em>linkedin.com/in/yourname</em></li>
                  <li><strong style={{color:C.text}}>GitHub URL</strong> — Essential for technical roles. Format: <em>github.com/yourname</em></li>
                  <li><strong style={{color:C.text}}>Summary</strong> — Write 3-4 sentences: years of experience, top skills, biggest achievement, and what you're seeking.</li>
                </ul>
              </div>
            )}
            {step === 1 && (
              <div style={{ background: isDark ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 12, padding: '0.875rem 1.25rem', marginTop: '0.875rem' }}>
                <p style={{ color: '#10b981', fontWeight: 700, fontSize: '0.82rem', marginBottom: '0.5rem' }}>💡 Tips for Experience (+15 pts)</p>
                <ul style={{ color: C.textMuted, fontSize: '0.8rem', lineHeight: 1.7, margin: 0, paddingLeft: '1.25rem' }}>
                  <li>Start each bullet with an <strong style={{color:C.text}}>action verb</strong>: <em>"Led", "Built", "Improved", "Managed"</em></li>
                  <li>Include <strong style={{color:C.text}}>numbers</strong>: <em>"Reduced load time by 40%", "Handled 500+ daily orders"</em></li>
                  <li>Mention <strong style={{color:C.text}}>tools and technologies</strong> used in each role</li>
                </ul>
              </div>
            )}
            {step === 2 && (
              <div style={{ background: isDark ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 12, padding: '0.875rem 1.25rem', marginTop: '0.875rem' }}>
                <p style={{ color: '#10b981', fontWeight: 700, fontSize: '0.82rem', marginBottom: '0.5rem' }}>💡 Tips for Education & Certifications (+10 pts)</p>
                <ul style={{ color: C.textMuted, fontSize: '0.8rem', lineHeight: 1.7, margin: 0, paddingLeft: '1.25rem' }}>
                  <li>Add your <strong style={{color:C.text}}>CGPA</strong> if above 7.0 — it signals academic quality</li>
                  <li>Add <strong style={{color:C.text}}>certifications</strong> like AWS, Google, Coursera, HubSpot — they add ATS keywords</li>
                  <li>Include full institution name — avoid abbreviations in the degree field</li>
                </ul>
              </div>
            )}
            {step === 3 && (
              <div style={{ background: isDark ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 12, padding: '0.875rem 1.25rem', marginTop: '0.875rem' }}>
                <p style={{ color: '#10b981', fontWeight: 700, fontSize: '0.82rem', marginBottom: '0.5rem' }}>💡 Tips for Skills & Languages (+20 pts)</p>
                <ul style={{ color: C.textMuted, fontSize: '0.8rem', lineHeight: 1.7, margin: 0, paddingLeft: '1.25rem' }}>
                  <li>Add <strong style={{color:C.text}}>at least 8 skills</strong> — ATS systems scan these heavily</li>
                  <li>Include both <strong style={{color:C.text}}>hard skills</strong> (tools, software) and <strong style={{color:C.text}}>soft skills</strong> (Communication, Leadership)</li>
                  <li>Click the <strong style={{color:'#00B4D8'}}>suggested keywords above</strong> to add them instantly!</li>
                </ul>
              </div>
            )}
            {step === 4 && (
              <div style={{ background: isDark ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 12, padding: '0.875rem 1.25rem', marginTop: '0.875rem' }}>
                <p style={{ color: '#10b981', fontWeight: 700, fontSize: '0.82rem', marginBottom: '0.5rem' }}>💡 Tips for Projects (+5 pts)</p>
                <ul style={{ color: C.textMuted, fontSize: '0.8rem', lineHeight: 1.7, margin: 0, paddingLeft: '1.25rem' }}>
                  <li>Add <strong style={{color:C.text}}>Tech Stack</strong> clearly — ATS uses this to match you to job requirements</li>
                  <li>Describe <strong style={{color:C.text}}>what the project does</strong> + your role + the impact/outcome</li>
                  <li>Add a GitHub or live URL to make your work verifiable</li>
                </ul>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Error */}
        {stepError && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', alignItems: 'center', gap: 8, background: C.errorBg, border: `1px solid ${C.errorBorder}`, borderRadius: 10, padding: '0.75rem 1rem', marginTop: '1rem' }}>
            <AlertCircle size={16} color="#ef4444" />
            <span id="ats-step-error" style={{ color: '#ef4444', fontSize: '0.88rem', fontWeight: 500 }}>{stepError}</span>
          </motion.div>
        )}

        {/* Navigation */}
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
          {step > 0 && (
            <button onClick={prev} id={`ats-prev-${step}`} style={{ flex: '0 0 auto', padding: '0.875rem 1.5rem', borderRadius: 12, background: C.btnGhost, border: `1px solid ${C.btnGhostBorder}`, color: C.btnGhostText, cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ArrowLeft size={16} /> Back
            </button>
          )}
          <button onClick={next} id={`ats-next-${step}`} style={{ flex: 1, padding: '0.875rem', borderRadius: 12, background: 'linear-gradient(135deg,#0077B6,#00B4D8)', border: 'none', color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 4px 20px rgba(0,180,216,0.2)' }}>
            {step < STEPS.length - 1 ? (<>Next <ArrowRight size={16} /></>) : (<><Zap size={16} fill="white" /> Check My ATS Score</>)}
          </button>
        </div>

        <div style={{ textAlign: 'center', marginTop: '0.875rem' }}>
          <button id="ats-skip-wizard" onClick={handleSkip} style={{ background: 'none', border: 'none', color: C.textMuted, cursor: 'pointer', fontSize: '0.85rem' }}>
            Skip for now — go to my profile
          </button>
        </div>
      </div>
      {showPaywall && <PackageModal packageType="resume" candidateId={candidate?.id||''} onClose={() => setShowPaywall(false)} onSuccess={handlePaymentSuccess} />}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </DashboardLayout>
  );
}

// ─── Shared prop interfaces ───────────────────────────────────────────────────
interface Colors { bg:string;card:string;cardBorder:string;text:string;textMuted:string;input:string;inputBorder:string;inputText:string;subCard:string;subBorder:string;errorBg:string;errorBorder:string;stepInactive:string;btnGhost:string;btnGhostBorder:string;btnGhostText:string;tagBg:string;tagBorder:string;lockBlur:string;select:string; }
interface SP { form:ATSFormData; setForm:(f:ATSFormData)=>void; C:Colors; IS:React.CSSProperties; LS:React.CSSProperties; SUB?:React.CSSProperties; }

// ─── Step 0: Personal ─────────────────────────────────────────────────────────

const POPULAR_SUMMARY_ROLES = [
  { label: 'Tele - Caller / BPO', value: 'Tele - Caller', icon: '📞' },
  { label: 'Software Engineer', value: 'Software Engineer', icon: '💻' },
  { label: 'Sales & BD', value: 'Business Development Executive', icon: '💼' },
  { label: 'Data Analyst', value: 'Data Analyst', icon: '📊' },
  { label: 'HR Executive', value: 'HR Executive', icon: '👥' },
  { label: 'Fresher / Graduate', value: 'Fresher Graduate', icon: '🎓' },
];

const LOCAL_SUMMARY_TEMPLATES: Record<string, { id: string; badge: string; title: string; text: string }[]> = {
  'telecaller': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'High-Impact & Target-Oriented',
      text: 'Dynamic and target-oriented Telecaller with demonstrated success in cold calling, lead generation, and client relationship management. Consistently exceeds daily outbound quotas and converts prospective leads into qualified clients while maintaining high customer satisfaction and accurate CRM documentation.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS & Keyword-Optimized',
      text: 'Customer-focused Tele-calling Specialist skilled in outbound and inbound customer communication, objection handling, active listening, and CRM systems. Adept at rapid product knowledge retention, consultative sales pitches, and delivering exceptional customer assistance.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Entry-Level',
      title: 'Quick Learner & High Potential',
      text: 'Enthusiastic and articulate graduate seeking an entry-level Tele-caller role. Possesses strong bilingual communication skills, a confident telephone manner, and a strong drive to learn sales workflows and contribute to revenue growth and client satisfaction.'
    },
    {
      id: 'growth',
      badge: 'Client Retention',
      title: 'Relationship & Quality Focused',
      text: 'Dedicated Telecaller and Customer Service professional with expertise in building trust, resolving inquiries, and boosting brand loyalty. Known for calm problem-solving during escalations and working collaboratively with marketing and sales desks.'
    }
  ],
  'software': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'High-Impact & Scalability',
      text: 'Performance-driven Software Engineer with extensive experience designing, developing, and deploying robust full-stack applications. Proven track record of reducing latency, optimizing cloud APIs, and delivering scalable, clean-code software solutions under agile sprints.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS & Tech-Stack Focused',
      text: 'Proficient Software Developer skilled in TypeScript, React, Next.js, Node.js, and modern relational/NoSQL databases. Strong background in microservices, RESTful APIs, CI/CD pipelines, and writing comprehensive unit and integration tests.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Graduate',
      title: 'Emerging Talent & Passionate',
      text: 'Motivated Computer Science graduate with hands-on experience building web applications, REST APIs, and database-driven projects. Eager to leverage strong algorithmic fundamentals, modern framework skills, and rapid problem-solving abilities in a fast-paced development team.'
    },
    {
      id: 'growth',
      badge: 'Architecture & Leadership',
      title: 'Systems & Problem Solving',
      text: 'Collaborative Software Engineer passionate about system design, code quality, and end-to-end user experience. Experienced in cross-functional team collaboration, debugging complex architectures, and shipping production-grade features that deliver business value.'
    }
  ],
  'sales': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'Revenue & Quota Attainment',
      text: 'High-achieving Sales Executive with a proven history of surpassing sales quotas, prospecting B2B/B2C accounts, and closing strategic deals. Strong consultative selling, pipeline management, and client retention capabilities across competitive business sectors.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS & Pipeline Focused',
      text: 'Strategic Business Development & Sales Professional skilled in cold outreach, lead qualification, negotiation, and CRM software. Experienced in managing full sales cycles from initial discovery to contract finalization and post-sale onboarding.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Entry-Level',
      title: 'Driven & High-Energy',
      text: 'Ambitious, persuasive graduate with exceptional interpersonal communication and presentation skills seeking an entry-level Sales or Business Development Executive position. Self-motivated with a strong appetite for lead conversion and market research.'
    },
    {
      id: 'growth',
      badge: 'Relationship & Account Mgmt',
      title: 'Long-term Client Partnerships',
      text: 'Relationship-focused Sales Specialist dedicated to understanding client pain points and presenting customized product value propositions. Known for high customer retention rates, cross-selling, and expanding account lifetime value.'
    }
  ],
  'data': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'Actionable Insights & Growth',
      text: 'Analytical Data Analyst with proven experience turning complex raw data into actionable business intelligence and automated dashboard reports. Track record of identifying trends that directly improved operational efficiency and executive decision-making.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'SQL, Python & Visualization',
      text: 'Detail-oriented Data Analyst proficient in SQL, Python, Excel, Power BI, and Tableau. Experienced in data cleaning, exploratory data analysis (EDA), predictive modeling, and communicating data-driven stories to cross-functional stakeholders.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Graduate',
      title: 'Analytical Thinker & Graduate',
      text: 'Enthusiastic Data Analytics graduate with a solid mathematical foundation and practical project experience in SQL querying, Python scripting, and interactive dashboard creation. Eager to solve real-world business problems using data.'
    },
    {
      id: 'growth',
      badge: 'Business Intelligence',
      title: 'Strategy & Decision Support',
      text: 'Business Intelligence Analyst passionate about bridging the gap between technical metrics and strategic business goals. Experienced in designing automated KPI reports, tracking cohort retention, and optimizing operational workflows.'
    }
  ],
  'hr': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'Talent Acquisition & Retention',
      text: 'Results-oriented HR Specialist with proven expertise in end-to-end recruitment, employee engagement, and onboarding. Successfully reduced time-to-hire by 25% while maintaining exceptional candidate satisfaction and high team retention.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS, Sourcing & Compliance',
      text: 'Dedicated Human Resources Professional proficient in ATS management, LinkedIn talent sourcing, payroll coordination, and statutory compliance. Skilled in employee relations, conflict resolution, and performance management.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Graduate',
      title: 'People-Oriented & Empathetic',
      text: 'Energetic MBA in Human Resources seeking an HR Executive role. Equipped with strong interpersonal communication, talent coordination capabilities, and an understanding of modern talent acquisition and culture-building practices.'
    },
    {
      id: 'growth',
      badge: 'People & Culture',
      title: 'Organizational Development',
      text: 'Strategic People Operations professional focused on cultivating inclusive work environments, enhancing employee productivity, and aligning talent strategies with overarching corporate objectives.'
    }
  ],
  'default': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'High-Impact & Goal-Oriented',
      text: 'Dedicated and results-oriented professional with a proven track record of exceeding organizational goals and delivering high-quality deliverables. Known for strong problem-solving abilities, teamwork, and driving measurable project outcomes.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS & Keyword-Optimized',
      text: 'Skilled professional with hands-on expertise in key domain tools, project workflows, and cross-functional collaboration. Demonstrates strong communication, analytical thinking, and a commitment to operational excellence.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Fast Learner',
      title: 'High-Potential & Motivated',
      text: 'Ambitious and fast-learning graduate with strong academic credentials and project experience. Seeking an opportunity to apply analytical skills, technical foundation, and dedication to contribute toward team success.'
    },
    {
      id: 'growth',
      badge: 'Career Growth',
      title: 'Collaboration & Adaptability',
      text: 'Adaptable and proactive professional committed to continuous skill development and client satisfaction. Experienced in multitasking under tight deadlines, fostering positive team dynamics, and achieving long-term business goals.'
    }
  ]
};

function getLocalTemplateKey(role: string): string {
  const r = (role || '').toLowerCase();
  if (r.includes('tele') || r.includes('call') || r.includes('bpo') || r.includes('customer') || r.includes('support') || r.includes('voice')) return 'telecaller';
  if (r.includes('dev') || r.includes('soft') || r.includes('engineer') || r.includes('program') || r.includes('web') || r.includes('full') || r.includes('front') || r.includes('back')) return 'software';
  if (r.includes('sale') || r.includes('business dev') || r.includes('bd') || r.includes('marketing') || r.includes('account')) return 'sales';
  if (r.includes('data') || r.includes('analyst') || r.includes('bi') || r.includes('sql') || r.includes('python')) return 'data';
  if (r.includes('hr') || r.includes('recruit') || r.includes('human') || r.includes('talent')) return 'hr';
  return 'default';
}

function getLocalRoleSuggestions(roleName: string) {
  const key = getLocalTemplateKey(roleName);
  const base = LOCAL_SUMMARY_TEMPLATES[key] || LOCAL_SUMMARY_TEMPLATES['default'];
  const clean = roleName.trim() || 'Professional';
  return base.map(item => ({
    ...item,
    text: item.text.replace(/Software Engineer|Software Developer|Telecaller|Tele-caller|Sales Executive|Data Analyst|HR Specialist|professional/gi, clean)
  }));
}

function StepPersonal({ form, setForm, C, IS, LS, isDark, initialRole }: SP & { isDark?: boolean; initialRole?: string }) {
  const initialRoleClean = (initialRole || form.experience?.[0]?.role || 'Tele - Caller').trim();
  const [selectedRole, setSelectedRole] = useState(initialRoleClean);
  const [customRole, setCustomRole] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [suggestions, setSuggestions] = useState(getLocalRoleSuggestions(initialRoleClean));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Fetch suggestions from AI endpoint or update templates when role changes
  const fetchSuggestions = async (roleToFetch: string) => {
    const roleClean = roleToFetch.trim() || 'Professional';
    setSelectedRole(roleClean);
    setIsGenerating(true);
    // Instant switch to local templates
    setSuggestions(getLocalRoleSuggestions(roleClean));

    try {
      const res = await fetch('/api/candidate/resume/suggest-summaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: roleClean, skills: form.skills || [] })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.suggestions && data.suggestions.length >= 4) {
          setSuggestions(data.suggestions);
        }
      }
    } catch (err) {
      console.warn('AI suggestions fetch warning, using local templates:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const applySummary = (text: string, id: string) => {
    setForm({ ...form, summary: text });
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 3000);
  };

  const HintBox = ({ children }: { children: React.ReactNode }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: isDark ? 'rgba(245,158,11,0.1)' : 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8, padding: '5px 10px', marginTop: 5 }}>
      <AlertCircle size={12} color="#f59e0b" style={{ flexShrink: 0 }} />
      <span style={{ color: '#f59e0b', fontSize: '0.76rem', fontWeight: 600 }}>{children}</span>
    </div>
  );

  return (
    <div style={{ display:'flex',flexDirection:'column',gap:'1rem' }}>
      <SectionTitle icon={<User size={16}/>} title="Personal Information" color={C.text} />
      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.875rem' }}>
        <F id="ats-name"     label="Full Name *"      value={form.name}     onChange={v=>setForm({...form,name:v})}     placeholder="e.g. Rahul Sharma"          IS={IS} LS={LS} />
        <F id="ats-email"    label="Email Address *"  value={form.email}    onChange={v=>setForm({...form,email:v})}    type="email" placeholder="you@email.com"  IS={IS} LS={LS} />
        <F id="ats-phone"    label="Phone Number *"   value={form.phone}    onChange={v=>setForm({...form,phone:v.replace(/[^0-9+\-\s]/g,'')})} placeholder="+91 99999 99999" IS={IS} LS={LS} />
        <F id="ats-location" label="Location *"       value={form.location} onChange={v=>setForm({...form,location:v})} placeholder="Chennai, Tamil Nadu"         IS={IS} LS={LS} />

        {/* LinkedIn with hint */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <label style={{...LS, marginBottom: 0, flex: 1}}>LinkedIn URL</label>
            {!form.linkedin && <span style={{ fontSize: '0.7rem', background: 'rgba(239,68,68,0.12)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 100, padding: '2px 8px', fontWeight: 700 }}>⚠ Required for ATS</span>}
          </div>
          <input id="ats-linkedin" value={form.linkedin} onChange={e=>setForm({...form,linkedin:e.target.value})} placeholder="linkedin.com/in/yourname" style={IS} />
          {!form.linkedin && <HintBox>Add this — ATS gives +2 pts for LinkedIn. Format: linkedin.com/in/<strong>yourname</strong></HintBox>}
        </div>

        {/* GitHub with hint */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <label style={{...LS, marginBottom: 0, flex: 1}}>GitHub URL</label>
            {!form.github && <span style={{ fontSize: '0.7rem', background: 'rgba(245,158,11,0.12)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 100, padding: '2px 8px', fontWeight: 700 }}>Recommended</span>}
          </div>
          <input id="ats-github" value={form.github} onChange={e=>setForm({...form,github:e.target.value})} placeholder="github.com/yourname" style={IS} />
          {!form.github && <HintBox>Technical recruiters check GitHub. Format: github.com/<strong>yourname</strong></HintBox>}
        </div>
      </div>

      {/* Professional Summary Textarea with Character Counter */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <label style={{ ...LS, marginBottom: 0 }}>
            Professional Summary * <span style={{ fontWeight: 400 }}>(min 30 chars)</span>
          </label>
          <span style={{ fontSize: '0.76rem', fontWeight: 600, color: form.summary.length >= 30 ? (form.summary.length >= 80 ? '#10b981' : '#f59e0b') : '#ef4444' }}>
            {form.summary.length} characters {form.summary.length >= 80 ? '• Optimal ATS Length' : ''}
          </span>
        </div>
        <textarea
          id="ats-summary"
          value={form.summary}
          onChange={e => setForm({ ...form, summary: e.target.value })}
          rows={4}
          placeholder="Briefly describe your experience, skills, and career goals in 3-5 sentences..."
          style={{ ...IS, resize: 'vertical' }}
        />
        {form.summary.length < 30 && (
          <HintBox>Choose from the 4 tailored suggestions below to instantly pass this requirement!</HintBox>
        )}
      </div>

      {/* ─── 4 AI Professional Summary Suggestions Section ─── */}
      <div style={{
        marginTop: '0.25rem',
        padding: '1.25rem',
        borderRadius: 16,
        background: isDark ? 'rgba(0,180,216,0.04)' : 'rgba(0,119,182,0.03)',
        border: `1.5px solid ${isDark ? 'rgba(0,180,216,0.2)' : 'rgba(0,119,182,0.15)'}`
      }}>
        {/* Suggestion Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg, #0077B6, #00B4D8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={16} color="white" />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: C.text }}>
                Tailored ATS Summaries for <span style={{ color: '#00B4D8' }}>"{selectedRole}"</span>
              </h4>
              <p style={{ margin: 0, fontSize: '0.76rem', color: C.textMuted }}>
                Choose any of the 4 variations below to automatically insert into your resume:
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchSuggestions(selectedRole)}
            disabled={isGenerating}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: isDark ? 'rgba(255,255,255,0.08)' : 'white',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1'}`,
              color: C.text,
              borderRadius: 10,
              padding: '6px 12px',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: isGenerating ? 'not-allowed' : 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            }}
          >
            <RefreshCw size={13} style={{ animation: isGenerating ? 'spin 1s linear infinite' : 'none' }} />
            {isGenerating ? 'Generating...' : 'Refresh AI Ideas'}
          </button>
        </div>

        {/* Quick Role Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: '1rem' }}>
          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: C.textMuted, marginRight: 2 }}>
            Switch Role:
          </span>
          {POPULAR_SUMMARY_ROLES.map(r => {
            const active = selectedRole.toLowerCase() === r.value.toLowerCase() || (r.value === 'Tele - Caller' && selectedRole.toLowerCase().includes('tele'));
            return (
              <button
                key={r.value}
                type="button"
                onClick={() => fetchSuggestions(r.value)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 100,
                  fontSize: '0.75rem',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  border: active ? '1.5px solid #00B4D8' : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
                  background: active ? (isDark ? 'rgba(0,180,216,0.2)' : 'rgba(0,119,182,0.1)') : (isDark ? 'rgba(255,255,255,0.03)' : 'white'),
                  color: active ? '#00B4D8' : C.text,
                  transition: 'all 0.2s ease',
                }}
              >
                <span>{r.icon}</span>
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>

        {/* Custom Role Input Row */}
        <div style={{ display: 'flex', gap: 8, marginBottom: '1rem' }}>
          <input
            type="text"
            placeholder="Or type custom job role (e.g. Graphic Designer, DevOps Engineer)..."
            value={customRole}
            onChange={e => setCustomRole(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (customRole.trim()) { fetchSuggestions(customRole); setCustomRole(''); }
              }
            }}
            style={{
              flex: 1,
              padding: '6px 12px',
              borderRadius: 10,
              fontSize: '0.8rem',
              background: isDark ? 'rgba(255,255,255,0.06)' : 'white',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#cbd5e1'}`,
              color: C.inputText,
              outline: 'none'
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (customRole.trim()) {
                fetchSuggestions(customRole);
                setCustomRole('');
              }
            }}
            style={{
              padding: '6px 14px',
              borderRadius: 10,
              background: 'linear-gradient(135deg, #0077B6, #00B4D8)',
              color: 'white',
              border: 'none',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <Wand2 size={13} /> Generate
          </button>
        </div>

        {/* 4 Suggestion Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.875rem' }}>
          {suggestions.map((item, idx) => {
            const isApplied = form.summary === item.text || copiedId === item.id;
            const badgeColors = [
              { bg: 'rgba(0,119,182,0.1)', border: 'rgba(0,119,182,0.3)', text: '#0077B6' },
              { bg: 'rgba(99,102,241,0.1)', border: 'rgba(99,102,241,0.3)', text: '#6366F1' },
              { bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)', text: '#10B981' },
              { bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', text: '#F59E0B' },
            ];
            const badgeCol = badgeColors[idx % badgeColors.length];

            return (
              <div
                key={item.id || idx}
                onClick={() => applySummary(item.text, item.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  borderRadius: 14,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  background: isApplied
                    ? (isDark ? 'rgba(0,180,216,0.12)' : 'rgba(0,180,216,0.08)')
                    : (isDark ? 'rgba(255,255,255,0.03)' : 'white'),
                  border: isApplied
                    ? '2px solid #00B4D8'
                    : `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
                  boxShadow: isApplied
                    ? '0 4px 16px rgba(0,180,216,0.2)'
                    : '0 1px 3px rgba(0,0,0,0.04)',
                  position: 'relative'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 100,
                      background: badgeCol.bg,
                      border: `1px solid ${badgeCol.border}`,
                      color: badgeCol.text,
                      textTransform: 'uppercase',
                      letterSpacing: '0.4px'
                    }}>
                      {item.badge}
                    </span>

                    {isApplied ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#10B981', fontSize: '0.74rem', fontWeight: 700 }}>
                        <Check size={14} /> Applied
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.7rem', color: C.textMuted, fontWeight: 500 }}>
                        Click to apply
                      </span>
                    )}
                  </div>

                  <h5 style={{ margin: '0 0 6px 0', fontSize: '0.85rem', fontWeight: 700, color: C.text }}>
                    {item.title}
                  </h5>

                  <p style={{ margin: 0, fontSize: '0.78rem', color: isDark ? 'rgba(255,255,255,0.8)' : '#334155', lineHeight: 1.6 }}>
                    "{item.text}"
                  </p>
                </div>

                <div style={{ marginTop: '0.875rem', paddingTop: '0.6rem', borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9'}`, display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); applySummary(item.text, item.id); }}
                    style={{
                      background: isApplied ? '#10B981' : (isDark ? 'rgba(0,180,216,0.2)' : 'rgba(0,119,182,0.1)'),
                      color: isApplied ? 'white' : '#0077B6',
                      border: 'none',
                      borderRadius: 8,
                      padding: '5px 12px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    {isApplied ? <><Check size={13} /> Active in Resume</> : <>Use This Summary &rarr;</>}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Step 1: Experience ───────────────────────────────────────────────────────
function StepExperience({ form, setForm, C, IS, LS, SUB={} }: SP) {
  const add  = () => setForm({...form,experience:[...form.experience,{company:'',role:'',duration:'',description:''}]});
  const del  = (i:number) => setForm({...form,experience:form.experience.filter((_,idx)=>idx!==i)});
  const upd  = (i:number,k:keyof WorkEntry,v:string) => { const e=[...form.experience];e[i]={...e[i],[k]:v};setForm({...form,experience:e}); };
  return (
    <div style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
      <HeaderRow title="Work Experience" icon={<Briefcase size={16}/>} onAdd={add} color={C.text} />
      {form.experience.map((exp,i)=>(
        <div key={i} style={SUB}>
          {form.experience.length>1 && <DelBtn onClick={()=>del(i)} />}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.75rem'}}>
            <F id={`ats-exp-company-${i}`} label="Company Name *" value={exp.company}     onChange={v=>upd(i,'company',v)}     placeholder="e.g. Infosys"          IS={IS} LS={LS} />
            <F id={`ats-exp-role-${i}`}    label="Job Role *"     value={exp.role}        onChange={v=>upd(i,'role',v)}        placeholder="e.g. Software Engineer" IS={IS} LS={LS} />
            <F id={`ats-exp-dur-${i}`}     label="Duration *"     value={exp.duration}    onChange={v=>upd(i,'duration',v)}    placeholder="e.g. Jan 2022 – Present" IS={IS} LS={LS} style={{gridColumn:'1/-1'}} />
          </div>
          <div style={{marginTop:'0.75rem'}}>
            <label style={LS}>Key Responsibilities</label>
            <textarea id={`ats-exp-desc-${i}`} value={exp.description} onChange={e=>upd(i,'description',e.target.value)} rows={3} placeholder="Describe key responsibilities and achievements..." style={{...IS,resize:'vertical'}} />
          </div>
        </div>
      ))}
      <p style={{color:C.textMuted,fontSize:'0.78rem',fontStyle:'italic'}}>💡 Freshers: Add internship or college project experience.</p>
    </div>
  );
}

// ─── Step 2: Education + Certifications ──────────────────────────────────────
function StepEducation({ form, setForm, C, IS, LS, SUB={} }: SP) {
  const addEdu  = () => setForm({...form,education:[...form.education,{degree:'',institution:'',year:'',grade:''}]});
  const delEdu  = (i:number) => setForm({...form,education:form.education.filter((_,idx)=>idx!==i)});
  const updEdu  = (i:number,k:keyof EduEntry,v:string) => { const e=[...form.education];e[i]={...e[i],[k]:v};setForm({...form,education:e}); };
  const addCert = () => setForm({...form,certifications:[...form.certifications,{name:'',issuer:'',year:''}]});
  const delCert = (i:number) => setForm({...form,certifications:form.certifications.filter((_,idx)=>idx!==i)});
  const updCert = (i:number,k:keyof CertEntry,v:string) => { const c=[...form.certifications];c[i]={...c[i],[k]:v};setForm({...form,certifications:c}); };
  return (
    <div style={{display:'flex',flexDirection:'column',gap:'1.25rem'}}>
      <div>
        <HeaderRow title="Education" icon={<GraduationCap size={16}/>} onAdd={addEdu} color={C.text} />
        <div style={{display:'flex',flexDirection:'column',gap:'0.75rem',marginTop:'0.75rem'}}>
          {form.education.map((edu,i)=>(
            <div key={i} style={SUB}>
              {form.education.length>1 && <DelBtn onClick={()=>delEdu(i)} />}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.75rem'}}>
                <F id={`ats-edu-degree-${i}`} label="Degree *" value={edu.degree} onChange={v=>updEdu(i,'degree',v)} placeholder="e.g. B.Tech Computer Science" IS={IS} LS={LS} />
                <F id={`ats-edu-inst-${i}`}   label="Institution *" value={edu.institution} onChange={v=>updEdu(i,'institution',v)} placeholder="e.g. Anna University" IS={IS} LS={LS} />
                <F id={`ats-edu-year-${i}`}   label="Year *" value={edu.year} onChange={v=>updEdu(i,'year',v.replace(/[^0-9]/g,'').slice(0,4))} placeholder="e.g. 2023" IS={IS} LS={LS} />
                <F id={`ats-edu-grade-${i}`}  label="Grade / CGPA" value={edu.grade} onChange={v=>updEdu(i,'grade',v)} placeholder="e.g. 8.2 CGPA or 78%" IS={IS} LS={LS} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <HeaderRow title="Certifications (Optional)" icon={<Award size={16}/>} onAdd={addCert} color={C.text} />
        <div style={{display:'flex',flexDirection:'column',gap:'0.75rem',marginTop:'0.75rem'}}>
          {form.certifications.map((cert,i)=>(
            <div key={i} style={SUB}>
              {form.certifications.length>1 && <DelBtn onClick={()=>delCert(i)} />}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 120px',gap:'0.75rem'}}>
                <F id={`ats-cert-name-${i}`}   label="Certification Name" value={cert.name}   onChange={v=>updCert(i,'name',v)}   placeholder="e.g. AWS Solutions Architect" IS={IS} LS={LS} />
                <F id={`ats-cert-issuer-${i}`} label="Issuer"             value={cert.issuer} onChange={v=>updCert(i,'issuer',v)} placeholder="e.g. Amazon"                IS={IS} LS={LS} />
                <F id={`ats-cert-year-${i}`}   label="Year"               value={cert.year}   onChange={v=>updCert(i,'year',v.replace(/[^0-9]/g,'').slice(0,4))} placeholder="2023" IS={IS} LS={LS} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Step 3: Skills + Languages ───────────────────────────────────────────────

const POPULAR_SKILL_ROLES = [
  { label: 'Tele - Caller / BPO', value: 'Tele - Caller', icon: '📞' },
  { label: 'Software Engineer', value: 'Software Engineer', icon: '💻' },
  { label: 'Sales & BD', value: 'Business Development Executive', icon: '💼' },
  { label: 'Data Analyst', value: 'Data Analyst', icon: '📊' },
  { label: 'HR Executive', value: 'HR Executive', icon: '👥' },
  { label: 'Digital Marketing', value: 'Digital Marketing', icon: '📱' },
  { label: 'Fresher / Graduate', value: 'Fresher Graduate', icon: '🎓' },
];

const LOCAL_ROLE_SKILLS: Record<string, { technical: string[]; tools: string[]; soft: string[]; all: string[] }> = {
  telecaller: {
    technical: [
      'Outbound Calling',
      'Inbound Call Handling',
      'Cold Calling',
      'Lead Qualification & Scoring',
      'Customer Query Resolution',
      'Tele-sales & Direct Pitching',
      'Escalation Management',
      'Call Quality & Compliance',
      'Script Adherence',
      'Voice & Accent Neutrality'
    ],
    tools: [
      'CRM Systems',
      'Zoho CRM',
      'Salesforce',
      'MS Excel & Spreadsheets',
      'Dialer Software (Vicidial / Ameyo)',
      'Cloud Telephony',
      'Lead Management Systems (LMS)',
      'WhatsApp Business API'
    ],
    soft: [
      'Active Listening',
      'Objection Handling',
      'Persuasion & Closing',
      'Bilingual Communication (English / Tamil / Hindi)',
      'Relationship & Rapport Building',
      'Empathy & Patience',
      'Conflict Resolution',
      'Time Management & Quota Discipline',
      'Stress Tolerance'
    ],
    all: []
  },
  software: {
    technical: [
      'JavaScript (ES6+)',
      'TypeScript',
      'React.js',
      'Next.js',
      'Node.js',
      'Python',
      'SQL & Query Optimization',
      'RESTful APIs',
      'GraphQL',
      'Data Structures & Algorithms',
      'System Design & Scalability',
      'Microservices',
      'Clean Code Architecture'
    ],
    tools: [
      'Git & GitHub',
      'Docker & Containerization',
      'MongoDB & NoSQL',
      'PostgreSQL / MySQL',
      'AWS Cloud Services',
      'CI/CD Pipelines',
      'Linux & Bash Scripting',
      'Postman API Testing'
    ],
    soft: [
      'Agile / Scrum Methodologies',
      'Code Review & Collaboration',
      'Debugging & Root Cause Analysis',
      'Problem Solving',
      'Technical Documentation',
      'Cross-Functional Teamwork',
      'Sprint Planning'
    ],
    all: []
  },
  sales: {
    technical: [
      'B2B Sales',
      'B2C Sales',
      'Cold Outreach & Prospecting',
      'Lead Generation & Pipeline Management',
      'Consultative Selling',
      'Contract Negotiation & Deal Closing',
      'Revenue Forecasting',
      'Key Account Management (KAM)',
      'Market & Competitor Research',
      'Pitch Deck Presentations'
    ],
    tools: [
      'CRM Management',
      'HubSpot CRM',
      'Salesforce Sales Cloud',
      'LinkedIn Sales Navigator',
      'MS Excel (Sales Trackers)',
      'Email Automation Tools',
      'Google Workspace'
    ],
    soft: [
      'Persuasive Communication',
      'Active Listening',
      'Client Relationship Retention',
      'Objection Handling',
      'Strategic Thinking',
      'Target / Quota Attainment',
      'High Emotional Intelligence',
      'Resilience & Follow-up Discipline',
      'Networking'
    ],
    all: []
  },
  data: {
    technical: [
      'SQL (Joins, Window Functions)',
      'Python for Data Analysis',
      'Exploratory Data Analysis (EDA)',
      'Data Cleaning & Preprocessing',
      'Business Intelligence (BI)',
      'Statistical Modeling & Hypothesis Testing',
      'A/B Testing & Experimentation',
      'Metric Definition & KPI Tracking',
      'Predictive Analytics',
      'Data Warehousing Concepts'
    ],
    tools: [
      'Power BI',
      'Tableau',
      'Advanced MS Excel (Pivot Tables, VLOOKUP)',
      'Google BigQuery',
      'Pandas & NumPy',
      'Google Data Studio / Looker',
      'Jupyter Notebooks',
      'Git Version Control'
    ],
    soft: [
      'Data Storytelling & Presentation',
      'Analytical Problem Solving',
      'Stakeholder Alignment',
      'Business Acumen',
      'Critical Thinking',
      'Attention to Detail',
      'Strategic Insights Translation',
      'Documentation'
    ],
    all: []
  },
  hr: {
    technical: [
      'End-to-End Recruitment',
      'Candidate Sourcing & Pipeline Building',
      'Technical & Non-Technical Screening',
      'Talent Acquisition Strategy',
      'Employee Onboarding & Induction',
      'Performance Appraisal & Management',
      'Statutory Compliance (PF, ESI, Labor Laws)',
      'Employee Engagement & Retention',
      'Payroll Coordination',
      'Exit Formalities & Settlement'
    ],
    tools: [
      'Applicant Tracking Systems (ATS)',
      'LinkedIn Recruiter',
      'Naukri / Job Portal Sourcing',
      'HRMS Software (Keka, Darwinbox, Zoho)',
      'MS Excel / Google Sheets',
      'Background Verification (BGV) Tools',
      'Google Workspace / Slack'
    ],
    soft: [
      'Interpersonal Communication',
      'Conflict Resolution & Mediation',
      'Empathy & Active Listening',
      'Negotiation (Offer Release)',
      'Relationship Building',
      'Organizational Culture Building',
      'Confidentiality & Integrity',
      'Time Management & Multitasking'
    ],
    all: []
  },
  marketing: {
    technical: [
      'Search Engine Optimization (SEO)',
      'Search Engine Marketing (Google Ads / PPC)',
      'Social Media Marketing (SMM)',
      'Meta Ads (Facebook & Instagram)',
      'Content Marketing Strategy',
      'Email Marketing & Drip Campaigns',
      'Conversion Rate Optimization (CRO)',
      'On-Page & Off-Page SEO',
      'Influencer Marketing',
      'Performance Marketing & ROAS'
    ],
    tools: [
      'Google Analytics 4 (GA4)',
      'Google Search Console',
      'SEMrush / Ahrefs',
      'Meta Ads Manager',
      'Mailchimp / HubSpot',
      'WordPress CMS',
      'Canva Graphic Design',
      'Google Tag Manager (GTM)'
    ],
    soft: [
      'Copywriting & Ad Creative Writing',
      'Campaign A/B Testing',
      'Market Trend Analysis',
      'ROI & KPI Tracking',
      'Creative Problem Solving',
      'Brand Awareness Building',
      'Audience Segmentation',
      'Growth Hacking'
    ],
    all: []
  },
  fresher: {
    technical: [
      'Basic Computer Applications',
      'MS Office Suite (Word, Excel, PowerPoint)',
      'Google Docs & Sheets',
      'Internet Research & Data Gathering',
      'Technical Aptitude',
      'Documentation & Reporting',
      'Academic Project Presentation',
      'Fast Typing & Keyboard Skills'
    ],
    tools: [
      'MS Excel & Spreadsheets',
      'Google Workspace',
      'Zoom & MS Teams',
      'Email Communication',
      'Canva Presentations',
      'Cloud Storage (Drive, OneDrive)'
    ],
    soft: [
      'Quick Learner & High Adaptability',
      'Verbal & Written Communication',
      'Teamwork & Collaboration',
      'Time Management & Punctuality',
      'Critical Thinking & Reasoning',
      'Problem Solving Mindset',
      'Multi-tasking Ability',
      'Active Listening',
      'Strong Work Ethic & Integrity',
      'Positive Attitude & Coachability'
    ],
    all: []
  },
  default: {
    technical: [
      'Project Management',
      'Process Improvement & Optimization',
      'Operational Workflow Management',
      'Vendor Management',
      'Quality Assurance & Control',
      'Risk Assessment & Mitigation',
      'Client Relationship Management',
      'Resource Allocation & Budgeting',
      'Reporting & Dashboard Monitoring',
      'Documentation & SOP Creation'
    ],
    tools: [
      'MS Excel & Spreadsheets',
      'Jira / Trello / Project Tools',
      'ERP Systems',
      'Slack / Microsoft Teams',
      'Google Workspace',
      'Presentation Tools (PowerPoint, Canva)'
    ],
    soft: [
      'Cross-Functional Collaboration',
      'Strategic Problem Solving',
      'Stakeholder Communication',
      'Conflict Management',
      'Team Leadership & Mentorship',
      'Negotiation & Persuasion',
      'Adaptability & Resilience',
      'Decision Making & Accountability'
    ],
    all: []
  }
};

// Initialize 'all' skills array for instant access
for (const k of Object.keys(LOCAL_ROLE_SKILLS)) {
  const item = LOCAL_ROLE_SKILLS[k];
  item.all = Array.from(new Set([...item.technical, ...item.tools, ...item.soft]));
}

function getLocalSkillsTemplateKey(role: string): string {
  const r = (role || '').toLowerCase();
  if (r.includes('tele') || r.includes('call') || r.includes('bpo') || r.includes('customer') || r.includes('support') || r.includes('voice')) return 'telecaller';
  if (r.includes('dev') || r.includes('soft') || r.includes('engineer') || r.includes('program') || r.includes('web') || r.includes('full') || r.includes('front') || r.includes('back')) return 'software';
  if (r.includes('sale') || r.includes('business dev') || r.includes('bd') || r.includes('account')) return 'sales';
  if (r.includes('data') || r.includes('analyst') || r.includes('bi') || r.includes('sql') || r.includes('python')) return 'data';
  if (r.includes('hr') || r.includes('recruit') || r.includes('human') || r.includes('talent')) return 'hr';
  if (r.includes('market') || r.includes('seo') || r.includes('sem') || r.includes('digital') || r.includes('content') || r.includes('social media')) return 'marketing';
  if (r.includes('fresh') || r.includes('grad') || r.includes('intern') || r.includes('entry') || r.includes('trainee')) return 'fresher';
  return 'default';
}

interface SL_Props extends SP {
  skillInput: string;
  setSkillInput: (v: string) => void;
  langInput: string;
  setLangInput: (v: string) => void;
  suggestedKeywords?: string[];
  detectedRole?: string;
  isDark?: boolean;
}

function StepSkillsLang({
  form,
  setForm,
  skillInput,
  setSkillInput,
  langInput,
  setLangInput,
  C,
  IS,
  LS,
  SUB = {},
  suggestedKeywords = [],
  detectedRole = '',
  isDark = false
}: SL_Props) {
  const initialRoleClean = (detectedRole || form.experience?.[0]?.role || 'Tele - Caller').trim();
  const [selectedRole, setSelectedRole] = useState(initialRoleClean);
  const [customRole, setCustomRole] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | 'technical' | 'tools' | 'soft'>('all');

  const initialKey = getLocalSkillsTemplateKey(initialRoleClean);
  const [roleSkills, setRoleSkills] = useState<{ technical: string[]; tools: string[]; soft: string[]; all: string[] }>(
    LOCAL_ROLE_SKILLS[initialKey] || LOCAL_ROLE_SKILLS.default
  );

  const addSkill = (s?: string) => {
    const sk = (s || skillInput).trim();
    if (sk && !form.skills.some(x => x.toLowerCase() === sk.toLowerCase())) {
      setForm({ ...form, skills: [...form.skills, sk] });
    }
    if (!s) setSkillInput('');
  };

  const toggleSkill = (s: string) => {
    const clean = s.trim();
    if (!clean) return;
    const exists = form.skills.some(x => x.toLowerCase() === clean.toLowerCase());
    if (exists) {
      setForm({ ...form, skills: form.skills.filter(x => x.toLowerCase() !== clean.toLowerCase()) });
    } else {
      setForm({ ...form, skills: [...form.skills, clean] });
    }
  };

  const addTop8Skills = () => {
    const unadded = roleSkills.all.filter(s => !form.skills.some(x => x.toLowerCase() === s.toLowerCase()));
    const toAdd = unadded.slice(0, 8);
    if (toAdd.length > 0) {
      setForm({ ...form, skills: [...form.skills, ...toAdd] });
    }
  };

  const fetchRoleSkills = async (roleToFetch: string) => {
    const roleClean = roleToFetch.trim() || 'Professional';
    setSelectedRole(roleClean);
    setIsGenerating(true);
    const key = getLocalSkillsTemplateKey(roleClean);
    const local = LOCAL_ROLE_SKILLS[key] || LOCAL_ROLE_SKILLS.default;
    setRoleSkills(local);

    try {
      const res = await fetch('/api/candidate/resume/suggest-skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: roleClean })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.skills && data.skills.all && data.skills.all.length >= 20) {
          setRoleSkills(data.skills);
        }
      }
    } catch (err) {
      console.warn('Skills fetch error, using local fallback:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const addLang = () => {
    const l = langInput.trim();
    if (l && !form.languages.find(x => x.language.toLowerCase() === l.toLowerCase())) {
      setForm({ ...form, languages: [...form.languages, { language: l, proficiency: 'Fluent' }] });
    }
    setLangInput('');
  };

  const updLangProf = (i: number, v: string) => {
    const la = [...form.languages];
    la[i] = { ...la[i], proficiency: v };
    setForm({ ...form, languages: la });
  };

  const delLang = (i: number) => setForm({ ...form, languages: form.languages.filter((_, idx) => idx !== i) });
  const SS: React.CSSProperties = { ...IS, appearance: 'none' as any };

  // Missing ATS keywords from initial analysis
  const pendingSuggestions = suggestedKeywords.filter(
    kw => !form.skills.map(s => s.toLowerCase()).includes(kw.toLowerCase())
  );

  // Filter skills by active tab
  const visibleSkills = activeCategory === 'all'
    ? roleSkills.all
    : activeCategory === 'technical'
    ? roleSkills.technical
    : activeCategory === 'tools'
    ? roleSkills.tools
    : roleSkills.soft;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* ─── Top Skills Section ─── */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <SectionTitle icon={<Star size={16} />} title="Skills" color={C.text} />
          <span style={{
            fontSize: '0.78rem',
            fontWeight: 700,
            padding: '2px 10px',
            borderRadius: 100,
            background: form.skills.length >= 8 ? 'rgba(16,185,129,0.1)' : form.skills.length >= 3 ? 'rgba(0,180,216,0.1)' : 'rgba(239,68,68,0.1)',
            color: form.skills.length >= 8 ? '#10B981' : form.skills.length >= 3 ? '#00B4D8' : '#ef4444',
            border: `1px solid ${form.skills.length >= 8 ? 'rgba(16,185,129,0.3)' : form.skills.length >= 3 ? 'rgba(0,180,216,0.3)' : 'rgba(239,68,68,0.3)'}`
          }}>
            {form.skills.length} skills added {form.skills.length >= 8 ? '• Optimal ATS Density' : ''}
          </span>
        </div>

        {/* Missing keywords from ATS analysis */}
        {pendingSuggestions.length > 0 && (
          <div style={{
            marginTop: '0.5rem',
            background: 'rgba(239,68,68,0.06)',
            border: '1.5px solid rgba(239,68,68,0.25)',
            borderRadius: 14,
            padding: '0.875rem',
            marginBottom: '0.75rem'
          }}>
            <p style={{ color: '#ef4444', fontWeight: 700, fontSize: '0.82rem', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertCircle size={14} />
              Missing ATS Keywords for <strong>"{detectedRole || 'your role'}"</strong> (Click to add for +5 pts):
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {pendingSuggestions.map((kw, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => addSkill(kw)}
                  style={{
                    background: 'rgba(239,68,68,0.12)',
                    border: '1px solid rgba(239,68,68,0.35)',
                    borderRadius: 100,
                    padding: '4px 12px',
                    color: '#ef4444',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    transition: 'all 0.15s'
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.22)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.12)')}
                >
                  <Plus size={11} /> {kw}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Skill manual input */}
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
          <input
            id="ats-skill-input"
            value={skillInput}
            onChange={e => setSkillInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSkill();
              }
            }}
            placeholder="Type custom skill & press Enter (e.g. React, Python, Cold Calling, SQL)"
            style={{ ...IS, flex: 1 }}
          />
          <button
            id="ats-add-skill"
            type="button"
            onClick={() => addSkill()}
            style={{
              padding: '0.8rem 1.25rem',
              borderRadius: 12,
              background: 'linear-gradient(135deg,#0077B6,#00B4D8)',
              border: 'none',
              color: 'white',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '0.85rem',
              whiteSpace: 'nowrap'
            }}
          >
            Add
          </button>
        </div>

        {/* Selected skills list */}
        {form.skills.length > 0 && (
          <div style={{ marginTop: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: C.textMuted }}>
                Selected Skills on Resume:
              </span>
              <button
                type="button"
                onClick={() => setForm({ ...form, skills: [] })}
                style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '0.72rem', cursor: 'pointer', fontWeight: 600 }}
              >
                Clear all
              </button>
            </div>
            <div id="ats-skills-list" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {form.skills.map(s => (
                <div
                  key={s}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: isDark ? 'rgba(0,180,216,0.15)' : 'rgba(0,119,182,0.08)',
                    border: `1.5px solid ${isDark ? 'rgba(0,180,216,0.35)' : 'rgba(0,119,182,0.25)'}`,
                    borderRadius: 100,
                    padding: '5px 12px',
                    color: isDark ? '#38bdf8' : '#0077B6',
                    fontSize: '0.82rem',
                    fontWeight: 700
                  }}
                >
                  <span>{s}</span>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, skills: form.skills.filter(x => x !== s) })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: 0, display: 'flex' }}
                    title="Remove skill"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ATS Density Hints */}
        {form.skills.length < 3 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: 8, padding: '6px 12px', marginTop: 10 }}>
            <AlertCircle size={13} color="#f59e0b" />
            <span style={{ color: '#f59e0b', fontSize: '0.78rem', fontWeight: 600 }}>
              Add at least {3 - form.skills.length} more skill{3 - form.skills.length > 1 ? 's' : ''} — required for ATS (min 3)
            </span>
          </div>
        ) : form.skills.length < 8 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(0,180,216,0.08)', border: '1px solid rgba(0,180,216,0.25)', borderRadius: 8, padding: '6px 12px', marginTop: 10 }}>
            <TrendingUp size={13} color="#00B4D8" />
            <span style={{ color: '#00B4D8', fontSize: '0.78rem', fontWeight: 600 }}>
              Good start! Pick {8 - form.skills.length} more from the 25+ suggestions below for 90+ ATS keyword density.
            </span>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 8, padding: '6px 12px', marginTop: 10 }}>
            <Check size={13} color="#10B981" />
            <span style={{ color: '#10B981', fontSize: '0.78rem', fontWeight: 600 }}>
              ✓ Perfect ATS Keyword Density ({form.skills.length} skills added • ATS Score Booster active!)
            </span>
          </div>
        )}
      </div>

      {/* ─── 25+ Role-Tailored Skills Suggestions Box ─── */}
      <div style={{
        padding: '1.25rem',
        borderRadius: 16,
        background: isDark ? 'rgba(0,180,216,0.04)' : 'rgba(0,119,182,0.03)',
        border: `1.5px solid ${isDark ? 'rgba(0,180,216,0.2)' : 'rgba(0,119,182,0.15)'}`
      }}>
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg, #0077B6, #00B4D8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Code2 size={16} color="white" />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: C.text }}>
                Suggested Skills for <span style={{ color: '#00B4D8' }}>"{selectedRole}"</span>
                <span style={{ marginLeft: 6, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(0,180,216,0.12)', color: '#00B4D8', padding: '2px 8px', borderRadius: 100 }}>
                  {roleSkills.all.length}+ Skills Available
                </span>
              </h4>
              <p style={{ margin: 0, fontSize: '0.76rem', color: C.textMuted }}>
                Click any skill to instantly add or remove from your resume:
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={addTop8Skills}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: 'linear-gradient(135deg, #0077B6, #00B4D8)',
                color: 'white',
                border: 'none',
                borderRadius: 10,
                padding: '6px 12px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0,180,216,0.2)'
              }}
            >
              <Plus size={13} /> + Add Top 8 Skills
            </button>
            <button
              type="button"
              onClick={() => fetchRoleSkills(selectedRole)}
              disabled={isGenerating}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: isDark ? 'rgba(255,255,255,0.08)' : 'white',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1'}`,
                color: C.text,
                borderRadius: 10,
                padding: '6px 12px',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: isGenerating ? 'not-allowed' : 'pointer'
              }}
            >
              <RefreshCw size={13} style={{ animation: isGenerating ? 'spin 1s linear infinite' : 'none' }} />
              {isGenerating ? 'Generating...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Role Chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: '1rem' }}>
          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: C.textMuted, marginRight: 2 }}>
            Switch Role:
          </span>
          {POPULAR_SKILL_ROLES.map(r => {
            const active = selectedRole.toLowerCase() === r.value.toLowerCase() || (r.value === 'Tele - Caller' && selectedRole.toLowerCase().includes('tele'));
            return (
              <button
                key={r.value}
                type="button"
                onClick={() => fetchRoleSkills(r.value)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 100,
                  fontSize: '0.75rem',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  border: active ? '1.5px solid #00B4D8' : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
                  background: active ? (isDark ? 'rgba(0,180,216,0.2)' : 'rgba(0,119,182,0.1)') : (isDark ? 'rgba(255,255,255,0.03)' : 'white'),
                  color: active ? '#00B4D8' : C.text,
                  transition: 'all 0.2s ease'
                }}
              >
                <span>{r.icon}</span>
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>

        {/* Custom Role Input */}
        <div style={{ display: 'flex', gap: 8, marginBottom: '1rem' }}>
          <input
            type="text"
            placeholder="Or type custom job role (e.g. Civil Engineer, QA Tester, Graphic Designer)..."
            value={customRole}
            onChange={e => setCustomRole(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (customRole.trim()) {
                  fetchRoleSkills(customRole);
                  setCustomRole('');
                }
              }
            }}
            style={{
              flex: 1,
              padding: '6px 12px',
              borderRadius: 10,
              fontSize: '0.8rem',
              background: isDark ? 'rgba(255,255,255,0.06)' : 'white',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#cbd5e1'}`,
              color: C.inputText,
              outline: 'none'
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (customRole.trim()) {
                fetchRoleSkills(customRole);
                setCustomRole('');
              }
            }}
            style={{
              padding: '6px 14px',
              borderRadius: 10,
              background: 'linear-gradient(135deg, #0077B6, #00B4D8)',
              color: 'white',
              border: 'none',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <Wand2 size={13} /> Generate
          </button>
        </div>

        {/* Category Tabs */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: '0.875rem' }}>
          {[
            { id: 'all', label: `All (${roleSkills.all.length})` },
            { id: 'technical', label: `🛠️ Technical / Hard (${roleSkills.technical.length})` },
            { id: 'tools', label: `💻 Tools & Software (${roleSkills.tools.length})` },
            { id: 'soft', label: `🤝 Soft Skills (${roleSkills.soft.length})` }
          ].map(tab => {
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id as any)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 8,
                  fontSize: '0.74rem',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  border: active ? '1.5px solid #00B4D8' : `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
                  background: active ? (isDark ? 'rgba(0,180,216,0.2)' : 'rgba(0,119,182,0.12)') : (isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc'),
                  color: active ? '#00B4D8' : C.textMuted,
                  transition: 'all 0.15s ease'
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 20+ Skill Badges Cloud */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', maxHeight: 220, overflowY: 'auto', padding: '2px' }}>
          {visibleSkills.map((sk, idx) => {
            const isAdded = form.skills.some(x => x.toLowerCase() === sk.toLowerCase());
            return (
              <button
                key={`${sk}-${idx}`}
                type="button"
                onClick={() => toggleSkill(sk)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 12px',
                  borderRadius: 100,
                  fontSize: '0.78rem',
                  fontWeight: isAdded ? 700 : 500,
                  cursor: 'pointer',
                  border: isAdded
                    ? '1.5px solid #00B4D8'
                    : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`,
                  background: isAdded
                    ? (isDark ? 'rgba(0,180,216,0.25)' : 'rgba(0,119,182,0.15)')
                    : (isDark ? 'rgba(255,255,255,0.04)' : 'white'),
                  color: isAdded ? (isDark ? '#38bdf8' : '#0077B6') : C.text,
                  boxShadow: isAdded ? '0 2px 6px rgba(0,180,216,0.15)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                {isAdded ? <Check size={12} color="#10B981" /> : <Plus size={12} color={C.textMuted} />}
                <span>{sk}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Languages Section ─── */}
      <div>
        <SectionTitle icon={<Languages size={16} />} title="Languages Spoken" color={C.text} />
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
          <input
            id="ats-lang-input"
            value={langInput}
            onChange={e => setLangInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addLang();
              }
            }}
            placeholder="Type language & press Enter (e.g. English, Tamil, Hindi)"
            style={{ ...IS, flex: 1 }}
          />
          <button
            id="ats-add-lang"
            type="button"
            onClick={addLang}
            style={{
              padding: '0.8rem 1.25rem',
              borderRadius: 12,
              background: 'rgba(99,102,241,0.85)',
              border: 'none',
              color: 'white',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '0.85rem',
              whiteSpace: 'nowrap'
            }}
          >
            Add
          </button>
        </div>
        {form.languages.length > 0 && (
          <div id="ats-langs-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.75rem' }}>
            {form.languages.map((l, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: C.subCard, border: `1px solid ${C.subBorder}`, borderRadius: 10, padding: '0.6rem 0.875rem' }}>
                <Globe size={14} color="#6366f1" style={{ flexShrink: 0 }} />
                <span style={{ color: C.text, fontWeight: 600, fontSize: '0.88rem', flex: 1 }}>{l.language}</span>
                <select id={`ats-lang-prof-${i}`} value={l.proficiency} onChange={e => updLangProf(i, e.target.value)} style={{ ...SS, width: 'auto', padding: '4px 8px', fontSize: '0.82rem', borderRadius: 8, flex: '0 0 auto', background: C.select, color: C.inputText }}>
                  {PROFICIENCY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <button type="button" onClick={() => delLang(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(239,68,68,0.6)', display: 'flex', padding: 0 }}>
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <p style={{ color: C.textMuted, fontSize: '0.78rem', marginTop: '0.5rem' }}>
          💡 Languages boost ATS scores — add all languages you speak professionally
        </p>
      </div>
    </div>
  );
}

// ─── Step 4: Projects ─────────────────────────────────────────────────────────

const POPULAR_TECH_SUGGESTIONS = [
  'React', 'Next.js', 'Node.js', 'TypeScript', 'JavaScript', 'Python', 'SQL',
  'MongoDB', 'PostgreSQL', 'Tailwind CSS', 'Express.js', 'Docker', 'AWS',
  'Firebase', 'Git', 'REST APIs', 'Redux', 'Power BI', 'Excel', 'Tableau',
  'Zoho CRM', 'Salesforce', 'Figma', 'HTML/CSS'
];

const PRESET_TECH_BUNDLES = [
  { label: '⚡ MERN', techs: ['React', 'Node.js', 'Express.js', 'MongoDB'] },
  { label: '🌐 Modern Web', techs: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'] },
  { label: '📊 Python & Data', techs: ['Python', 'SQL', 'Pandas', 'Power BI'] },
  { label: '☁️ Cloud & APIs', techs: ['Node.js', 'PostgreSQL', 'Docker', 'AWS', 'REST APIs'] },
  { label: '💼 CRM & Tools', techs: ['Zoho CRM', 'Salesforce', 'MS Excel', 'Google Sheets'] },
];

function toggleTechInStack(currentStack: string, tech: string): string {
  const list = (currentStack || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const exists = list.some(s => s.toLowerCase() === tech.toLowerCase());
  let nextList: string[];
  if (exists) {
    nextList = list.filter(s => s.toLowerCase() !== tech.toLowerCase());
  } else {
    nextList = [...list, tech];
  }
  return nextList.join(', ');
}

function applyBundleToStack(currentStack: string, bundleTechs: string[]): string {
  const list = (currentStack || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const lowerList = list.map(s => s.toLowerCase());
  const toAdd = bundleTechs.filter(b => !lowerList.includes(b.toLowerCase()));
  return [...list, ...toAdd].join(', ');
}

function StepProjects({ form, setForm, C, IS, LS, SUB = {}, isDark = false }: SP & { isDark?: boolean }) {
  const add = () => setForm({ ...form, projects: [...form.projects, { name: '', techStack: '', description: '', url: '' }] });
  const del = (i: number) => setForm({ ...form, projects: form.projects.filter((_, idx) => idx !== i) });
  const upd = (i: number, k: keyof ProjectEntry, v: string) => {
    const p = [...form.projects];
    p[i] = { ...p[i], [k]: v };
    setForm({ ...form, projects: p });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <HeaderRow title="Projects (Optional)" icon={<Code2 size={16} />} onAdd={add} color={C.text} />
      <p style={{ color: C.textMuted, fontSize: '0.82rem', marginTop: -8 }}>
        Adding projects significantly boosts ATS scores for developers & freshers.
      </p>

      {form.projects.map((proj, i) => {
        const currentTechs = (proj.techStack || '')
          .split(',')
          .map(s => s.trim().toLowerCase())
          .filter(Boolean);

        return (
          <div key={i} style={SUB}>
            {form.projects.length > 1 && <DelBtn onClick={() => del(i)} />}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <F
                id={`ats-proj-name-${i}`}
                label="Project Name"
                value={proj.name}
                onChange={v => upd(i, 'name', v)}
                placeholder="e.g. E-commerce Platform"
                IS={IS}
                LS={LS}
              />

              {/* Tech Stack Field */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={LS}>Tech Stack</label>
                  {proj.techStack && (
                    <span style={{ fontSize: '0.7rem', color: '#00B4D8', fontWeight: 600 }}>
                      {proj.techStack.split(',').filter(x => x.trim()).length} tech listed
                    </span>
                  )}
                </div>
                <input
                  id={`ats-proj-tech-${i}`}
                  value={proj.techStack}
                  onChange={e => upd(i, 'techStack', e.target.value)}
                  placeholder="e.g. React, Node.js, MySQL"
                  style={IS}
                />
              </div>

              <F
                id={`ats-proj-url-${i}`}
                label="Project URL"
                value={proj.url}
                onChange={v => upd(i, 'url', v)}
                placeholder="github.com/you/project"
                IS={IS}
                LS={LS}
                style={{ gridColumn: '1/-1' }}
              />
            </div>

            {/* ─── Tech Stack Quick Suggestions Box ─── */}
            <div style={{
              marginTop: '0.75rem',
              padding: '0.75rem 0.875rem',
              borderRadius: 12,
              background: isDark ? 'rgba(0,180,216,0.04)' : 'rgba(0,119,182,0.03)',
              border: `1px solid ${isDark ? 'rgba(0,180,216,0.18)' : 'rgba(0,119,182,0.12)'}`
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Code2 size={13} color="#00B4D8" />
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: C.text }}>
                    Suggested Tech Stacks (Click to add):
                  </span>
                </div>
                {/* Preset Bundles */}
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {PRESET_TECH_BUNDLES.map(b => (
                    <button
                      key={b.label}
                      type="button"
                      onClick={() => upd(i, 'techStack', applyBundleToStack(proj.techStack, b.techs))}
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 6,
                        background: isDark ? 'rgba(0,180,216,0.15)' : 'rgba(0,119,182,0.08)',
                        border: `1px solid ${isDark ? 'rgba(0,180,216,0.3)' : 'rgba(0,119,182,0.2)'}`,
                        color: isDark ? '#38bdf8' : '#0077B6',
                        cursor: 'pointer'
                      }}
                      title={`Add ${b.techs.join(', ')}`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Candidate's own skills from Step 3 if available */}
              {form.skills && form.skills.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 600, color: C.textMuted, marginRight: 2 }}>
                    From Your Skills:
                  </span>
                  {form.skills.slice(0, 8).map(sk => {
                    const isAdded = currentTechs.includes(sk.toLowerCase());
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => upd(i, 'techStack', toggleTechInStack(proj.techStack, sk))}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          fontSize: '0.72rem',
                          fontWeight: isAdded ? 700 : 500,
                          padding: '2px 8px',
                          borderRadius: 100,
                          cursor: 'pointer',
                          border: isAdded ? '1px solid #10b981' : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`,
                          background: isAdded ? (isDark ? 'rgba(16,185,129,0.2)' : 'rgba(16,185,129,0.1)') : (isDark ? 'rgba(255,255,255,0.03)' : 'white'),
                          color: isAdded ? '#10b981' : C.text
                        }}
                      >
                        {isAdded ? <Check size={10} color="#10b981" /> : <Plus size={10} color={C.textMuted} />}
                        <span>{sk}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Popular Tech Chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {POPULAR_TECH_SUGGESTIONS.map(tech => {
                  const isAdded = currentTechs.includes(tech.toLowerCase());
                  return (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => upd(i, 'techStack', toggleTechInStack(proj.techStack, tech))}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: '0.72rem',
                        fontWeight: isAdded ? 700 : 500,
                        padding: '3px 9px',
                        borderRadius: 100,
                        cursor: 'pointer',
                        border: isAdded
                          ? '1.5px solid #00B4D8'
                          : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
                        background: isAdded
                          ? (isDark ? 'rgba(0,180,216,0.25)' : 'rgba(0,119,182,0.15)')
                          : (isDark ? 'rgba(255,255,255,0.03)' : 'white'),
                        color: isAdded ? (isDark ? '#38bdf8' : '#0077B6') : C.text,
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {isAdded ? <Check size={11} color="#10B981" /> : <Plus size={11} color={C.textMuted} />}
                      <span>{tech}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginTop: '0.75rem' }}>
              <label style={LS}>Description</label>
              <textarea
                id={`ats-proj-desc-${i}`}
                value={proj.description}
                onChange={e => upd(i, 'description', e.target.value)}
                rows={2}
                placeholder="What this project does, your role, and key outcomes..."
                style={{ ...IS, resize: 'vertical' }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
interface FP { id?:string;label:string;value:string;onChange:(v:string)=>void;placeholder?:string;type?:string;IS:React.CSSProperties;LS:React.CSSProperties;style?:React.CSSProperties; }
function F({ id,label,value,onChange,placeholder,type='text',IS,LS,style:extra={} }: FP) {
  return (
    <div style={{display:'flex',flexDirection:'column',...extra}}>
      <label style={LS}>{label}</label>
      <input id={id} type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} style={IS} />
    </div>
  );
}
function SectionTitle({ icon,title,color }: { icon:React.ReactNode;title:string;color:string }) {
  return <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}><div style={{color:'#00B4D8'}}>{icon}</div><span style={{color,fontWeight:700,fontSize:'0.95rem'}}>{title}</span></div>;
}
function HeaderRow({ icon,title,onAdd,color }: { icon:React.ReactNode;title:string;onAdd:()=>void;color:string }) {
  return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
      <SectionTitle icon={icon} title={title} color={color} />
      <button onClick={onAdd} style={{background:'rgba(0,180,216,0.1)',border:'1px solid rgba(0,180,216,0.3)',borderRadius:8,padding:'4px 12px',color:'#00B4D8',fontSize:'0.8rem',fontWeight:600,cursor:'pointer',display:'flex',alignItems:'center',gap:4}}><Plus size={12}/>Add</button>
    </div>
  );
}
function DelBtn({ onClick }: { onClick:()=>void }) {
  return <button onClick={onClick} style={{position:'absolute',top:10,right:10,background:'rgba(239,68,68,0.1)',border:'none',borderRadius:6,padding:4,cursor:'pointer',color:'#ef4444'}}><Trash2 size={12}/></button>;
}
function PortfolioUpsell({ candidateId,onSkip,onSuccess,hasAccess,C,isDark }: { candidateId:string;onSkip:()=>void;onSuccess:()=>void;hasAccess?:boolean;C:Colors;isDark:boolean }) {
  const [showPaywall,setShowPaywall]=useState(false);

  const handleAction = () => {
    onSuccess();
  };

  return (
    <div style={{background:isDark?'linear-gradient(135deg,rgba(99,102,241,0.15),rgba(168,85,247,0.1))':'linear-gradient(135deg,rgba(99,102,241,0.08),rgba(168,85,247,0.05))',border:'1px solid rgba(139,92,246,0.3)',borderRadius:20,padding:'1.75rem',textAlign:'center'}}>
      <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(16,185,129,0.15)',border:'1px solid rgba(16,185,129,0.3)',borderRadius:100,padding:'4px 12px',color:'#10b981',fontSize:'0.75rem',fontWeight:800,marginBottom:10,textTransform:'uppercase',letterSpacing:'0.05em'}}>
        <Globe size={12} /> 2-in-1 Flow: Portfolio Generated
      </div>
      <h3 style={{color:C.text,fontWeight:800,fontSize:'1.15rem',marginBottom:8}}>Your Personal Portfolio Website is Ready! 🌐</h3>
      <p style={{color:C.textMuted,fontSize:'0.88rem',marginBottom:'1.25rem',lineHeight:1.6,maxWidth:520,margin:'0 auto 1.25rem'}}>
        Your resume details, skills, and projects have been <strong>automatically compiled into your live Personal Portfolio Website</strong>. Share it directly with recruiters or customize its layout.
      </p>
      <div style={{display:'flex',gap:'0.75rem',justifyContent:'center',flexWrap:'wrap'}}>
        <button id="portfolio-skip-btn" onClick={onSkip} style={{padding:'0.75rem 1.5rem',borderRadius:12,background:C.btnGhost,border:`1px solid ${C.btnGhostBorder}`,color:C.btnGhostText,cursor:'pointer',fontWeight:600,fontSize:'0.9rem'}}>Later</button>
        <button id="portfolio-upgrade-btn" onClick={handleAction} style={{padding:'0.75rem 1.75rem',borderRadius:12,background:'linear-gradient(135deg,#6366f1,#8b5cf6)',border:'none',color:'white',cursor:'pointer',fontWeight:700,fontSize:'0.9rem',boxShadow:'0 4px 20px rgba(139,92,246,0.35)',display:'flex',alignItems:'center',gap:8}}>
          <Globe size={16}/> View My Live Portfolio Website
        </button>
      </div>
      {showPaywall && <PackageModal packageType="portfolio" candidateId={candidateId} onClose={()=>setShowPaywall(false)} onSuccess={onSuccess} />}
    </div>
  );
}
function ResultSection({ title,items,color,C }: { title:string;items:string[];color:string;C:Colors }) {
  const validItems = (items || []).filter(item => item && item.trim().length > 0);
  if (validItems.length === 0) return null;
  return (
    <div style={{background:C.subCard,border:`1px solid ${C.subBorder}`,borderRadius:14,padding:'1.25rem',marginBottom:'0.75rem'}}>
      <p style={{color:C.text,fontWeight:700,marginBottom:'0.75rem'}}>{title}</p>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        {validItems.map((item,i)=>(
          <div key={`${title}-${i}-${item.substring(0,10)}`} style={{display:'flex',alignItems:'flex-start',gap:8}}>
            <div style={{width:6,height:6,borderRadius:'50%',background:color,marginTop:7,flexShrink:0}}/>
            <span style={{color:C.textMuted,fontSize:'0.88rem',lineHeight:1.6}}>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
const MSGS=['Scanning document format...','Checking ATS keyword density...','Analysing section structure...','Calculating impact score...','Preparing your results...'];
function AnimatingStatus({ textColor }: { textColor:string }) {
  const [idx,setIdx]=useState(0);
  useState(()=>{ const id=setInterval(()=>setIdx(i=>(i+1)%MSGS.length),700); return ()=>clearInterval(id); });
  return <p style={{color:textColor,fontSize:'0.9rem',marginTop:4}}>{MSGS[idx]}</p>;
}
