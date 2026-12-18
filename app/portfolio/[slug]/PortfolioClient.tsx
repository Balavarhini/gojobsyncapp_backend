'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { Mail, Briefcase, Code2, ArrowRight, FileText, CheckCircle, Palette, Monitor, ExternalLink, MapPin, Download, ChevronDown } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';

const renderIcon = (name: string, size = 28) => {
  const map: any = {
    Code: <Code2 size={size} />, Palette: <Palette size={size} />,
    Monitor: <Monitor size={size} />, FileText: <FileText size={size} />,
    Briefcase: <Briefcase size={size} />
  };
  return map[name] || <CheckCircle size={size} />;
};

const fadeUp = { hidden: { opacity: 0, y: 40 }, visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: 'easeOut' as const } } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.12 } } };

export default function PortfolioClient({ candidate }: { candidate: any }) {
  const { name, headline, summary, email, linkedinUrl, githubUrl, portfolioSlug, skills, experience, education, languages, photoUrl, portfolioSettings, location } = candidate;

  const [settings, setSettings] = useState({
    showStats: true, showTestimonials: true, showServices: false, showBlogs: false,
    heroTitle: '', heroSubtitle: '',
    services: [] as Array<{ title: string; desc: string; icon: string }>,
    blogs: [] as Array<{ title: string; snippet: string; url: string; image: string }>,
    testimonials: [] as Array<{ name: string; role: string; text: string; image?: string }>
  });

  const [activeSection, setActiveSection] = useState('home');
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroOpacity = useTransform(scrollYProgress, [0, 1], [1, 0]);
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', '20%']);

  useEffect(() => {
    if (portfolioSettings) {
      try { setSettings(prev => ({ ...prev, ...JSON.parse(portfolioSettings) })); } catch {}
    }
  }, [portfolioSettings]);

  const firstName = name?.split(' ')[0] || 'Portfolio';
  const displayTitle = settings.heroTitle || `I'm ${name}`;
  const displaySubtitle = settings.heroSubtitle || headline || (experience?.[0]?.role) || 'Professional';
  const expCount = experience?.filter((e: any) => e.company).length || 0;
  const skillCount = skills?.length || 0;

  return (
    <div style={{ background: '#080B14', color: '#E8EAED', fontFamily: "'Source Sans 3', 'SF Pro Display', sans-serif", minHeight: '100vh', overflowX: 'hidden' }}>

      {/* ─── AMBIENT BACKGROUND ─── */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 70%)', filter: 'blur(40px)' }} />
        <div style={{ position: 'absolute', top: '30%', right: '-15%', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(79,70,229,0.14) 0%, transparent 70%)', filter: 'blur(40px)' }} />
        <div style={{ position: 'absolute', bottom: '10%', left: '30%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.10) 0%, transparent 70%)', filter: 'blur(40px)' }} />
      </div>

      {/* ─── NAVBAR ─── */}
      <motion.nav
        initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, delay: 0.2 }}
        style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '1.25rem 5%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(8,11,20,0.7)' }}
      >
        <div style={{ fontWeight: 800, fontSize: '1.5rem', letterSpacing: '-1px' }}>
          <span style={{ color: '#fff' }}>{firstName}</span>
          <span style={{ color: '#8b5cf6' }}>.</span>
        </div>

        <div className="hidden md:flex" style={{ gap: '2.5rem', fontSize: '0.95rem', fontWeight: 500, color: 'rgba(255,255,255,0.6)' }}>
          {[['Home', '#'], ['About', '#about'], ['Skills', '#skills'], ...(settings.showServices ? [['Services', '#services']] : []), ...(settings.showBlogs ? [['Blog', '#blogs']] : []), ['Contact', '#contact']].map(([label, href]) => (
            <a key={label} href={href} style={{ textDecoration: 'none', color: 'inherit', transition: 'color 0.2s' }} className="hover:text-white">{label}</a>
          ))}
        </div>

        <a href={`mailto:${email}`} style={{ padding: '0.6rem 1.75rem', background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)', color: '#fff', borderRadius: 100, textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem', boxShadow: '0 0 20px rgba(124,58,237,0.4)', transition: 'transform 0.2s, box-shadow 0.2s' }} className="hover:scale-105">
          Let's Talk
        </a>
      </motion.nav>

      {/* ─── HERO ─── */}
      <section ref={heroRef} style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', alignItems: 'center', padding: 'clamp(6rem, 12vh, 9.5rem) 5% 4rem', maxWidth: 1280, margin: '0 auto' }}>
        <motion.div style={{ opacity: heroOpacity, y: heroY }} className="flex flex-wrap w-full items-center gap-12 lg:gap-16 portfolio-hero-container">
          
          {/* Left */}
          <motion.div initial="hidden" animate="visible" variants={stagger} style={{ flex: '1 1 340px', minWidth: 0 }}>
            <motion.div variants={fadeUp} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.3)', borderRadius: 100, padding: '0.5rem 1.25rem', marginBottom: '1.75rem', fontSize: '0.9rem', color: '#a78bfa' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#8b5cf6', display: 'inline-block', boxShadow: '0 0 8px #8b5cf6', animation: 'pulse 2s infinite' }} />
              Available for Work
            </motion.div>

            <motion.h1 variants={fadeUp} style={{ fontSize: 'clamp(2.4rem, 5.5vw, 4.8rem)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.03em', margin: '0 0 1.25rem 0', wordBreak: 'break-word' }}>
              <span style={{ color: 'rgba(255,255,255,0.5)', display: 'block', fontSize: '0.45em', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Hi, I am</span>
              <span style={{ background: 'linear-gradient(135deg, #fff 30%, #c4b5fd 70%, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                {displayTitle.replace(/^(hi,?\s*i'?m?\s*)/i, '')}
              </span>
            </motion.h1>

            <motion.div variants={fadeUp} style={{ fontSize: 'clamp(1.15rem, 2.5vw, 1.65rem)', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: '1.5rem', wordBreak: 'break-word' }}>
              {displaySubtitle}
            </motion.div>

            <motion.p variants={fadeUp} style={{ fontSize: '1.05rem', color: 'rgba(255,255,255,0.45)', lineHeight: 1.8, maxWidth: 520, marginBottom: '2.5rem' }}>
              {summary ? summary.substring(0, 220) + (summary.length > 220 ? '...' : '') : 'Building exceptional digital experiences and solving complex problems with elegant solutions.'}
            </motion.p>

            <motion.div variants={fadeUp} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '2.5rem' }}>
              <a href={`mailto:${email}`} style={{ padding: '0.9rem 2rem', background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)', color: '#fff', borderRadius: 100, fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 8px 32px rgba(124,58,237,0.5)', transition: 'transform 0.2s' }} className="hover:scale-105">
                Hire Me <ArrowRight size={18} />
              </a>
              <a href={`/api/portfolio/${portfolioSlug}/resume`} download style={{ padding: '0.9rem 2rem', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', borderRadius: 100, fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8, backdropFilter: 'blur(10px)', transition: 'background 0.2s' }} className="hover:bg-white/10">
                <Download size={18} /> Resume PDF
              </a>
            </motion.div>

            <motion.div variants={fadeUp} style={{ display: 'flex', gap: '0.85rem' }}>
              {linkedinUrl && <SocialBtn href={linkedinUrl} icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>} />}
              {githubUrl && <SocialBtn href={githubUrl} icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>} />}
              {email && <SocialBtn href={`mailto:${email}`} icon={<Mail size={18} />} />}
            </motion.div>
          </motion.div>

          {/* Right: Photo */}
          <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.3, ease: [0.25, 0.4, 0.25, 1] }} style={{ flex: '1 1 320px', display: 'flex', justifyContent: 'center', position: 'relative', maxWidth: '100%' }}>
            {/* Glow ring */}
            <div style={{ position: 'absolute', inset: -20, borderRadius: '50%', background: 'conic-gradient(from 0deg, #7c3aed, #8b5cf6, #4f46e5, #7c3aed)', filter: 'blur(30px)', opacity: 0.4 }} />
            <div style={{ position: 'relative', width: 'min(380px, 88vw)', height: 'min(480px, 112vw)', borderRadius: 36, overflow: 'hidden', border: '1px solid rgba(139,92,246,0.3)', boxShadow: '0 30px 70px rgba(0,0,0,0.6), 0 0 40px rgba(124,58,237,0.2)' }}>
              {photoUrl ? (
                <img src={photoUrl} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #1a1040, #2d1b69)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: ' clamp(5rem, 15vw, 8rem)', fontWeight: 800, color: '#8b5cf6' }}>
                  {name?.[0]?.toUpperCase() || '?'}
                </div>
              )}
              {/* Overlay gradient at bottom */}
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '40%', background: 'linear-gradient(to top, rgba(8,11,20,0.9), transparent)' }} />
            </div>

            {/* Floating badges */}
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="portfolio-badge-left"
              style={{ position: 'absolute', bottom: 40, left: -20, background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: '0.75rem 1.15rem', display: 'flex', gap: 10, alignItems: 'center', whiteSpace: 'nowrap', zIndex: 10 }}>
              <span style={{ fontSize: '1.35rem' }}>⭐</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Top Rated</div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)' }}>Portfolio</div>
              </div>
            </motion.div>

            <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              className="portfolio-badge-right"
              style={{ position: 'absolute', top: 40, right: -20, background: 'rgba(124,58,237,0.18)', backdropFilter: 'blur(20px)', border: '1px solid rgba(124,58,237,0.35)', borderRadius: 16, padding: '0.75rem 1.15rem', display: 'flex', gap: 10, alignItems: 'center', whiteSpace: 'nowrap', zIndex: 10 }}>
              <span style={{ fontSize: '1.35rem' }}>🚀</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{expCount || 1}+ Years</div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)' }}>Experience</div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity }} style={{ position: 'absolute', bottom: '2.5rem', left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem' }}>
          <span>Scroll</span>
          <ChevronDown size={20} />
        </motion.div>
      </section>

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 1280, margin: '0 auto', padding: '0 5% 6rem' }}>

        {/* ─── STATS ─── */}
        {settings.showStats && (
          <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-100px' }} variants={fadeUp} style={{ marginBottom: '8rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
              {[
                { value: `${expCount || 2}+`, label: 'Years Experience', icon: '🏆' },
                { value: `${skillCount}+`, label: 'Technologies', icon: '⚡' },
                { value: `${expCount * 5 || 10}+`, label: 'Projects Done', icon: '🎯' },
                { value: '100%', label: 'Commitment', icon: '💎' },
              ].map((stat, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 24, padding: '2rem', textAlign: 'center', backdropFilter: 'blur(10px)', transition: 'border-color 0.3s, transform 0.3s' }}
                  className="hover:border-purple-500/30 hover:-translate-y-1">
                  <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>{stat.icon}</div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 900, background: 'linear-gradient(135deg, #fff, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{stat.value}</div>
                  <div style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.45)', marginTop: '0.5rem', fontWeight: 500 }}>{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {/* ─── ABOUT (EXPERIENCE) ─── */}
        {experience?.some((e: any) => e.company) && (
          <Section id="about" title="Experience" subtitle="My professional journey" icon="💼">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {experience.map((exp: any, i: number) => {
                if (!exp.company) return null;
                return (
                  <motion.div key={i} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-50px' }} variants={fadeUp}
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 24, padding: '2rem 2.5rem', position: 'relative', overflow: 'hidden', backdropFilter: 'blur(10px)' }}
                    className="hover:border-purple-500/30 transition-all group">
                    {/* Purple bar */}
                    <div style={{ position: 'absolute', left: 0, top: '20%', bottom: '20%', width: 3, background: 'linear-gradient(to bottom, #7c3aed, #8b5cf6)', borderRadius: '0 4px 4px 0' }} />
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: exp.description ? '1.5rem' : 0 }}>
                      <div>
                        <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#fff', margin: '0 0 6px 0' }}>{exp.role}</h3>
                        <div style={{ color: '#8b5cf6', fontWeight: 600, fontSize: '1rem' }}>{exp.company}</div>
                      </div>
                      {exp.duration && (
                        <div style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)', color: '#a78bfa', padding: '6px 18px', borderRadius: 100, fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                          {exp.duration}
                        </div>
                      )}
                    </div>
                    {exp.description && (
                      <ul style={{ margin: 0, paddingLeft: '1.25rem', color: 'rgba(255,255,255,0.5)', fontSize: '1rem', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {exp.description.split('\n').filter((b: string) => b.trim()).map((b: string, j: number) => <li key={j}>{b}</li>)}
                      </ul>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </Section>
        )}

        {/* ─── SKILLS ─── */}
        {skills?.length > 0 && (
          <Section id="skills" title="Skills" subtitle="Technologies I work with" icon="⚡">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.875rem' }}>
              {skills.map((s: string, i: number) => (
                <motion.div key={i} variants={fadeUp}
                  style={{ padding: '0.75rem 1.5rem', background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 100, fontSize: '0.95rem', fontWeight: 600, color: 'rgba(255,255,255,0.8)', cursor: 'default', transition: 'all 0.2s' }}
                  className="hover:bg-purple-500/20 hover:border-purple-400/40 hover:text-white hover:-translate-y-0.5">
                  {s}
                </motion.div>
              ))}
            </motion.div>
          </Section>
        )}

        {/* ─── LANGUAGES ─── */}
        {languages?.length > 0 && (
          <Section id="languages" title="Languages" subtitle="Languages I speak" icon="🌐">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem' }}>
              {languages.map((lang: any, i: number) => {
                const langName = typeof lang === 'string' ? lang : lang.language;
                const proficiency = typeof lang === 'string' ? '' : lang.proficiency;
                if (!langName) return null;
                return (
                  <motion.div key={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 20, padding: '1.25rem 2rem', display: 'flex', flexDirection: 'column', gap: 6 }}
                    className="hover:border-purple-500/30 transition-all">
                    <span style={{ fontWeight: 700, fontSize: '1.1rem', color: '#fff' }}>{langName}</span>
                    {proficiency && <span style={{ fontSize: '0.8rem', color: '#8b5cf6', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{proficiency}</span>}
                  </motion.div>
                );
              })}
            </div>
          </Section>
        )}

        {/* ─── SERVICES ─── */}
        {settings.showServices && settings.services?.length > 0 && (
          <Section id="services" title="Services" subtitle="What I can do for you" icon="🛠️">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {settings.services.map((svc, i) => (
                <motion.div key={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 28, padding: '2.5rem', backdropFilter: 'blur(10px)', transition: 'all 0.3s', position: 'relative', overflow: 'hidden' }}
                  className="hover:border-purple-500/40 hover:-translate-y-2 group">
                  {/* Corner glow */}
                  <div style={{ position: 'absolute', top: 0, right: 0, width: 120, height: 120, background: 'radial-gradient(circle at top right, rgba(124,58,237,0.15), transparent)', borderRadius: '0 28px 0 100%' }} />
                  <div style={{ width: 64, height: 64, borderRadius: 20, background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(139,92,246,0.15))', border: '1px solid rgba(139,92,246,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.75rem', color: '#a78bfa' }}>
                    {renderIcon(svc.icon, 28)}
                  </div>
                  <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#fff', marginBottom: '1rem' }}>{svc.title}</h3>
                  <p style={{ color: 'rgba(255,255,255,0.5)', lineHeight: 1.7 }}>{svc.desc}</p>
                </motion.div>
              ))}
            </div>
          </Section>
        )}

        {/* ─── BLOGS ─── */}
        {settings.showBlogs && settings.blogs?.length > 0 && (
          <Section id="blogs" title="Latest Articles" subtitle="Thoughts and insights" icon="✍️">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {settings.blogs.map((blog, i) => (
                <motion.a key={i} href={blog.url || '#'} target="_blank" rel="noreferrer"
                  initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 28, overflow: 'hidden', textDecoration: 'none', display: 'flex', flexDirection: 'column', transition: 'all 0.3s' }}
                  className="hover:border-purple-500/40 hover:-translate-y-2">
                  {blog.image ? (
                    <img src={blog.image} alt={blog.title} style={{ width: '100%', height: 200, objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: 200, background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(79,70,229,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FileText size={48} color="#8b5cf6" />
                    </div>
                  )}
                  <div style={{ padding: '2rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#fff', marginBottom: '0.875rem' }}>{blog.title}</h3>
                    <p style={{ color: 'rgba(255,255,255,0.5)', lineHeight: 1.6, flex: 1, marginBottom: '1.5rem', fontSize: '0.95rem' }}>{blog.snippet}</p>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#8b5cf6', fontWeight: 700, fontSize: '0.9rem' }}>
                      Read More <ExternalLink size={14} />
                    </div>
                  </div>
                </motion.a>
              ))}
            </div>
          </Section>
        )}

        {/* ─── TESTIMONIALS ─── */}
        {settings.showTestimonials && settings.testimonials?.length > 0 && (
          <Section id="testimonials" title="Testimonials" subtitle="What people say about me" icon="💬">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {settings.testimonials.map((t, i) => (
                <motion.div key={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 28, padding: '2.5rem', backdropFilter: 'blur(10px)', position: 'relative', overflow: 'hidden', transition: 'border-color 0.3s' }}
                  className="hover:border-purple-500/30">
                  {/* Quote watermark */}
                  <div style={{ position: 'absolute', top: 20, right: 24, fontSize: '5rem', lineHeight: 1, color: 'rgba(139,92,246,0.1)', fontFamily: 'Georgia, serif', fontWeight: 900 }}>"</div>
                  
                  {/* Stars */}
                  <div style={{ display: 'flex', gap: 4, marginBottom: '1.5rem' }}>
                    {[...Array(5)].map((_, si) => <span key={si} style={{ color: '#fbbf24', fontSize: '1rem' }}>★</span>)}
                  </div>

                  <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '1.05rem', lineHeight: 1.75, marginBottom: '2rem', position: 'relative', zIndex: 1 }}>
                    "{t.text}"
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    {t.image ? (
                      <img src={t.image} alt={t.name} style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(139,92,246,0.4)' }} />
                    ) : (
                      <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.25rem', color: '#fff' }}>
                        {t.name?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div style={{ fontWeight: 700, color: '#fff', fontSize: '1.05rem' }}>{t.name}</div>
                      <div style={{ fontSize: '0.85rem', color: '#8b5cf6', fontWeight: 500 }}>{t.role}</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </Section>
        )}

        {/* ─── CONTACT CTA ─── */}
        <motion.section id="contact" initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-100px' }} variants={fadeUp} style={{ marginBottom: '4rem' }}>
          <div style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.2) 0%, rgba(79,70,229,0.1) 100%)', border: '1px solid rgba(124,58,237,0.25)', borderRadius: 40, padding: '5rem 3rem', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 0%, rgba(124,58,237,0.25), transparent 70%)', pointerEvents: 'none' }} />
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 900, marginBottom: '1.25rem', color: '#fff', position: 'relative' }}>Let's Work Together</h2>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1.15rem', maxWidth: 500, margin: '0 auto 2.5rem', position: 'relative', lineHeight: 1.7 }}>
              Have a project in mind? I'd love to hear about it. Let's turn your vision into reality.
            </p>
            <a href={`mailto:${email}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '1.1rem 2.5rem', background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)', color: '#fff', borderRadius: 100, fontWeight: 700, fontSize: '1.05rem', textDecoration: 'none', boxShadow: '0 20px 60px rgba(124,58,237,0.5)', position: 'relative', transition: 'transform 0.2s' }} className="hover:scale-105">
              Get In Touch <Mail size={20} />
            </a>
          </div>
        </motion.section>

        {/* ─── FOOTER ─── */}
        <footer style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '2rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.9rem' }}>
          <p>© {new Date().getFullYear()} {name}. All rights reserved.</p>
          <p>Built with <a href="https://gojobsync.com" style={{ color: '#8b5cf6', textDecoration: 'none', fontWeight: 600 }}>GoJobSync</a></p>
        </footer>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #080B14; }
        ::-webkit-scrollbar-thumb { background: rgba(139,92,246,0.4); border-radius: 3px; }
        html { scroll-behavior: auto; }

        @media (max-width: 640px) {
          .portfolio-badge-left {
            left: 6px !important;
            bottom: 16px !important;
            padding: 0.5rem 0.85rem !important;
          }
          .portfolio-badge-right {
            right: 6px !important;
            top: 16px !important;
            padding: 0.5rem 0.85rem !important;
          }
        }
      `}</style>
    </div>
  );
}

function SocialBtn({ href, icon }: { href: string; icon: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'all 0.2s' }} className="hover:bg-purple-500/20 hover:border-purple-400/40 hover:text-white hover:scale-110">
      {icon}
    </a>
  );
}

function Section({ id, title, subtitle, icon, children }: { id?: string; title: string; subtitle: string; icon: string; children: React.ReactNode }) {
  return (
    <motion.section id={id} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-100px' }} variants={fadeUp} style={{ marginBottom: '8rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <motion.div variants={fadeUp} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)', borderRadius: 100, padding: '0.5rem 1.25rem', marginBottom: '1.25rem', fontSize: '0.9rem', color: '#a78bfa', fontWeight: 600 }}>
          <span>{icon}</span> {subtitle}
        </motion.div>
        <motion.h2 variants={fadeUp} style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 900, color: '#fff', letterSpacing: '-0.02em' }}>
          {title}
        </motion.h2>
      </div>
      {children}
    </motion.section>
  );
}
