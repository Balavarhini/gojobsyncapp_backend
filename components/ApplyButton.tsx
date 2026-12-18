'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { CheckCircle, Zap, ExternalLink } from 'lucide-react';
import { parseJobApplyInfo } from '@/lib/jobApplyUtils';

interface ApplyButtonProps {
  jobId: string;
  isExternal?: boolean;
  externalUrl?: string | null;
  companyName?: string;
  jobDescription?: string;
}

export default function ApplyButton({
  jobId,
  isExternal,
  externalUrl,
  companyName,
  jobDescription
}: ApplyButtonProps) {
  const router = useRouter();
  const { candidate, appliedJobs, applyToJob, requireCompleteProfile } = useCandidateAuth();
  const [applying, setApplying] = useState(false);
  const applied = appliedJobs?.has(jobId) || false;

  // Detect external application config if not passed directly
  const detected = parseJobApplyInfo(jobDescription);
  const targetIsExternal = isExternal !== undefined ? isExternal : detected.isExternal;
  const targetExternalUrl = externalUrl !== undefined ? externalUrl : detected.applyUrl;

  const handleApply = async () => {
    if (!candidate) { router.push('/careers/login'); return; }
    
    requireCompleteProfile(async () => {
      setApplying(true);
      await applyToJob(jobId);
      setApplying(false);
    });
  };

  const handleExternalApply = () => {
    if (!targetExternalUrl) return;

    // Record application in candidate account if logged in so it tracks under My Applications
    if (candidate) {
      applyToJob(jobId).catch(() => {});
    }

    // Safely redirect to official company careers portal
    window.open(targetExternalUrl, '_blank', 'noopener,noreferrer');
  };

  if (applied) {
    return (
      <div style={{ background: 'rgba(52,211,153,0.1)', color: '#34d399', border: '1px solid rgba(52,211,153,0.3)', borderRadius: 12, padding: '1rem 2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem' }}>
        <CheckCircle size={20} /> {targetIsExternal ? 'Applied via Company Site' : 'Applied Successfully'}
      </div>
    );
  }

  // Option B: Apply on Company Website (Indeed style)
  if (targetIsExternal && targetExternalUrl) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'flex-start' }}>
        <button
          onClick={handleExternalApply}
          style={{
            background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
            color: 'white',
            border: 'none',
            borderRadius: 12,
            padding: '1rem 2.2rem',
            fontWeight: 800,
            fontSize: '1.05rem',
            cursor: 'pointer',
            transition: 'all 0.2s',
            boxShadow: '0 10px 20px rgba(37,99,235,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}
          className="hover:scale-105 hover:shadow-[0_15px_30px_rgba(37,99,235,0.4)]"
          title={`Apply on ${companyName || 'company'} official website`}
        >
          <ExternalLink size={20} /> Apply on Company Site ↗
        </button>
        <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 500 }}>
          You will be redirected to the employer's official website to apply
        </span>
      </div>
    );
  }

  // Option A: Apply on GoJobSync (1-Click Apply)
  return (
    <button
      onClick={handleApply}
      disabled={applying}
      style={{
        background: applying ? 'rgba(255,255,255,0.1)' : 'linear-gradient(135deg, #0077B6, #00B4D8)',
        color: applying ? '#94a3b8' : 'white',
        border: 'none', borderRadius: 12, padding: '1rem 2.5rem',
        fontWeight: 800, fontSize: '1.05rem', cursor: applying ? 'wait' : 'pointer',
        transition: 'all 0.2s', boxShadow: applying ? 'none' : '0 10px 20px rgba(14,165,233,0.3)',
        display: 'flex', alignItems: 'center', gap: 10
      }}
      className={!applying ? "hover:scale-105 hover:shadow-[0_15px_30px_rgba(14,165,233,0.4)]" : ""}
    >
      <Zap size={20} /> {applying ? 'Sending...' : 'Apply Now'}
    </button>
  );
}
