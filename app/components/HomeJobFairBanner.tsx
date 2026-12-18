'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Megaphone,
  Calendar,
  MapPin,
  ArrowRight,
  X,
  Phone,
  Building2,
  Ticket,
  Zap,
} from 'lucide-react';

interface PopupConfig {
  megaJobFairBannerActive?: boolean;
  megaJobFairTitle?: string;
  eventDate?: string;
  megaJobFairVenue?: string;
  megaJobFairFee?: number;
  megaJobFairJobseekerActive?: boolean;
  megaJobFairEmployerActive?: boolean;
  megaJobFairHelpline?: string;
  domains?: string;
  megaJobFairTickerText?: string;
  locations?: any[];
}

const DEFAULT_BANNER: PopupConfig = {
  megaJobFairBannerActive: true,
  megaJobFairTitle: 'MEGA JOB FAIR 2026',
  eventDate: '12 December 2026',
  megaJobFairVenue: 'Dr. M.G.R. University',
  megaJobFairFee: 99,
  megaJobFairJobseekerActive: true,
  megaJobFairEmployerActive: true,
  megaJobFairHelpline: '7305940312',
};

export default function HomeJobFairBanner() {
  const [config, setConfig] = useState<PopupConfig | null>(DEFAULT_BANNER);
  const [dismissed, setDismissed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    fetch('/api/popup-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && isMounted) {
          setConfig(data);
        }
      })
      .catch(() => {
        // Silently retain DEFAULT_BANNER if offline or dev server is restarting
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissed(true);
  };

  const handleNavigate = () => {
    if (config?.megaJobFairJobseekerActive !== false) {
      router.push('/careers/mega-job-fair/register');
    } else if (config?.megaJobFairEmployerActive !== false) {
      router.push('/employer/mega-job-fair/register');
    } else {
      router.push('/careers/mega-job-fair');
    }
  };

  if (!config || config.megaJobFairBannerActive === false || dismissed) {
    return null;
  }

  const title = config.megaJobFairTitle || 'MEGA JOB FAIR 2026';
  const date = config.eventDate || '12 December 2026';
  const venue = config.megaJobFairVenue || 'Dr. M.G.R. University';
  const fee = config.megaJobFairFee ?? 99;
  const helpline = config.megaJobFairHelpline || '7305940312';

  let tickerItems = [
    {
      icon: <Megaphone size={13} className="text-amber-300" />,
      text: `${title} — 500+ Top Companies Participating!`,
      highlight: true,
    },
    ...(config.locations && config.locations.length > 0
      ? config.locations.map((loc: any) => ({
          icon: <MapPin size={13} className={loc.isComingSoon ? 'text-amber-300' : 'text-sky-300'} />,
          text: loc.isComingSoon
            ? `📍 ${loc.city}: ${loc.venue} (Coming Soon - Pre-Registration Open)`
            : `📍 ${loc.city}: ${loc.venue} (📅 ${loc.eventDate})`,
          highlight: !loc.isComingSoon,
        }))
      : [
          {
            icon: <Calendar size={13} className="text-sky-300" />,
            text: `Date: ${date}`,
            highlight: false,
          },
          {
            icon: <MapPin size={13} className="text-rose-300" />,
            text: `Venue: ${venue}`,
            highlight: false,
          },
        ]),
    {
      icon: <Building2 size={13} className="text-emerald-300" />,
      text: `IT, Core Engineering & Non-Tech Streams • On-Spot Interviews & Offer Letters`,
      highlight: false,
    },
    {
      icon: <Ticket size={13} className="text-cyan-300" />,
      text:
        fee === 0
          ? `Official Student & Jobseeker Pass: FREE REGISTRATION (Official Entry Pass & Tag ID Included)`
          : `Official Student & Jobseeker Pass: ₹${fee} + 18% GST (Full Career Bundle Included)`,
      highlight: true,
    },
    {
      icon: <Zap size={13} className="text-yellow-300" />,
      text:
        fee === 0
          ? `Instant Candidate Tag ID Pass Generated • Verified Entry for 500+ Hiring Companies`
          : `Instant Tag ID + Full Career Bundle Unlocked (Resume Builder & AI Mock Interview)`,
      highlight: false,
    },
    {
      icon: <Phone size={13} className="text-amber-300" />,
      text: `Helpline: ${helpline}`,
      highlight: false,
    },
  ];

  if (config.megaJobFairTickerText && config.megaJobFairTickerText.trim()) {
    const rawSegments = config.megaJobFairTickerText
      .split(/[•|\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (rawSegments.length > 0) {
      tickerItems = rawSegments.map((seg, idx) => ({
        icon:
          idx % 4 === 0 ? (
            <Megaphone size={13} className="text-amber-300" />
          ) : idx % 4 === 1 ? (
            <Calendar size={13} className="text-sky-300" />
          ) : idx % 4 === 2 ? (
            <Ticket size={13} className="text-cyan-300" />
          ) : (
            <Zap size={13} className="text-yellow-300" />
          ),
        text: seg,
        highlight:
          idx === 0 ||
          seg.toLowerCase().includes('₹') ||
          seg.toLowerCase().includes('pass') ||
          seg.toLowerCase().includes('offer'),
      }));
    }
  }

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes mjfTickerSlide {
              0% { transform: translate3d(0, 0, 0); }
              100% { transform: translate3d(-50%, 0, 0); }
            }
            .mjf-ticker-track {
              display: inline-flex;
              align-items: center;
              white-space: nowrap;
              animation: mjfTickerSlide 32s linear infinite;
              will-change: transform;
            }
            .mjf-ticker-container:hover .mjf-ticker-track {
              animation-play-state: paused;
            }
          `,
        }}
      />

      <div className="relative z-50 w-full bg-gradient-to-r from-[#03045E] via-[#0077B6] to-[#023E8A] text-white border-b border-sky-400/20 shadow-md">
        <div className="flex items-center h-10 px-2 sm:px-4 max-w-full overflow-hidden">
          {/* Static Left Badge — "LIVE" beacon */}
          <div
            onClick={handleNavigate}
            className="flex items-center gap-1.5 sm:gap-2 pl-2 pr-2.5 sm:pr-3 py-1 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full border border-white/20 shrink-0 cursor-pointer transition-all mr-2"
            title="Click to register"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
            </span>
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <span>LIVE</span>
              <span className="hidden sm:inline font-bold text-white/90">EVENT</span>
            </span>
          </div>

          {/* Running Ticker (Marquee) Container with Edge Gradient Fades */}
          <div
            onClick={handleNavigate}
            className="mjf-ticker-container flex-1 overflow-hidden cursor-pointer relative py-1 [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)]"
            title="Click anywhere to Register for Mega Job Fair"
          >
            <div className="mjf-ticker-track">
              {/* Primary Track Copy */}
              <div className="flex items-center gap-6 sm:gap-8 pr-6 sm:pr-8">
                {tickerItems.map((item, idx) => (
                  <div
                    key={`track1-${idx}`}
                    className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium"
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span
                      className={
                        item.highlight
                          ? 'font-bold text-amber-200'
                          : 'text-white/95'
                      }
                    >
                      {item.text}
                    </span>
                    <span className="text-white/30 text-[10px] pl-2">•</span>
                  </div>
                ))}
              </div>

              {/* Duplicate Track Copy for 100% gapless continuous infinite loop */}
              <div
                className="flex items-center gap-6 sm:gap-8 pr-6 sm:pr-8"
                aria-hidden="true"
              >
                {tickerItems.map((item, idx) => (
                  <div
                    key={`track2-${idx}`}
                    className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium"
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span
                      className={
                        item.highlight
                          ? 'font-bold text-amber-200'
                          : 'text-white/95'
                      }
                    >
                      {item.text}
                    </span>
                    <span className="text-white/30 text-[10px] pl-2">•</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Static Right CTA & Close button */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-2">
            <button
              onClick={handleNavigate}
              className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 text-slate-950 font-black text-[11px] sm:text-xs px-2.5 sm:px-3.5 py-1 rounded-full shadow-sm shadow-amber-500/20 transition-all transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <span>
                {config.megaJobFairJobseekerActive !== false
                  ? fee === 0
                    ? 'Register (Free)'
                    : `Register (₹${fee})`
                  : config.megaJobFairEmployerActive !== false
                  ? 'Company Booth'
                  : 'View Details'}
              </span>
              <ArrowRight size={12} />
            </button>

            <button
              onClick={handleDismiss}
              aria-label="Dismiss job fair announcement"
              className="text-white/60 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
