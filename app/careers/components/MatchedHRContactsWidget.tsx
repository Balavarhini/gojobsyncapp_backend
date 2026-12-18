import { useState, useEffect } from 'react';
import { User, Lock, Mail, Phone, Briefcase, Building2, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function MatchedHRContactsWidget({ candidate, isDark, onUpgrade }: { candidate: any, isDark: boolean, onUpgrade: () => void }) {
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!candidate) return;

    if (candidate.hasHrContactPackage) {
      fetch(`/api/candidate/matched-hr-contacts?id=${candidate.id}&t=${Date.now()}`, { cache: 'no-store' })
        .then(r => r.json())
        .then(data => {
          if (data.contacts) {
            setContacts(data.contacts);
          } else if (data.error) {
            setErrorMsg(data.error + (data.details ? `: ${data.details}` : ''));
          }
        })
        .catch(err => setErrorMsg(err.message))
        .finally(() => setLoading(false));
    } else {
      // Show mock locked contacts
      setContacts([
        { id: 1, company: 'Top Tech Corp', jobTitle: 'Senior Developer' },
        { id: 2, company: 'Global Innovations', jobTitle: 'Product Manager' },
        { id: 3, company: 'NextGen Solutions', jobTitle: 'Software Engineer' },
        { id: 4, company: 'FinTech Enterprises', jobTitle: 'Backend Developer' },
        { id: 5, company: 'HealthIT Systems', jobTitle: 'Full Stack Developer' },
      ]);
      setLoading(false);
    }
  }, [candidate]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem', background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', borderRadius: 24, border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
        <div style={{ width: 30, height: 30, borderWidth: '2px', borderStyle: 'solid', borderBottomColor: 'transparent', borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#f59e0b', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }} />
        <p style={{ color: isDark ? '#94a3b8' : '#64748b' }}>Finding best HR matches...</p>
      </div>
    );
  }

  const isLocked = !candidate?.hasHrContactPackage;

  return (
    <section style={{ maxWidth: 1280, margin: '0 auto', padding: '2rem 1.5rem 2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '2rem' }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--color-accent-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Briefcase size={20} color="var(--color-primary)" />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: isDark ? 'white' : 'var(--color-heading)', letterSpacing: '-0.5px', margin: 0 }}>Exclusive HR Contacts</h2>
            <span style={{ background: 'var(--color-primary)', color: 'white', padding: '2px 8px', borderRadius: '99px', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase' }}>Premium</span>
          </div>
          <p style={{ color: isDark ? '#94a3b8' : 'var(--color-text-body)', fontSize: '0.95rem', margin: '4px 0 0' }}>Top 5 Recruiters looking for your profile</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '1.25rem' }}>
        {contacts.map((contact, idx) => (
          <motion.div 
            key={contact.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            style={{ 
              background: isDark ? 'var(--color-navy-inner)' : 'var(--color-navy-900)', 
              border: '1px solid var(--color-navy-inner-border)', 
              borderRadius: 20, 
              padding: '1.5rem',
              position: 'relative',
              overflow: 'hidden',
              color: '#FFFFFF',
              boxShadow: isLocked ? 'none' : 'var(--shadow-card)',
              transition: 'transform 0.3s'
            }}
            className={!isLocked ? "hover:-translate-y-1" : ""}
          >
            {isLocked && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(7,31,69,0.88)', backdropFilter: 'blur(4px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                <Lock size={28} color="var(--color-accent-tint)" style={{ marginBottom: 12 }} />
                <button onClick={onUpgrade} className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white border-none rounded-xl px-5 py-2 font-bold text-sm cursor-pointer shadow-md transition-colors">
                  Unlock Contact
                </button>
              </div>
            )}
            
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b' }}>
                  <User size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, color: isDark ? 'white' : '#0f172a', margin: 0, filter: isLocked ? 'blur(4px)' : 'none' }}>
                    {isLocked ? 'Hidden Name' : (contact.hrName || 'HR Manager')}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.8rem', marginTop: 2 }}>
                    <Building2 size={12} /> {contact.company}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', borderRadius: 12, padding: '0.75rem 1rem', marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>Hiring For</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: isDark ? '#cbd5e1' : '#1e293b', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Briefcase size={14} color="#0ea5e9" /> {contact.jobTitle}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', filter: isLocked ? 'blur(4px)' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: isDark ? '#cbd5e1' : '#475569' }}>
                <Mail size={16} color="#94a3b8" /> 
                {isLocked ? 'hidden@email.com' : (contact.hrEmail || 'Not Provided')}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: isDark ? '#cbd5e1' : '#475569' }}>
                <Phone size={16} color="#94a3b8" /> 
                {isLocked ? '+91 XXXXX XXXXX' : (contact.hrPhone || contact.hrWhatsapp || 'Not Provided')}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      {errorMsg && (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#ef4444', background: isDark ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.05)', borderRadius: 12, marginTop: '1rem' }}>
          <strong>Error loading contacts:</strong> {errorMsg}
        </div>
      )}
      
      {!loading && !errorMsg && contacts.length === 0 && candidate?.hasHrContactPackage && (
        <div style={{ textAlign: 'center', padding: '2rem', color: isDark ? '#94a3b8' : '#64748b' }}>
          No matching HR contacts found for your profile yet.
        </div>
      )}

      {isLocked && (
        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <button onClick={onUpgrade} style={{ background: 'none', border: 'none', color: '#f59e0b', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }} className="hover:underline">
            Upgrade to Premium to view all contacts <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
