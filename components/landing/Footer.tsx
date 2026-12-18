'use client';
import Link from 'next/link';
import { Mail, Phone, MapPin, ArrowRight } from 'lucide-react';

// Inline LinkedIn SVG (lucide-react v1.x doesn't export Linkedin)
const LinkedinIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
    <rect width="4" height="12" x="2" y="9"/>
    <circle cx="4" cy="4" r="2"/>
  </svg>
);

const links = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Blog', href: '/#blog' },
  { label: 'FAQs', href: '/#faq' },
];

const resources = [
  { label: 'Companies', href: '/companies' },
  { label: 'Candidates', href: '/careers' },
  { label: 'Pricing Plans', href: '/pricing' },
  { label: 'Employer Policy', href: '/employer-policy' },
  { label: 'Candidate Terms', href: '/candidate-terms' },
];

const support = [
  { label: 'Contact Us', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms-and-conditions' },
  { label: 'Refund Policy', href: '/refund-policy' },
  { label: 'Grievance Officer', href: '/grievance-policy' },
  { label: 'Disclaimer', href: '/disclaimer' },
];

export default function Footer() {
  return (
    <footer
      className="relative overflow-hidden border-t border-white/10"
      style={{ backgroundColor: 'var(--color-navy-footer)' }}
    >
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* CTA Banner */}
        <div
          className="relative my-10 sm:my-16 rounded-[2rem] overflow-hidden p-6 sm:p-10 md:p-16 text-center border border-white/10"
          style={{ background: 'var(--gradient-hero)' }}
        >
          <div className="relative">
            <p className="text-xs font-bold tracking-[0.2em] uppercase mb-4" style={{ color: 'var(--color-accent-tint)' }}>Ready to Start?</p>
            <h3 className="text-3xl md:text-4xl font-black text-white mb-4 leading-tight">
              Your Next Opportunity{' '}
              <span className="bg-gradient-to-r from-[#60A5FA] to-[#90E0EF] dark:from-[#A5B4FC] dark:to-[#818CF8] bg-clip-text text-transparent">
                is One Click Away
              </span>
            </h3>
            <p className="text-white/60 font-medium mb-8 max-w-md mx-auto">
              Join thousands of candidates and top employers who trust GoJobSync to make their next move.
            </p>
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
              <Link href="/careers/login" className="group relative inline-flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold text-white overflow-hidden shadow-[0_0_24px_rgba(99,102,241,0.35)] hover:shadow-[0_0_40px_rgba(99,102,241,0.5)] transition-all duration-300">
                <span className="absolute inset-0 bg-gradient-to-r from-[#2563EB] to-[#60A5FA] dark:from-[#4F46E5] dark:to-[#6366F1]" />
                <span className="absolute inset-0 bg-gradient-to-r from-[#60A5FA] to-[#2563EB] dark:from-[#6366F1] dark:to-[#4F46E5] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <span className="relative">Find Jobs</span>
                <ArrowRight size={16} className="relative group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/register" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold text-white border border-white/30 dark:border-white/15 dark:bg-white/5 hover:bg-white/10 transition-all duration-300">
                Post a Job
              </Link>
            </div>
          </div>
        </div>

        {/* Links grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-16 border-b border-white/10">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-3 mb-6 group">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-[#60A5FA]/20 blur-md group-hover:blur-lg transition-all" />
                <img src="/loooo.jpeg" alt="GoJobSync" width="44" height="44" className="relative h-11 w-auto rounded-full border border-white/20" />
              </div>
              <span className="font-black text-xl text-white tracking-tight">GoJobSync</span>
            </Link>
            <p className="text-white/50 text-sm leading-relaxed font-medium mb-6">
              The trusted bridge between ambition and opportunity. Connecting top talent with leading employers across India and UAE.
            </p>
            <div className="flex items-center gap-3">
              <a href="https://www.linkedin.com/company/113295960/" target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:border-white/30 hover:bg-white/10 transition-all duration-300">
                <LinkedinIcon />
              </a>
              <a href="mailto:hr@gojobsync.com"
                className="w-9 h-9 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:border-white/30 hover:bg-white/10 transition-all duration-300">
                <Mail size={16} />
              </a>
              <a href="tel:9003096078"
                className="w-9 h-9 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:border-white/30 hover:bg-white/10 transition-all duration-300">
                <Phone size={16} />
              </a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-black text-white mb-6 text-sm uppercase tracking-widest">Platform</h4>
            <ul className="space-y-3">
              {links.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-white/50 hover:text-white transition-colors duration-300 text-sm font-semibold">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources & Recruiter Policies */}
          <div>
            <h4 className="font-black text-white mb-6 text-sm uppercase tracking-widest">Resources</h4>
            <ul className="space-y-3">
              {resources.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-white/50 hover:text-white transition-colors duration-300 text-sm font-semibold">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal, Support & Grievance */}
          <div>
            <h4 className="font-black text-white mb-6 text-sm uppercase tracking-widest">Trust & Legal</h4>
            <ul className="space-y-2.5 mb-6">
              {support.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-white/50 hover:text-white transition-colors duration-300 text-xs font-semibold">{label}</Link>
                </li>
              ))}
            </ul>
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2 text-white/40 text-xs"><Phone size={12} className="text-emerald-400" /> <span>+91 90030 96078</span></div>
              <div className="flex items-center gap-2 text-white/40 text-xs"><Mail size={12} className="text-blue-400" /> <span>hr@gojobsync.com</span></div>
              <div className="flex items-start gap-2 text-white/40 text-xs"><MapPin size={12} className="mt-0.5 flex-shrink-0 text-rose-400" /> <span>Dubai Creek Tower, UAE & Chennai, India</span></div>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="py-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-center sm:text-left">
          <p className="text-white/30 text-sm font-medium">© 2026 GoJobSync / TheJobSync. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-white/40">
            <Link href="/terms-and-conditions" className="hover:text-white">Terms</Link>
            <span>•</span>
            <Link href="/privacy-policy" className="hover:text-white">Privacy</Link>
            <span>•</span>
            <Link href="/refund-policy" className="hover:text-white">Refunds</Link>
            <span>•</span>
            <Link href="/cookie-policy" className="hover:text-white">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
