'use client';

import { useState, useEffect } from 'react';
import { X, Briefcase, MapPin, Building2, IndianRupee, Star, CheckCircle, Clock } from 'lucide-react';
import { usePortalTheme } from '@/context/PortalThemeContext';
import { SALARY_RANGES } from '@/lib/constants';

const NOTICE_PERIODS = [
  "Immediate / 0 Days",
  "Less than 15 Days",
  "15 Days",
  "30 Days",
  "45 Days",
  "60 Days",
  "75 Days",
  "90 Days",
  "More than 90 Days",
  "Negotiable"
];

export default function CompleteProfileModal({ 
  isOpen, 
  onClose, 
  onSuccess,
  candidate
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onSuccess: (updatedData: any) => void;
  candidate: any;
}) {
  const { isDark } = usePortalTheme();
  
  const [form, setForm] = useState({
    location: '',
    currentCompany: '',
    currentRole: '',
    expectedSalary: '',
    experience: '',
    skills: '',
    preferredLocations: '',
    currentSalary: '',
    noticePeriod: ''
  });
  
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (candidate) {
      // Parse skills to comma separated string if it's JSON
      let parsedSkills = '';
      try {
        const arr = JSON.parse(candidate.skills || '[]');
        if (Array.isArray(arr)) parsedSkills = arr.join(', ');
      } catch {
        parsedSkills = candidate.skills || '';
      }

      // Parse experience to get years or latest role
      let parsedExp = '';
      try {
        const arr = JSON.parse(candidate.experience || '[]');
        if (Array.isArray(arr) && arr.length > 0 && arr[0].role) {
          parsedExp = arr[0].role;
        }
      } catch {
        parsedExp = candidate.experience || '';
      }

      let parsedLocation = candidate.location || '';
      try {
        if (candidate.location && candidate.location.trim().startsWith('{')) {
          const locObj = JSON.parse(candidate.location);
          parsedLocation = [locObj.city, locObj.district, locObj.state, locObj.country].filter(Boolean).join(', ');
        }
      } catch (e) {
        // Fallback to original string if not valid JSON
      }

      setForm({
        location: parsedLocation,
        currentCompany: candidate.currentCompany || '',
        currentRole: candidate.currentRole || '',
        expectedSalary: candidate.expectedSalary || '',
        experience: parsedExp,
        skills: parsedSkills,
        preferredLocations: candidate.preferredLocations || '',
        currentSalary: candidate.currentSalary || '',
        noticePeriod: candidate.noticePeriod || ''
      });
    }
  }, [candidate]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Convert skills back to JSON array
      const skillsArr = form.skills.split(',').map(s => s.trim()).filter(Boolean);
      
      // Structure experience as a JSON array with one item to match the rest of the app's structure
      const experienceJson = JSON.stringify([{
        company: form.currentCompany,
        role: form.currentRole || form.experience,
        from: '',
        to: 'Present',
        current: true
      }]);

      const payload = {
        id: candidate?.id,
        location: form.location,
        currentCompany: form.currentCompany,
        currentRole: form.currentRole,
        expectedSalary: form.expectedSalary,
        experience: experienceJson,
        skills: JSON.stringify(skillsArr),
        preferredLocations: form.preferredLocations,
        currentSalary: form.currentSalary,
        noticePeriod: form.noticePeriod,
      };

      const res = await fetch('/api/candidate-auth/profile', {
        method: 'PUT', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        const updated = await res.json();
        onSuccess(updated);
      } else {
        alert('Failed to update profile. Please try again.');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving profile');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
    background: isDark ? 'rgba(0,0,0,0.2)' : 'white',
    color: isDark ? 'white' : '#0f172a',
    fontSize: '0.95rem',
    outline: 'none',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: isDark ? '#94a3b8' : '#475569',
    marginBottom: '0.5rem'
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
      padding: '1rem'
    }}>
      <div 
        style={{
          background: isDark ? '#0f172a' : '#ffffff',
          borderRadius: 24, width: '100%', maxWidth: 500,
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
          maxHeight: '90vh'
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ padding: '1.5rem', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', marginBottom: 4 }}>Complete Your Profile</h2>
            <p style={{ fontSize: '0.85rem', color: isDark ? '#94a3b8' : '#64748b' }}>Please provide these details to apply.</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '1.5rem', overflowY: 'auto' }}>
          <form id="complete-profile-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
            <div>
              <label style={labelStyle}>Location *</label>
              <div style={{ position: 'relative' }}>
                <MapPin size={18} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input required style={{ ...inputStyle, paddingLeft: '2.5rem' }} value={form.location} onChange={e => setForm({...form, location: e.target.value})} placeholder="e.g. Chennai, India" />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Current Company</label>
              <div style={{ position: 'relative' }}>
                <Building2 size={18} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input style={{ ...inputStyle, paddingLeft: '2.5rem' }} value={form.currentCompany} onChange={e => setForm({...form, currentCompany: e.target.value})} placeholder="e.g. Startup Inc." />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Current Role / Title *</label>
              <div style={{ position: 'relative' }}>
                <Briefcase size={18} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input required style={{ ...inputStyle, paddingLeft: '2.5rem' }} value={form.currentRole} onChange={e => setForm({...form, currentRole: e.target.value})} placeholder="e.g. Software Developer" />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Expected Salary</label>
              <div style={{ position: 'relative' }}>
                <IndianRupee size={18} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <select style={{ ...inputStyle, paddingLeft: '2.5rem', appearance: 'none' }} value={form.expectedSalary} onChange={e => setForm({...form, expectedSalary: e.target.value})}>
                  <option value="">Select Expected Salary</option>
                  {SALARY_RANGES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Current Salary</label>
              <div style={{ position: 'relative' }}>
                <IndianRupee size={18} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <select style={{ ...inputStyle, paddingLeft: '2.5rem', appearance: 'none' }} value={form.currentSalary} onChange={e => setForm({...form, currentSalary: e.target.value})}>
                  <option value="">Select Current Salary</option>
                  {SALARY_RANGES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Notice Period / Availability *</label>
              <div style={{ position: 'relative' }}>
                <Clock size={18} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <select required style={{ ...inputStyle, paddingLeft: '2.5rem', appearance: 'none' }} value={form.noticePeriod} onChange={e => setForm({...form, noticePeriod: e.target.value})}>
                  <option value="">Select Notice Period</option>
                  {NOTICE_PERIODS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Preferred Locations</label>
              <div style={{ position: 'relative' }}>
                <MapPin size={18} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input style={{ ...inputStyle, paddingLeft: '2.5rem' }} value={form.preferredLocations} onChange={e => setForm({...form, preferredLocations: e.target.value})} placeholder="e.g. Bangalore, Remote" />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Skills (Comma separated) *</label>
              <div style={{ position: 'relative' }}>
                <Star size={18} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '12px' }} />
                <textarea required style={{ ...inputStyle, paddingLeft: '2.5rem', minHeight: 80, resize: 'vertical' }} value={form.skills} onChange={e => setForm({...form, skills: e.target.value})} placeholder="React, Node.js, Typescript..." />
              </div>
            </div>

          </form>
        </div>

        <div style={{ padding: '1.5rem', borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <button type="button" onClick={onClose} style={{ padding: '0.75rem 1.5rem', borderRadius: 12, border: 'none', background: 'transparent', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, cursor: 'pointer' }}>
            Cancel
          </button>
          <button type="submit" form="complete-profile-form" disabled={saving} style={{ padding: '0.75rem 2rem', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #0077B6, #00B4D8)', color: 'white', fontWeight: 700, cursor: saving ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 15px rgba(0,119,182,0.3)' }}>
            {saving ? 'Saving...' : <><CheckCircle size={18} /> Save & Apply</>}
          </button>
        </div>

      </div>
    </div>
  );
}
