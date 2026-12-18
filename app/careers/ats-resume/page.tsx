'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { usePortalTheme } from '@/context/PortalThemeContext';
import { motion } from 'framer-motion';
import {
  Star, FileText, ArrowRight, CheckCircle, Zap, AlertCircle, Loader2, RefreshCw, Globe
} from 'lucide-react';
import DashboardLayout from '../DashboardLayout';

export default function ATSResumeResultPage() {
  const router = useRouter();
  const { candidate } = useCandidateAuth();
  const { isDark } = usePortalTheme();

  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ strengths: string[]; improvements: string[]; keywords: string[] } | null>(null);

  const C = {
    card:       isDark ? 'rgba(255,255,255,0.04)' : 'white',
    cardBorder: isDark ? 'rgba(255,255,255,0.1)'  : 'rgba(0,0,0,0.08)',
    text:       isDark ? '#f1f5f9'                : '#0f172a',
    textMuted:  isDark ? 'rgba(255,255,255,0.5)'  : '#64748b',
    subCard:    isDark ? 'rgba(255,255,255,0.03)'  : 'rgba(0,0,0,0.02)',
    subBorder:  isDark ? 'rgba(255,255,255,0.07)'  : '#e2e8f0',
    btnGhost:   isDark ? 'rgba(255,255,255,0.07)'  : '#f1f5f9',
    btnGhostBorder: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
    btnGhostText:   isDark ? 'rgba(255,255,255,0.7)'  : '#475569',
  };

  useEffect(() => {
    if (!candidate?.id) return;
    fetch(`/api/candidate/resume/result?candidateId=${candidate.id}`)
      .then(r => r.json())
      .then(data => {
        if (data.atsScore != null) {
          setScore(data.atsScore);
          try { setFeedback(JSON.parse(data.atsFeedback || 'null')); } catch {}
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [candidate?.id]);

  const scoreColor = (s: number) => s >= 85 ? '#10b981' : s >= 70 ? '#f59e0b' : '#ef4444';
  const scoreBadge = (s: number) =>
    s >= 85 ? 'Excellent — Ready to Apply!' : s >= 70 ? 'Good — Minor tweaks recommended' : 'Needs Improvement';

  return (
    <DashboardLayout>
      <div style={{ maxWidth: 700, margin: '2rem auto', padding: '0 1rem' }}>

        {/* Page Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1.5rem' }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#0077B6,#00B4D8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={18} color="white" />
          </div>
          <div>
            <h1 style={{ color: C.text, fontWeight: 800, fontSize: '1.4rem', margin: 0 }}>My ATS Resume</h1>
            <p style={{ color: C.textMuted, fontSize: '0.82rem', margin: 0 }}>Your latest ATS score and resume analysis</p>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <Loader2 size={36} color="#00B4D8" style={{ animation: 'spin 1s linear infinite' }} />
            <p style={{ color: C.textMuted, marginTop: 12 }}>Loading your ATS data...</p>
          </div>

        ) : score == null ? (
          /* ── No resume generated yet ── */
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 20, padding: '3rem 2rem', textAlign: 'center' }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>📄</div>
              <h2 style={{ color: C.text, fontWeight: 800, marginBottom: 8 }}>No ATS Resume Yet</h2>
              <div style={{
                margin: '1rem auto 1.25rem', maxWidth: 460, padding: '0.85rem 1rem', borderRadius: 14,
                background: isDark ? 'rgba(0,180,216,0.1)' : 'rgba(0,119,182,0.06)',
                border: `1px solid ${isDark ? 'rgba(0,180,216,0.25)' : 'rgba(0,119,182,0.18)'}`,
                color: isDark ? '#bae6fd' : '#0369a1', fontSize: '0.82rem', textAlign: 'left',
                display: 'flex', alignItems: 'center', gap: 10
              }}>
                <Zap size={20} className="shrink-0 text-sky-400" />
                <span><strong>2-in-1 Automatic Flow:</strong> Generating this Free AI Resume also <strong>automatically creates your live Personal Portfolio Website</strong> for free!</span>
              </div>
              <p style={{ color: C.textMuted, fontSize: '0.9rem', lineHeight: 1.7, maxWidth: 400, margin: '0 auto 1.5rem' }}>
                You haven{"'"}t generated an ATS-optimised resume yet. Upload your resume, fill in the details, and get a 90+ ATS-compatible PDF instantly.
              </p>
              <button
                id="ats-resume-go-btn"
                onClick={() => router.push('/careers/ats-score')}
                style={{ padding: '0.875rem 2rem', borderRadius: 12, background: 'linear-gradient(135deg,#0077B6,#00B4D8)', border: 'none', color: 'white', fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 20px rgba(0,180,216,0.2)' }}
              >
                <Zap size={16} fill="white" /> Generate My ATS Resume
              </button>
            </div>
          </motion.div>

        ) : (
          /* ── Has results ── */
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* Score Card */}
            <div style={{ background: isDark ? 'linear-gradient(135deg,rgba(0,119,182,0.18),rgba(0,180,216,0.08))' : 'linear-gradient(135deg,rgba(0,119,182,0.06),rgba(0,180,216,0.03))', border: '1px solid rgba(0,180,216,0.3)', borderRadius: 24, padding: '2rem', textAlign: 'center' }}>
              <p style={{ color: C.textMuted, fontSize: '0.82rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 8px' }}>Your ATS Score</p>
              <div style={{ fontSize: '5rem', fontWeight: 900, color: scoreColor(score), lineHeight: 1, marginBottom: 10 }}>
                {score}<span style={{ fontSize: '1.5rem', color: C.textMuted }}>/100</span>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: `${scoreColor(score)}18`, border: `1px solid ${scoreColor(score)}40`, borderRadius: 100, padding: '4px 16px', marginBottom: '1.25rem' }}>
                <Star size={12} fill={scoreColor(score)} color={scoreColor(score)} />
                <span style={{ color: scoreColor(score), fontSize: '0.82rem', fontWeight: 700 }}>{scoreBadge(score)}</span>
              </div>
              {/* Progress bar */}
              <div style={{ background: 'rgba(0,0,0,0.15)', borderRadius: 100, height: 8, maxWidth: 320, margin: '0 auto' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${score}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  style={{ height: '100%', borderRadius: 100, background: `linear-gradient(90deg,${scoreColor(score)},${scoreColor(score)}99)` }}
                />
              </div>
            </div>

            {/* Feedback Sections */}
            {feedback && (
              <>
                <ResultSection title="✅ Strengths"         items={feedback.strengths}    color="#10b981" C={C} />
                <ResultSection title="⚡ Improvements"      items={feedback.improvements} color="#f59e0b" C={C} />
                <ResultSection title="🔑 ATS Keywords Found" items={feedback.keywords}    color="#00B4D8" C={C} />
              </>
            )}

            {/* Improvement hint if below 85 */}
            {score < 85 && (
              <div style={{ background: isDark ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 14, padding: '1rem 1.25rem' }}>
                <p style={{ color: '#10b981', fontWeight: 700, fontSize: '0.85rem', marginBottom: 6 }}>💡 How to reach 90+ ATS Score</p>
                <ul style={{ color: C.textMuted, fontSize: '0.82rem', lineHeight: 1.8, margin: 0, paddingLeft: '1.25rem' }}>
                  <li>Add your <strong style={{ color: C.text }}>LinkedIn URL</strong> and <strong style={{ color: C.text }}>GitHub URL</strong></li>
                  <li>Write a <strong style={{ color: C.text }}>professional summary</strong> with 3–4 sentences</li>
                  <li>Include <strong style={{ color: C.text }}>quantified achievements</strong> (e.g., "Reduced load time by 40%")</li>
                  <li>Add <strong style={{ color: C.text }}>8+ skills</strong> matching your target role</li>
                  <li>Add <strong style={{ color: C.text }}>certifications</strong> (AWS, Google, Coursera, etc.)</li>
                </ul>
              </div>
            )}

            {/* Auto-Generated Live Portfolio Card */}
            <div style={{
              background: isDark ? 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(168,85,247,0.1))' : 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(168,85,247,0.05))',
              border: `1px solid ${isDark ? 'rgba(99,102,241,0.3)' : 'rgba(99,102,241,0.2)'}`,
              borderRadius: 16, padding: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#818CF8', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <Globe size={13} /> Auto-Generated Portfolio
                </div>
                <h4 style={{ color: C.text, fontWeight: 800, fontSize: '0.98rem', margin: '4px 0 2px' }}>
                  Your Personal Portfolio Website is Live!
                </h4>
                <p style={{ color: C.textMuted, fontSize: '0.82rem', margin: 0 }}>
                  Generated automatically from your resume details. Share with recruiters or view live.
                </p>
              </div>
              <button
                onClick={() => router.push('/careers/my-website')}
                style={{
                  padding: '0.65rem 1.25rem', borderRadius: 10,
                  background: 'linear-gradient(135deg, #4F46E5, #6366F1)',
                  color: 'white', border: 'none', fontWeight: 700, fontSize: '0.85rem',
                  cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6,
                  boxShadow: '0 4px 15px rgba(99,102,241,0.25)'
                }}
              >
                <Globe size={14} />
                <span>View Portfolio Website</span>
                <ArrowRight size={14} />
              </button>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                id="ats-resume-regenerate-btn"
                onClick={() => router.push('/careers/ats-score')}
                style={{ flex: 1, minWidth: 200, padding: '0.875rem', borderRadius: 12, background: 'linear-gradient(135deg,#0077B6,#00B4D8)', border: 'none', color: 'white', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 4px 20px rgba(0,180,216,0.18)' }}
              >
                <RefreshCw size={15} /> Re-generate ATS Resume
              </button>
              {score < 90 && (
                <button
                  id="ats-resume-improve-btn"
                  onClick={() => router.push('/careers/ats-score')}
                  style={{ flex: '0 0 auto', padding: '0.875rem 1.25rem', borderRadius: 12, background: C.btnGhost, border: `1px solid ${C.btnGhostBorder}`, color: '#f59e0b', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <AlertCircle size={14} /> Improve Score <ArrowRight size={14} />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </DashboardLayout>
  );
}

function ResultSection({ title, items, color, C }: { title: string; items: string[]; color: string; C: any }) {
  const validItems = (items || []).filter(i => i && i.trim().length > 0);
  if (validItems.length === 0) return null;
  return (
    <div style={{ background: C.subCard, border: `1px solid ${C.subBorder}`, borderRadius: 14, padding: '1.25rem' }}>
      <p style={{ color: C.text, fontWeight: 700, marginBottom: '0.75rem', fontSize: '0.95rem' }}>{title}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {validItems.map((item, i) => (
          <div key={`${title}-${i}`} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <CheckCircle size={14} color={color} style={{ marginTop: 3, flexShrink: 0 }} />
            <span style={{ color: C.textMuted, fontSize: '0.88rem', lineHeight: 1.6 }}>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

