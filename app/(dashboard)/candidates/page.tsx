'use client';

import { useState, useMemo, useEffect } from 'react';
import { Users, Plus, Search, MapPin, Briefcase, GraduationCap, Mail, Phone, FileText, MoreVertical, Edit2, Trash2, X, Globe, Code, Terminal, Cpu, Sparkles, Palette, Link as LinkIcon, ExternalLink, Video, Download } from 'lucide-react';
import { useDataStore } from '@/lib/useDataStore';
import { Candidate, JobRequirement } from '@/lib/types';
import { validateForm, validateRequired, validateEmail, validatePhone } from '@/lib/validation';
import { useAuth } from '@/context/AuthContext';
import { canEditModule } from '@/lib/permissions';
import { openResumeSafe } from '@/lib/resume';

const GithubIcon = ({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const LinkedinIcon = ({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const openResume = (url: string | null | undefined, e: React.MouseEvent) => {
  openResumeSafe(url, e);
};

const STATUS_COLORS: Record<string, string> = {
  new: '#0077B6',
  shortlisted: '#00B4D8',
  interview_scheduled: '#f59e0b',
  interviewed: '#00B4D8',
  selected: '#22c55e',
  offered: '#10b981',
  offer_accepted: '#059669',
  joined: '#14b8a6',
  rejected: '#ef4444',
};

function formatExperience(exp: string | null): string {
  if (!exp) return 'No experience';
  try {
    if (exp.startsWith('[')) {
      const parsed = JSON.parse(exp);
      if (parsed.length > 0 && parsed[0].role) {
        const r = `${parsed[0].role} at ${parsed[0].company}`;
        return r.length > 40 ? r.slice(0, 40) + '...' : r;
      }
    }
  } catch {}
  return exp.length > 40 ? exp.slice(0, 40) + '...' : exp;
}

function formatLocation(loc: string | null): string {
  if (!loc) return '-';
  try {
    if (loc.startsWith('{')) {
      const p = JSON.parse(loc);
      return [p.city, p.district, p.state].filter(Boolean).join(', ') || '-';
    }
  } catch {}
  return loc.length > 35 ? loc.slice(0, 35) + '...' : loc;
}

function formatRole(role: string | null, company: string | null): string {
  if (!role) return 'Candidate';
  // If role looks like JSON, extract from it
  try {
    if (role.startsWith('[')) {
      const parsed = JSON.parse(role);
      if (parsed.length > 0 && parsed[0].role) role = parsed[0].role;
    } else if (role.startsWith('{')) {
      const parsed = JSON.parse(role);
      if (parsed.role) role = parsed.role;
    }
  } catch {}
  const full = company ? `${role} at ${company}` : role;
  if (!full) return 'Candidate';
  return full.length > 35 ? full.slice(0, 35) + '...' : full;
}

function getWhatsAppLink(phone: string, name: string, status: string, requirementTitle?: string | null): string {
  let cleanPhone = phone.replace(/[\s\-\(\)\+]/g, '');
  if (!cleanPhone.startsWith('91') && cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
  
  let msg = `Hi ${name},\n\nThis is regarding your job application for "${requirementTitle || 'our open position'}" on The jobsync.\n\n`;
  if (status === 'shortlisted') {
    msg += `We are happy to inform you that your profile has been shortlisted! 🚀 Our team will contact you soon for the interview details.`;
  } else if (status === 'interview_scheduled') {
    msg += `Your interview has been scheduled! 📅 We will share the date and time shortly.`;
  } else if (status === 'selected') {
    msg += `Congratulations! You have been selected! 🎉 Our HR team will connect with you soon regarding the offer letter.`;
  } else {
    msg += `We would like to connect with you regarding your application. Let us know when you are free to discuss.`;
  }
  
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
}

export default function CandidatesPage() {
  const { user } = useAuth();
  const isReadOnly = !canEditModule(user?.role, 'candidates');

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState({ all: 0, applied: 0, registered: 0, excel_upload: 0 });

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/candidates/paginated?page=${currentPage}&limit=${ITEMS_PER_PAGE}&search=${encodeURIComponent(search)}&sourceTab=${sourceFilter}&statusFilter=${statusFilter}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to fetch');
      setCandidates(data.data);
      setTotalPages(data.pagination.totalPages);
      setSummary(data.summary);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createItem = async (submitData: any) => {
    try {
      const res = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData),
      });
      if (res.ok) { fetchItems(); return true; }
      return false;
    } catch { return false; }
  };

  const updateItem = async (id: string, submitData: any) => {
    try {
      const res = await fetch(`/api/candidates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData),
      });
      if (res.ok) { fetchItems(); return true; }
      return false;
    } catch { return false; }
  };

  const deleteItem = async (id: string) => {
    try {
      const res = await fetch(`/api/candidates/${id}`, { method: 'DELETE' });
      if (res.ok) { fetchItems(); return true; }
      return false;
    } catch { return false; }
  };

  const { data: requirements } = useDataStore<JobRequirement>({ endpoint: '/api/requirements' });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('applied');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState<Partial<Candidate & { skillsInput: string }>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Card dropdown state
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  // Detail view modal
  const [viewingCandidate, setViewingCandidate] = useState<Candidate | null>(null);
  const [viewingVideo, setViewingVideo] = useState<any>(null);

  useEffect(() => {
    if (viewingCandidate?.email) {
      fetch(`/api/video-introduction?email=${encodeURIComponent(viewingCandidate.email)}`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.video) {
            setViewingVideo(data.video);
          } else {
            setViewingVideo(null);
          }
        })
        .catch(() => setViewingVideo(null));
    } else {
      setViewingVideo(null);
    }
  }, [viewingCandidate?.email]);

  // Email Modal State
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailCandidate, setEmailCandidate] = useState<Candidate | null>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState(false);
  const [emailError, setEmailError] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const ITEMS_PER_PAGE = 30;
  const [jumpPage, setJumpPage] = useState('');

  const handleJumpPage = (val?: string) => {
    const raw = val !== undefined ? val : jumpPage;
    const pageNum = parseInt(raw, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      setCurrentPage(pageNum);
      setJumpPage('');
    }
  };

  const renderPagination = (position: 'top' | 'bottom') => {
    if (totalPages <= 1) return null;
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', ...(position === 'top' ? { marginBottom: '1.25rem' } : { marginTop: '2rem' }) }}>
        <button
          className="btn btn-secondary"
          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          disabled={currentPage === 1}
        >
          Previous
        </button>
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let pageNum = i + 1;
            if (totalPages > 5 && currentPage > 3) {
              pageNum = currentPage - 3 + i;
            }
            if (pageNum > totalPages) return null;
            return (
              <button
                key={pageNum}
                className={currentPage === pageNum ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{ padding: '0.5rem 0.75rem', minWidth: '36px' }}
                onClick={() => setCurrentPage(pageNum)}
              >
                {pageNum}
              </button>
            );
          })}
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
        >
          Next
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginLeft: '0.5rem', borderLeft: '1px solid var(--border)', paddingLeft: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>Go to:</span>
          <input
            type="number"
            min={1}
            max={totalPages}
            value={jumpPage}
            onChange={(e) => setJumpPage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleJumpPage();
              }
            }}
            placeholder={`1-${totalPages}`}
            className="input"
            style={{ width: '60px', height: '34px', textAlign: 'center', fontSize: '0.75rem', padding: '0 4px' }}
          />
          <button
            type="button"
            onClick={() => handleJumpPage()}
            disabled={!jumpPage || parseInt(jumpPage, 10) < 1 || parseInt(jumpPage, 10) > totalPages}
            className="btn btn-primary btn-sm"
          >
            Go
          </button>
        </div>
      </div>
    );
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, sourceFilter]);

  useEffect(() => {
    fetchItems();
  }, [currentPage, search, sourceFilter, statusFilter]);

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailCandidate) return;
    setSendingEmail(true);
    setEmailError('');
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: emailCandidate.email,
          subject: emailSubject,
          message: emailBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEmailError(data.error || 'Failed to send email');
      } else {
        setEmailSuccess(true);
        setTimeout(() => {
          setShowEmailModal(false);
          setEmailSuccess(false);
        }, 2000);
      }
    } catch (err) {
      setEmailError('Something went wrong. Please try again.');
    }
    setSendingEmail(false);
  };

  const paginatedCandidates = candidates;

  // Helper: flatten a JSON-stringified experience/education field into plain text
  const flattenJsonField = (raw: string | null | undefined): string => {
    if (!raw) return '';
    try {
      if (raw.startsWith('[')) {
        const arr = JSON.parse(raw);
        if (arr.length > 0) {
          // experience: [{role, company}] → "role at company"
          if (arr[0].role) return arr.map((e: any) => `${e.role}${e.company ? ' at ' + e.company : ''}`).join(', ');
          // education: [{degree, college, year}] → "degree, college (year)"
          if (arr[0].degree) return arr.map((e: any) => [e.degree, e.college, e.year].filter(Boolean).join(', ')).join(' | ');
        }
        return raw; // fallback
      }
      if (raw.startsWith('{')) {
        const obj = JSON.parse(raw);
        if (obj.role) return `${obj.role}${obj.company ? ' at ' + obj.company : ''}`;
        if (obj.degree) return [obj.degree, obj.college, obj.year].filter(Boolean).join(', ');
        // location object
        if (obj.city || obj.state) return [obj.city, obj.district, obj.state].filter(Boolean).join(', ');
      }
    } catch {}
    return raw;
  };

  const handleOpenModal = (cand?: Candidate) => {
    if (cand) {
      setEditingId(cand.id);
      setFormData({
        ...cand,
        experience: flattenJsonField(cand.experience),
        education: flattenJsonField(cand.education),
        location: flattenJsonField(cand.location),
        skillsInput: cand.skills?.join(', ') || '',
      });
    } else {
      setEditingId(null);
      setFormData({
        status: 'new',
        skillsInput: '',
      });
    }
    setFormErrors({});
    setIsModalOpen(true);
    setOpenDropdownId(null);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setFormData({});
    setFormErrors({});
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const errors = validateForm(formData, {
      name: (v) => validateRequired(v, 'Name'),
      email: (v) => validateEmail(v, 'Email'),
      phone: (v) => validatePhone(v, 'Phone'),
      experience: (v) => validateRequired(v, 'Experience'),
      education: (v) => validateRequired(v, 'Education'),
      location: (v) => validateRequired(v, 'Location'),
    });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSubmitting(true);
    let success = false;

    // Process skills
    const skills = formData.skillsInput
      ? formData.skillsInput.split(',').map(s => s.trim()).filter(s => s.length > 0)
      : [];

    const submitData = { ...formData, skills };
    delete submitData.skillsInput;
    if (!submitData.appliedFor) submitData.appliedFor = undefined; // Fix empty string to undefined

    if (editingId) {
      const updated = await updateItem(editingId, submitData);
      if (updated) success = true;
    } else {
      const created = await createItem(submitData);
      if (created) success = true;
    }

    setIsSubmitting(false);
    if (success) handleCloseModal();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this candidate?')) {
      await deleteItem(id);
      setOpenDropdownId(null);
    }
  };

  return (
    <div onClick={() => setOpenDropdownId(null)}>
      <div className="crm-page-header animate-fade-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Candidate Management</h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: '0.875rem' }}>Browse and manage candidate profiles</p>
        </div>
        {!isReadOnly && (
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={16} /> Add Candidate
          </button>
        )}
      </div>

      <div className="crm-filter-bar animate-fade-in delay-1" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '400px' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input className="input" style={{ paddingLeft: '2.5rem', width: '100%' }} placeholder="Search by name, skill, or email..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="tab-list" style={{ flexShrink: 0, gap: '0.5rem', display: 'flex', flexWrap: 'wrap' }}>
            <button className={`tab-item ${sourceFilter === 'applied' ? 'active' : ''}`} onClick={() => setSourceFilter('applied')}>
              Applied Profiles ({summary.applied})
            </button>
            <button className={`tab-item ${sourceFilter === 'registered' ? 'active' : ''}`} onClick={() => setSourceFilter('registered')}>
              Registered ({summary.registered})
            </button>
            <button className={`tab-item ${sourceFilter === 'excel_upload' ? 'active' : ''}`} onClick={() => setSourceFilter('excel_upload')}>
              Excel Dumps ({summary.excel_upload})
            </button>
            <button className={`tab-item ${sourceFilter === 'all' ? 'active' : ''}`} onClick={() => setSourceFilter('all')}>
              All ({summary.all})
            </button>
          </div>
        </div>
        <div className="tab-list" style={{ flexWrap: 'wrap' }}>
          {['all', 'new', 'shortlisted', 'interview_scheduled', 'selected', 'offered', 'joined'].map(s => (
            <button key={s} className={`tab-item ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
              {s === 'all' ? 'All' : s.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}><div className="spinner"></div></div>
      ) : error ? (
        <div className="empty-state" style={{ minHeight: 200 }}>
          <p style={{ color: 'var(--destructive)', marginBottom: '1rem' }}>{error}</p>
          <button className="btn btn-secondary" onClick={() => fetchItems()}>Try Again</button>
        </div>
      ) : (
        <>
          {renderPagination('top')}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
            {paginatedCandidates.map((candidate, i) => (
              <div
                key={candidate.id}
                className={`card animate-fade-in-up delay-${Math.min(i + 1, 8)}`}
                style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', cursor: 'pointer' }}
                onClick={() => setViewingCandidate(candidate)}
              >
                <div style={{ display: 'flex', gap: '0.875rem', marginBottom: '0.875rem', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '0.875rem', flex: 1 }}>
                    <div className="avatar avatar-xl" style={{
                      background: `hsl(${candidate.name.charCodeAt(0) * 15}, 55%, 45%)`,
                      borderRadius: 14,
                    }}>
                      {candidate.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.25rem' }}>{candidate.name}</h3>
                      <p style={{ fontSize: '0.8125rem', color: 'var(--muted-foreground)', marginBottom: '0.375rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                        {formatRole(candidate.currentRole ?? null, candidate.currentCompany ?? null)}
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: '0.5rem', fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
                          <Phone size={12} style={{ flexShrink: 0 }} /> 
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{candidate.phone}</span>
                          <a 
                            href={getWhatsAppLink(candidate.phone, candidate.name, candidate.status, candidate.requirementTitle)} 
                            target="_blank" 
                            rel="noreferrer" 
                            style={{ display: 'inline-flex', alignItems: 'center', color: '#25D366', marginLeft: 'auto', padding: '2px', borderRadius: '4px' }}
                            title="Send WhatsApp Message"
                            onClick={e => e.stopPropagation()}
                          >
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                              <path d="M12.012 2c-5.506 0-9.988 4.482-9.988 9.988 0 1.76.457 3.48 1.328 5L2 22l5.176-1.356c1.47.8 3.11 1.22 4.828 1.22 5.506 0 9.988-4.482 9.988-9.988C22 6.482 17.518 2 12.012 2zm6.27 13.916c-.258.73-1.49 1.418-2.072 1.488-.58.07-1.162.274-3.708-.772-3.252-1.334-5.328-4.63-5.49-4.846-.16-.216-1.306-1.736-1.306-3.31 0-1.574.82-2.35 1.112-2.66.29-.31.638-.388.852-.388.214 0 .428.002.614.01.2.01.468-.076.732.56.264.638.904 2.2.982 2.356.078.156.13.336.026.544-.104.208-.156.336-.31.518-.156.182-.328.406-.468.544-.156.156-.32.326-.138.638.182.312.808 1.332 1.732 2.156.924.824 1.704 1.078 2.022 1.21.318.13.506.104.692-.104.186-.208.808-.938 1.026-1.26.216-.32.434-.268.732-.156.298.112 1.892.894 2.216 1.056.324.162.54.242.618.374.078.13.078.756-.18 1.486z"/>
                            </svg>
                          </a>
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Mail size={12} style={{ flexShrink: 0 }} /> <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{candidate.email}</span></span>
                      </div>
                      <span className="badge" style={{
                        background: `${STATUS_COLORS[candidate.status] || '#6b7280'}15`,
                        color: STATUS_COLORS[candidate.status] || '#94a3b8',
                      }}>
                        {candidate.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>

                  {!isReadOnly && (
                    <div style={{ position: 'relative' }}>
                      <button
                        className="btn-ghost btn-icon"
                        onClick={(e) => { e.stopPropagation(); setOpenDropdownId(openDropdownId === candidate.id ? null : candidate.id); }}
                      >
                        <MoreVertical size={16} />
                      </button>
                      {openDropdownId === candidate.id && (
                        <div className="dropdown-menu" style={{ position: 'absolute', right: 0, top: '100%', zIndex: 10, minWidth: '150px' }}>
                          <button className="dropdown-item" onClick={(e) => { e.stopPropagation(); handleOpenModal(candidate); }}>
                            <Edit2 size={14} /> Edit
                          </button>
                          <button className="dropdown-item text-destructive" onClick={(e) => { e.stopPropagation(); handleDelete(candidate.id); }}>
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', fontSize: '0.8125rem', color: 'var(--muted-foreground)', marginBottom: '0.875rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Briefcase size={13} /> {formatExperience(candidate.experience)}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <GraduationCap size={13} /> 
                    {(() => {
                      let ed = candidate.education;
                      try {
                        if (ed && ed.startsWith('[')) ed = JSON.parse(ed)[0]?.degree || ed;
                        else if (ed && ed.startsWith('{')) ed = JSON.parse(ed).degree || ed;
                      } catch {}
                      return ed && ed.length > 40 ? ed.slice(0, 40) + '...' : (ed || '-');
                    })()}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><MapPin size={13} /> {formatLocation(candidate.location)}</div>
                  {candidate.expectedSalary && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-hover)', fontWeight: 500 }}>
                      💰 {candidate.expectedSalary}
                    </div>
                  )}
                  {candidate.requirementTitle && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--foreground)' }}>
                      Applied for: <strong style={{ textTransform: 'capitalize' }}>{candidate.requirementTitle}</strong>
                    </div>
                  )}
                  {candidate.currentCompany && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--foreground)' }}>
                      🏢 {candidate.currentRole ? `${candidate.currentRole} at ` : ''}{candidate.currentCompany}
                    </div>
                  )}
                  {candidate.noticePeriod && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--foreground)' }}>
                      ⏱ Notice: {candidate.noticePeriod}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginBottom: '0.875rem', overflow: 'hidden', maxHeight: '2.5rem' }}>
                  {candidate.skills?.slice(0, 3).map(skill => (
                    <span key={skill} style={{
                      padding: '0.15rem 0.5rem', background: 'var(--surface-hover)',
                      borderRadius: 'var(--radius-full)', fontSize: '0.6875rem',
                      color: 'var(--muted-foreground)', border: '1px solid var(--border)',
                      whiteSpace: 'nowrap', maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>{skill}</span>
                  ))}
                  {candidate.skills && candidate.skills.length > 3 && (
                    <span style={{
                      padding: '0.15rem 0.5rem', background: 'var(--primary-glow)',
                      borderRadius: 'var(--radius-full)', fontSize: '0.6875rem',
                      color: 'var(--primary-hover)', whiteSpace: 'nowrap',
                    }}>+{candidate.skills.length - 3}</span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem', marginTop: 'auto' }}>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setEmailCandidate(candidate);
                      setEmailSubject(`Update regarding your application at The jobsync`);
                      setEmailBody('');
                      setEmailSuccess(false);
                      setEmailError('');
                      setShowEmailModal(true);
                    }}
                    className="btn btn-secondary btn-sm" 
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', cursor: 'pointer' }}
                  >
                    <Mail size={13} /> Email
                  </button>
                  <a href={`tel:${candidate.phone}`} className="btn btn-secondary btn-sm" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none' }}><Phone size={13} /> Call</a>
                  {candidate.resumeUrl ? (
                    <button onClick={(e) => openResume(candidate.resumeUrl, e)} className="btn btn-primary btn-sm" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', border: 'none' }}><FileText size={13} /> Resume</button>
                  ) : (
                    <button className="btn btn-secondary btn-sm" disabled style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: 0.5, cursor: 'not-allowed' }}><FileText size={13} /> No Resume</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {renderPagination('bottom')}

          {paginatedCandidates.length === 0 && (
            <div className="empty-state" style={{ minHeight: 300 }}>
              <Users size={48} style={{ marginBottom: '1rem', opacity: 0.3 }} />
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>No candidates found</p>
              <p style={{ fontSize: '0.8125rem' }}>Try adjusting your search or filters</p>
            </div>
          )}
        </>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '650px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>{editingId ? 'Edit Candidate' : 'Add New Candidate'}</h2>
              <button className="btn-ghost btn-icon" onClick={handleCloseModal}><X size={20} /></button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Full Name *</label>
                <input className={`input ${formErrors.name ? 'error' : ''}`} value={formData.name || ''} onChange={e => handleChange('name', e.target.value)} placeholder="Enter full name" />
                {formErrors.name && <span style={{ color: 'var(--destructive)', fontSize: '0.75rem' }}>{formErrors.name}</span>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Email *</label>
                  <input type="email" className={`input ${formErrors.email ? 'error' : ''}`} value={formData.email || ''} onChange={e => handleChange('email', e.target.value)} placeholder="email@example.com" />
                  {formErrors.email && <span style={{ color: 'var(--destructive)', fontSize: '0.75rem' }}>{formErrors.email}</span>}
                </div>
                <div>
                  <label className="label">Phone *</label>
                  <input className={`input ${formErrors.phone ? 'error' : ''}`} value={formData.phone || ''} onChange={e => handleChange('phone', e.target.value)} placeholder="+91 XXXXXXXXXX" />
                  {formErrors.phone && <span style={{ color: 'var(--destructive)', fontSize: '0.75rem' }}>{formErrors.phone}</span>}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Experience *</label>
                  <input className={`input ${formErrors.experience ? 'error' : ''}`} value={formData.experience || ''} onChange={e => handleChange('experience', e.target.value)} placeholder="e.g., 5 years" />
                  {formErrors.experience && <span style={{ color: 'var(--destructive)', fontSize: '0.75rem' }}>{formErrors.experience}</span>}
                </div>
                <div>
                  <label className="label">Location *</label>
                  <input className={`input ${formErrors.location ? 'error' : ''}`} value={formData.location || ''} onChange={e => handleChange('location', e.target.value)} placeholder="Bangalore" />
                  {formErrors.location && <span style={{ color: 'var(--destructive)', fontSize: '0.75rem' }}>{formErrors.location}</span>}
                </div>
              </div>

              <div>
                <label className="label">Education *</label>
                <input className={`input ${formErrors.education ? 'error' : ''}`} value={formData.education || ''} onChange={e => handleChange('education', e.target.value)} placeholder="B.Tech CS, IIT Madras" />
                {formErrors.education && <span style={{ color: 'var(--destructive)', fontSize: '0.75rem' }}>{formErrors.education}</span>}
              </div>

              <div>
                <label className="label">Skills (comma separated)</label>
                <input className="input" value={formData.skillsInput || ''} onChange={e => handleChange('skillsInput', e.target.value)} placeholder="React, TypeScript, Node.js" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Current Company</label>
                  <input className="input" value={formData.currentCompany || ''} onChange={e => handleChange('currentCompany', e.target.value)} placeholder="Company name" />
                </div>
                <div>
                  <label className="label">Current Role</label>
                  <input className="input" value={formData.currentRole || ''} onChange={e => handleChange('currentRole', e.target.value)} placeholder="e.g., Frontend Developer" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Expected Salary</label>
                  <input className="input" value={formData.expectedSalary || ''} onChange={e => handleChange('expectedSalary', e.target.value)} placeholder="₹20 LPA" />
                </div>
                <div>
                  <label className="label">Applied For</label>
                  <select className="input select" value={formData.appliedFor || ''} onChange={e => handleChange('appliedFor', e.target.value)}>
                    <option value="">-- None --</option>
                    {requirements.map(req => (
                      <option key={req.id} value={req.id}>{req.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              {editingId && (
                <div>
                  <label className="label">Status</label>
                  <select className="input select" value={formData.status || 'new'} onChange={e => handleChange('status', e.target.value)}>
                    <option value="new">New</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interview_scheduled">Interview Scheduled</option>
                    <option value="interviewed">Interviewed</option>
                    <option value="selected">Selected</option>
                    <option value="offered">Offered</option>
                    <option value="joined">Joined</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : editingId ? 'Update Candidate' : 'Add Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Email Compose Modal */}
      {showEmailModal && emailCandidate && (
        <div className="modal-overlay" onClick={() => setShowEmailModal(false)} style={{ zIndex: 100 }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px', width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Message to {emailCandidate.name}</h2>
              <button className="btn-ghost btn-icon" onClick={() => setShowEmailModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSendEmail} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {emailError && <div style={{ padding: '0.75rem', background: 'var(--destructive-light)', color: 'var(--destructive)', borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>{emailError}</div>}
              {emailSuccess && <div style={{ padding: '0.75rem', background: '#dcfce7', color: '#166534', borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Message sent successfully!</div>}
              
              <div className="form-group">
                <label className="form-label">To</label>
                <input type="text" readOnly value={emailCandidate.email} className="input" style={{ background: 'var(--surface-hover)', color: 'var(--muted-foreground)' }} />
              </div>
              
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input 
                  type="text" 
                  required 
                  value={emailSubject} 
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="input" 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Message</label>
                <textarea 
                  required
                  rows={6}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  placeholder="Type your message here..."
                  className="input"
                  style={{ resize: 'none' }}
                ></textarea>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowEmailModal(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={sendingEmail} className="btn btn-primary" style={{ minWidth: '120px' }}>
                  {sendingEmail ? <div className="spinner" style={{ width: 16, height: 16 }}></div> : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Candidate Detail View Modal */}
      {viewingCandidate && (
        <div className="modal-overlay" onClick={() => setViewingCandidate(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <div className="avatar avatar-xl" style={{ background: `hsl(${viewingCandidate.name.charCodeAt(0) * 15}, 55%, 45%)`, borderRadius: 14, flexShrink: 0 }}>
                  {viewingCandidate.name.split(' ').map((n: string) => n[0]).join('')}
                </div>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.25rem' }}>{viewingCandidate.name}</h2>
                  <p style={{ fontSize: '0.875rem', color: 'var(--muted-foreground)', marginBottom: '0.375rem' }}>
                    {viewingCandidate.currentRole || 'Candidate'}{viewingCandidate.currentCompany ? ` at ${viewingCandidate.currentCompany}` : ''}
                  </p>
                  <span className="badge" style={{ background: `${STATUS_COLORS[viewingCandidate.status] || '#6b7280'}15`, color: STATUS_COLORS[viewingCandidate.status] || '#94a3b8' }}>
                    {viewingCandidate.status.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                {!isReadOnly && (
                  <button className="btn btn-secondary btn-sm" onClick={() => { setViewingCandidate(null); handleOpenModal(viewingCandidate); }}>
                    <Edit2 size={14} /> Edit
                  </button>
                )}
                <button className="btn-ghost btn-icon" onClick={() => setViewingCandidate(null)}><X size={20} /></button>
              </div>
            </div>

            {/* Contact & Info Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', marginBottom: '1.5rem', padding: '1rem', background: 'var(--surface-hover)', borderRadius: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Phone</div>
                <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{viewingCandidate.phone}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Email</div>
                <div style={{ fontWeight: 600, fontSize: '0.875rem', wordBreak: 'break-all' }}>{viewingCandidate.email}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Experience</div>
                <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{formatExperience(viewingCandidate.experience)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Education</div>
                <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                  {(() => { let ed = viewingCandidate.education; try { if (ed?.startsWith('[')) ed = JSON.parse(ed)[0]?.degree || ed; else if (ed?.startsWith('{')) ed = JSON.parse(ed).degree || ed; } catch {} return ed || '-'; })()}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Location</div>
                <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{formatLocation(viewingCandidate.location)}</div>
              </div>
              {viewingCandidate.expectedSalary && (
                <div>
                  <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Expected Salary</div>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--primary-hover)' }}>{viewingCandidate.expectedSalary}</div>
                </div>
              )}
            </div>

            {/* Applied for */}
            {viewingCandidate.requirementTitle && (
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Applied For</div>
                <div style={{ fontSize: '0.9375rem', fontWeight: 600, textTransform: 'capitalize' }}>{viewingCandidate.requirementTitle}</div>
              </div>
            )}

            {/* Skills */}
            {viewingCandidate.skills && viewingCandidate.skills.length > 0 && (
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.625rem' }}>Skills</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                  {viewingCandidate.skills.map((skill: string) => (
                    <span key={skill} style={{ padding: '0.25rem 0.75rem', background: 'var(--primary-glow)', color: 'var(--primary-hover)', borderRadius: 'var(--radius-full)', fontSize: '0.8125rem', fontWeight: 500 }}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Recruiter View: Verified Candidate Portfolio Links */}
            <div style={{ marginBottom: '1.25rem', padding: '1rem', background: 'var(--surface-hover)', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--primary-hover)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Globe size={14} /> Portfolio & Online Profiles
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {(viewingCandidate as any).portfolioUrl && (
                  <a href={(viewingCandidate as any).portfolioUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', background: 'rgba(0, 180, 216, 0.1)', color: '#00B4D8', borderColor: 'rgba(0, 180, 216, 0.3)', fontWeight: 700 }}>
                    <Globe size={14} /> Portfolio Website <ExternalLink size={12} />
                  </a>
                )}
                {(viewingCandidate as any).githubUrl && (
                  <a href={(viewingCandidate as any).githubUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', borderColor: 'rgba(168, 85, 247, 0.3)', fontWeight: 700 }}>
                    <GithubIcon size={14} /> GitHub <ExternalLink size={12} />
                  </a>
                )}
                {(viewingCandidate as any).linkedinUrl && (
                  <a href={(viewingCandidate as any).linkedinUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', background: 'rgba(2, 132, 199, 0.1)', color: '#0284c7', borderColor: 'rgba(2, 132, 199, 0.3)', fontWeight: 700 }}>
                    <LinkedinIcon size={14} /> LinkedIn <ExternalLink size={12} />
                  </a>
                )}
                {(viewingCandidate as any).leetcodeUrl && (
                  <a href={(viewingCandidate as any).leetcodeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.3)', fontWeight: 700 }}>
                    <Code size={14} /> LeetCode <ExternalLink size={12} />
                  </a>
                )}
                {(viewingCandidate as any).hackerrankUrl && (
                  <a href={(viewingCandidate as any).hackerrankUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.3)', fontWeight: 700 }}>
                    <Terminal size={14} /> HackerRank <ExternalLink size={12} />
                  </a>
                )}
                {!(viewingCandidate as any).portfolioUrl && !(viewingCandidate as any).githubUrl && !(viewingCandidate as any).linkedinUrl && !(viewingCandidate as any).leetcodeUrl && !(viewingCandidate as any).hackerrankUrl && (
                  <span style={{ fontSize: '0.8125rem', color: 'var(--muted-foreground)' }}>No online portfolio links provided yet.</span>
                )}
              </div>
            </div>

            {/* Recruiter View: Submitted Video Introduction */}
            <div style={{ marginBottom: '1.25rem', padding: '1rem', background: 'var(--surface-hover)', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--primary-hover)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Video size={14} /> Candidate Video Introduction
                </span>
                {viewingVideo && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', fontWeight: 600 }}>
                    Submitted: {new Date(viewingVideo.createdAt).toLocaleDateString()} &bull; Duration: {viewingVideo.duration} mins
                  </span>
                )}
              </div>

              {viewingVideo?.videoUrl ? (
                <div>
                  <div style={{ borderRadius: '0.5rem', overflow: 'hidden', background: '#000000', marginBottom: '0.75rem', aspectRatio: '16/9' }}>
                    <video src={viewingVideo.videoUrl} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <a
                      href={viewingVideo.videoUrl}
                      download={`Video_Introduction_${viewingCandidate.name.replace(/\s+/g, '_')}.webm`}
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      <Download size={13} /> Download Video File
                    </a>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '0.8125rem', color: 'var(--muted-foreground)' }}>
                  No video introduction submitted yet.
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary"
                style={{ flex: '1 1 120px' }}
                onClick={() => {
                  setViewingCandidate(null);
                  setEmailCandidate(viewingCandidate);
                  setEmailSubject(`Update regarding your application at The jobsync`);
                  setEmailBody('');
                  setEmailSuccess(false);
                  setEmailError('');
                  setShowEmailModal(true);
                }}
              >
                <Mail size={15} /> Send Message
              </button>
              <a 
                href={getWhatsAppLink(viewingCandidate.phone, viewingCandidate.name, viewingCandidate.status, viewingCandidate.requirementTitle)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
                style={{ flex: '1 1 120px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', background: '#25D366', color: 'white', borderColor: '#25D366' }}
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
                  <path d="M12.012 2c-5.506 0-9.988 4.482-9.988 9.988 0 1.76.457 3.48 1.328 5L2 22l5.176-1.356c1.47.8 3.11 1.22 4.828 1.22 5.506 0 9.988-4.482 9.988-9.988C22 6.482 17.518 2 12.012 2zm6.27 13.916c-.258.73-1.49 1.418-2.072 1.488-.58.07-1.162.274-3.708-.772-3.252-1.334-5.328-4.63-5.49-4.846-.16-.216-1.306-1.736-1.306-3.31 0-1.574.82-2.35 1.112-2.66.29-.31.638-.388.852-.388.214 0 .428.002.614.01.2.01.468-.076.732.56.264.638.904 2.2.982 2.356.078.156.13.336.026.544-.104.208-.156.336-.31.518-.156.182-.328.406-.468.544-.156.156-.32.326-.138.638.182.312.808 1.332 1.732 2.156.924.824 1.704 1.078 2.022 1.21.318.13.506.104.692-.104.186-.208.808-.938 1.026-1.26.216-.32.434-.268.732-.156.298.112 1.892.894 2.216 1.056.324.162.54.242.618.374.078.13.078.756-.18 1.486z"/>
                </svg>
                WhatsApp
              </a>
              <a href={`tel:${viewingCandidate.phone}`} className="btn btn-secondary" style={{ flex: '1 1 100px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none' }}>
                <Phone size={15} /> Call
              </a>
              {viewingCandidate.resumeUrl ? (
                <button onClick={(e) => openResume(viewingCandidate.resumeUrl, e)} className="btn btn-secondary" style={{ flex: '1 1 100px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', border: '1px solid var(--border)' }}>
                  <FileText size={15} /> Resume
                </button>
              ) : (
                <button className="btn btn-secondary" disabled style={{ flex: '1 1 100px', opacity: 0.5 }}>
                  <FileText size={15} /> No Resume
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
