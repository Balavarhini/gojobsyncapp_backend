'use client';

import { useState, useEffect } from 'react';
import {
  Megaphone,
  Save,
  CheckCircle,
  AlertCircle,
  Calendar,
  MapPin,
  Phone,
  Globe,
  Tag,
  Eye,
  Sliders,
  Layers,
  Check,
  Upload,
  Plus,
  Trash2,
  Building2,
  Clock,
  X,
  Edit2,
  User,
} from 'lucide-react';
import Image from 'next/image';

export interface JobFairLocationItem {
  id: string;
  city: string;
  venue: string;
  eventDate: string;
  isComingSoon: boolean;
  status: 'confirmed' | 'coming_soon';
  feeAmount: number;
  tagCode: string;
}

export default function AdsManagementPage() {
  const [activeTab, setActiveTab] = useState<'popups' | 'ads'>('popups');
  const [loading, setLoading] = useState(true);
  const [savingPopup, setSavingPopup] = useState(false);
  const [savingAd, setSavingAd] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Multi-Location State
  const [locations, setLocations] = useState<JobFairLocationItem[]>([
    {
      id: 'loc-chennai',
      city: 'Chennai',
      venue: 'Dr. M.G.R. Educational and Research Institute',
      eventDate: '12 December 2026',
      isComingSoon: false,
      status: 'confirmed',
      feeAmount: 99,
      tagCode: 'MGR',
    },
    {
      id: 'loc-coimbatore',
      city: 'Coimbatore',
      venue: 'Top Engineering College Campus',
      eventDate: 'Coming Soon',
      isComingSoon: true,
      status: 'coming_soon',
      feeAmount: 99,
      tagCode: 'CBE',
    },
  ]);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [posterSuccessMessage, setPosterSuccessMessage] = useState('');
  const [showAddLocationModal, setShowAddLocationModal] = useState(false);
  const [editingLocationId, setEditingLocationId] = useState<string | null>(null);
  const [editLocationForm, setEditLocationForm] = useState<JobFairLocationItem | null>(null);
  const [newLocationForm, setNewLocationForm] = useState({
    city: '',
    venue: '',
    isComingSoon: false,
    eventDate: '12 December 2026',
    feeAmount: 99,
    tagCode: '',
  });

  // Popup & Job Fair configuration state
  const [popupForm, setPopupForm] = useState({
    standardPopupActive: true,
    megaJobFairActive: false,
    megaJobFairBannerActive: true,
    megaJobFairTitle: 'MEGA JOB FAIR 2026',
    megaJobFairSubtitle: '500+ Companies | Tech & Non-Tech Domains',
    megaJobFairVenue: 'Dr. M.G.R. University',
    eventDate: '12 December 2026',
    megaJobFairFee: 99,
    megaJobFairEmployerFee: 499,
    megaJobFairJobseekerActive: true,
    megaJobFairEmployerActive: true,
    megaJobFairHelpline: '7305940312',
    megaJobFairWebsite: 'www.gojobsync.com',
    posterImageUrl: '',
    domains:
      'IT & Software, Engineering & Manufacturing, Automobile & Automotive Components, Logistics & Supply Chain, HR & Recruitment, Banking, Finance & Accounting, Sales & Marketing, BPO & Customer Support, Healthcare & Pharmaceuticals, Retail, FMCG & E-Commerce',
    tagPrefix: 'MJF-',
    megaJobFairTickerText: '',
  });

  // Legacy ad banner state
  const [adForm, setAdForm] = useState({
    title: 'Try Mock AI Interview for just ₹49',
    subText: 'Get Noticed Instantly',
    badgeText: 'LIMITED OFFER',
    isActive: true,
    heroTitle: 'Mock AI',
    heroSubText: '₹49 Only',
    heroIsActive: true,
  });

  useEffect(() => {
    // Fetch both configs concurrently
    Promise.all([
      fetch('/api/popup-config').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/ads').then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([popupData, adData]) => {
        if (popupData && !popupData.error) {
          setPopupForm({
            standardPopupActive: popupData.standardPopupActive ?? true,
            megaJobFairActive: popupData.megaJobFairActive ?? false,
            megaJobFairBannerActive: popupData.megaJobFairBannerActive ?? true,
            megaJobFairTitle: popupData.megaJobFairTitle || 'MEGA JOB FAIR 2026',
            megaJobFairSubtitle:
              popupData.megaJobFairSubtitle || '500+ Companies | Tech & Non-Tech Domains',
            megaJobFairVenue: popupData.megaJobFairVenue || 'Dr. M.G.R. University',
            eventDate: popupData.eventDate || '12 December 2026',
            megaJobFairFee: popupData.megaJobFairFee ?? 99,
            megaJobFairEmployerFee: popupData.megaJobFairEmployerFee ?? 499,
            megaJobFairJobseekerActive: popupData.megaJobFairJobseekerActive ?? true,
            megaJobFairEmployerActive: popupData.megaJobFairEmployerActive ?? true,
            megaJobFairHelpline: popupData.megaJobFairHelpline || '7305940312',
            megaJobFairWebsite: popupData.megaJobFairWebsite || 'www.gojobsync.com',
            posterImageUrl: popupData.posterImageUrl || '',
            domains: popupData.domains || '',
            tagPrefix: popupData.tagPrefix || 'MJF-',
            megaJobFairTickerText: popupData.megaJobFairTickerText || '',
          });

          if (popupData.locations && Array.isArray(popupData.locations) && popupData.locations.length > 0) {
            setLocations(popupData.locations);
          }
        }

        if (adData && !adData.error) {
          setAdForm({
            title: adData.title || '',
            subText: adData.subText || '',
            badgeText: adData.badgeText || '',
            isActive: adData.isActive !== undefined ? adData.isActive : true,
            heroTitle: adData.heroTitle || 'Mock AI',
            heroSubText: adData.heroSubText || '₹49 Only',
            heroIsActive: adData.heroIsActive !== undefined ? adData.heroIsActive : true,
          });
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error loading config:', err);
        setLoading(false);
      });
  }, []);

  // Helper to compress large images client-side before sending to serverless endpoint
  const compressImageForUpload = async (file: File): Promise<File> => {
    if (file.type === 'image/svg+xml' || file.size <= 1.5 * 1024 * 1024) {
      return file;
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = document.createElement('img');
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 1920;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(file);
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (!blob) return resolve(file);
              const compressed = new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), {
                type: 'image/webp',
              });
              resolve(compressed);
            },
            'image/webp',
            0.85
          );
        };
        img.onerror = () => resolve(file);
        img.src = e.target?.result as string;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
  };

  // Poster Image Upload Handler
  const handlePosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPoster(true);
    setPosterSuccessMessage('');

    try {
      const uploadFile = await compressImageForUpload(file);
      const formData = new FormData();
      formData.append('file', uploadFile);

      const res = await fetch('/api/ads/upload-poster', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.url) {
        setPopupForm((prev) => ({ ...prev, posterImageUrl: data.url }));
        setPosterSuccessMessage('Poster image uploaded successfully! Click "Save Settings" below to publish.');
        setTimeout(() => setPosterSuccessMessage(''), 5000);
      } else {
        alert(data.error || 'Failed to upload image.');
      }
    } catch (err: any) {
      alert('Failed to upload poster image: ' + (err.message || 'Network error'));
    } finally {
      setUploadingPoster(false);
      e.target.value = '';
    }
  };

  // Add Location Handler
  const handleAddLocation = () => {
    if (!newLocationForm.city?.trim()) {
      alert('Please enter a City or District name.');
      return;
    }
    const id = `loc-${Date.now()}`;
    const city = newLocationForm.city.trim();
    const venue = newLocationForm.venue?.trim() || `${city} Campus Venue TBA`;
    const isComingSoon = !!newLocationForm.isComingSoon;
    const eventDate = isComingSoon ? 'Coming Soon' : newLocationForm.eventDate?.trim() || 'Date TBA';
    const tagCode = (newLocationForm.tagCode?.trim() || city.substring(0, 3)).toUpperCase();

    const item: JobFairLocationItem = {
      id,
      city,
      venue,
      eventDate,
      isComingSoon,
      status: isComingSoon ? 'coming_soon' : 'confirmed',
      feeAmount: newLocationForm.feeAmount !== undefined ? Number(newLocationForm.feeAmount) : (popupForm.megaJobFairFee ?? 99),
      tagCode,
    };

    setLocations((prev) => [...prev, item]);
    setShowAddLocationModal(false);
    setNewLocationForm({
      city: '',
      venue: '',
      isComingSoon: false,
      eventDate: '12 December 2026',
      feeAmount: 99,
      tagCode: '',
    });
  };

  // Toggle Coming Soon Handler
  const handleToggleComingSoon = (locId: string) => {
    setLocations((prev) =>
      prev.map((loc) => {
        if (loc.id === locId) {
          const nextComingSoon = !loc.isComingSoon;
          return {
            ...loc,
            isComingSoon: nextComingSoon,
            status: nextComingSoon ? 'coming_soon' : 'confirmed',
            eventDate: nextComingSoon ? 'Coming Soon' : '12 December 2026',
          };
        }
        return loc;
      })
    );
  };

  // Update Location Date Handler
  const handleUpdateLocationDate = (locId: string, date: string) => {
    setLocations((prev) =>
      prev.map((loc) =>
        loc.id === locId
          ? {
              ...loc,
              eventDate: date,
              isComingSoon: false,
              status: 'confirmed',
            }
          : loc
      )
    );
  };

  // Delete Location Handler
  const handleDeleteLocation = (locId: string) => {
    if (locations.length <= 1) {
      alert('At least one job fair location is required.');
      return;
    }
    setLocations((prev) => prev.filter((l) => l.id !== locId));
  };

  // Start Edit Location Handler
  const handleStartEditLocation = (loc: JobFairLocationItem) => {
    setEditingLocationId(loc.id);
    setEditLocationForm({ ...loc });
  };

  // Cancel Edit Location Handler
  const handleCancelEditLocation = () => {
    setEditingLocationId(null);
    setEditLocationForm(null);
  };

  // Save Edit Location Handler
  const handleSaveEditLocation = () => {
    if (!editLocationForm) return;
    if (!editLocationForm.city?.trim()) {
      alert('Please enter a City or District name.');
      return;
    }
    const updatedItem: JobFairLocationItem = {
      ...editLocationForm,
      city: editLocationForm.city.trim(),
      venue: editLocationForm.venue?.trim() || `${editLocationForm.city.trim()} Campus Venue`,
      tagCode: (editLocationForm.tagCode?.trim() || editLocationForm.city.trim().substring(0, 3)).toUpperCase(),
      status: editLocationForm.isComingSoon ? 'coming_soon' : 'confirmed',
      eventDate: editLocationForm.isComingSoon
        ? 'Coming Soon'
        : editLocationForm.eventDate?.trim() || 'Date TBA',
      feeAmount: editLocationForm.feeAmount !== undefined ? Number(editLocationForm.feeAmount) : (popupForm.megaJobFairFee ?? 99),
    };

    setLocations((prev) =>
      prev.map((l) => (l.id === editLocationForm.id ? updatedItem : l))
    );
    setEditingLocationId(null);
    setEditLocationForm(null);
  };

  const handleSavePopup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPopup(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/popup-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...popupForm,
          locations,
          locationsJson: JSON.stringify(locations),
        }),
      });

      const data = await res.json();
      if (data.success) {
        if (data.config) {
          try {
            localStorage.setItem('gjs_popup_config_cache', JSON.stringify(data.config));
          } catch {}
        }
        setMessage({
          type: 'success',
          text: 'Popup & Multi-City Job Fair configuration saved successfully!',
        });
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to save popup settings.' });
      }
    } catch {
      setMessage({ type: 'error', text: 'An error occurred while saving popup settings.' });
    } finally {
      setSavingPopup(false);
    }
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAd(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adForm),
      });

      const data = await res.json();
      if (data.success) {
        setMessage({ type: 'success', text: 'Ad banner configuration saved successfully!' });
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to save configuration.' });
      }
    } catch {
      setMessage({ type: 'error', text: 'An error occurred while saving ad banner.' });
    } finally {
      setSavingAd(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0077B6]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-[#0077B6] to-[#00B4D8] text-white rounded-2xl shadow-lg shadow-sky-500/20">
            <Megaphone size={28} />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              Popup & Promotions Manager
            </h1>
            <p className="text-slate-500 text-sm mt-0.5">
              Control homepage popups, the Mega Job Fair offer modal, and promotional banners
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('popups')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'popups'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Sliders size={16} />
            Job Fair & Popups
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ads')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'ads'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Megaphone size={16} />
            Career Ad Banners
          </button>
        </div>
      </div>

      {/* Alert Message */}
      {message.text && (
        <div
          className={`p-4 rounded-2xl flex items-start gap-3 shadow-sm ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-rose-50 text-rose-900 border border-rose-200'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle className="shrink-0 text-emerald-600 mt-0.5" size={20} />
          ) : (
            <AlertCircle className="shrink-0 text-rose-600 mt-0.5" size={20} />
          )}
          <p className="font-medium text-sm">{message.text}</p>
        </div>
      )}

      {/* ================= TAB 1: POPUP & JOB FAIR MANAGER ================= */}
      {activeTab === 'popups' && (
        <form onSubmit={handleSavePopup} className="space-y-6">
          {/* Controls Card */}
          <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200/80 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Homepage Popups & Banners</h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Configure which popup or announcement displays on the main GoJobSync landing page
                </p>
              </div>
            </div>

            {/* Switch 1: Standard Welcome Popup */}
            <div className="flex items-center justify-between p-5 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors">
              <div className="pr-4">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">Standard Welcome Popup</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-slate-200 text-slate-700">
                    Default
                  </span>
                </div>
                <p className="text-xs md:text-sm text-slate-500 mt-1">
                  Shows &quot;Welcome! Who are you?&quot; prompting visitors to choose Jobseeker or Employer.
                  (When Mega Job Fair is also active, this automatically opens right after closing the Job Fair popup).
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={popupForm.standardPopupActive}
                  onChange={(e) =>
                    setPopupForm({ ...popupForm, standardPopupActive: e.target.checked })
                  }
                />
                <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-[#0077B6]"></div>
              </label>
            </div>

            {/* Switch 2: Mega Job Fair Popup */}
            <div className="flex items-center justify-between p-5 rounded-2xl border-2 border-sky-200 bg-gradient-to-r from-sky-50/70 to-indigo-50/40 hover:from-sky-50 transition-colors">
              <div className="pr-4">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 text-base">
                    🔥 Mega Job Fair 2026 Popup (High Priority)
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-500 text-white animate-pulse">
                    PRIORITY
                  </span>
                </div>
                <p className="text-xs md:text-sm text-slate-600 mt-1">
                  Displays first with highest priority. When closed via the &quot;X&quot; button, smoothly reveals the Standard Welcome popup if it is also enabled.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={popupForm.megaJobFairActive}
                  onChange={(e) =>
                    setPopupForm({ ...popupForm, megaJobFairActive: e.target.checked })
                  }
                />
                <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {/* Switch 3: Mega Job Fair Homepage Top Running Ticker Banner */}
            <div className="flex items-center justify-between p-5 rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-sky-50/40 to-white hover:from-indigo-50 transition-colors">
              <div className="pr-4">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-extrabold text-slate-900 text-base flex items-center gap-1.5">
                    🚀 Live Running Notification Ticker (Marquee Banner)
                  </span>
                  {popupForm.megaJobFairBannerActive ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      ACTIVE &amp; RUNNING
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600">
                      DISABLED / OFF
                    </span>
                  )}
                </div>
                <p className="text-xs md:text-sm text-slate-600 mt-1.5">
                  Shows the continuous live announcement running ticker tape across the top of the website with animated live beacon, event details, and instant "Register" action button.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={popupForm.megaJobFairBannerActive}
                  onChange={(e) =>
                    setPopupForm({ ...popupForm, megaJobFairBannerActive: e.target.checked })
                  }
                />
                <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            {/* Switch 4: Student / Jobseeker Registration Flow (Separate ON/OFF) */}
            <div className="flex items-center justify-between p-5 rounded-2xl border-2 border-sky-300 bg-gradient-to-r from-sky-50/90 via-blue-50/40 to-white hover:from-sky-50 transition-colors">
              <div className="pr-4">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-extrabold text-slate-900 text-base flex items-center gap-1.5">
                    🎓 Student &amp; Jobseeker Registration Flow
                  </span>
                  {popupForm.megaJobFairJobseekerActive ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      OPEN &amp; ACCEPTING APPLICANTS
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                      🔒 REGISTRATIONS CLOSED
                    </span>
                  )}
                </div>
                <p className="text-xs md:text-sm text-slate-600 mt-1.5">
                  Controls whether students and jobseekers can register for Mega Job Fair 2026. When turned <strong>OFF</strong>, candidate pass registration is closed and the &quot;I&apos;m a Jobseeker&quot; button is disabled in the popup.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={popupForm.megaJobFairJobseekerActive}
                  onChange={(e) =>
                    setPopupForm({ ...popupForm, megaJobFairJobseekerActive: e.target.checked })
                  }
                />
                <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-[#0077B6]"></div>
              </label>
            </div>

            {/* Switch 5: Company / Employer Registration Flow (Separate ON/OFF) */}
            <div className="flex items-center justify-between p-5 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50/80 via-orange-50/30 to-white hover:from-amber-50 transition-colors">
              <div className="pr-4">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-extrabold text-slate-900 text-base flex items-center gap-1.5">
                    🏢 Company &amp; Employer Booth Registration Flow
                  </span>
                  {popupForm.megaJobFairEmployerActive ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      OPEN &amp; ACCEPTING COMPANIES
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                      🔒 REGISTRATIONS CLOSED
                    </span>
                  )}
                </div>
                <p className="text-xs md:text-sm text-slate-600 mt-1.5">
                  Controls whether companies and employers can book recruiter booths and post jobs. When turned <strong>OFF</strong>, employer registration is closed and the &quot;I&apos;m an Employer&quot; button is disabled in the popup.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={popupForm.megaJobFairEmployerActive}
                  onChange={(e) =>
                    setPopupForm({ ...popupForm, megaJobFairEmployerActive: e.target.checked })
                  }
                />
                <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-amber-600"></div>
              </label>
            </div>
          </div>

          {/* Event Content & Poster Customizer Card */}
          <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200/80 space-y-6">
            <div className="border-b border-slate-100 pb-5">
              <h2 className="text-lg font-bold text-slate-900">
                Mega Job Fair 2026 Poster & Event Details
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                These details are shown on the popup modal, top banner, and registration checkout pass
              </p>
            </div>

            {/* Custom Running Ticker Announcement Text Editor */}
            <div className="p-5 rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-sky-50/40 to-white space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-2">
                  <Megaphone size={15} className="text-indigo-600" />
                  Custom Running Ticker Announcement Text (Optional)
                </label>
                <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-100 px-2.5 py-0.5 rounded-full">
                  Editable Running Message
                </span>
              </div>
              <textarea
                rows={3}
                value={popupForm.megaJobFairTickerText}
                onChange={(e) =>
                  setPopupForm({ ...popupForm, megaJobFairTickerText: e.target.value })
                }
                className="w-full px-4 py-3 rounded-xl border border-indigo-200 bg-white text-slate-900 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600 shadow-sm"
                placeholder="e.g. 🎓 MEGA JOB FAIR 2026: 500+ Top Companies Participating! • 📅 12 December 2026 at Dr. M.G.R. University • 🚀 On-spot offer letters • 🎫 Entry Pass just ₹1 only! • 📞 Helpline: 7305940312"
              />
              <p className="text-[11px] text-slate-500 leading-relaxed">
                💡 <strong>Tip:</strong> If left empty, it will automatically use the standard event format below (Title, Scale, Date, Venue, Pass Fee, Helpline). If you type custom text here, it will roll continuously across the top of the homepage. You can separate points using bullets (<strong>•</strong>) or pipes (<strong>|</strong>).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Event Title
                </label>
                <input
                  type="text"
                  value={popupForm.megaJobFairTitle}
                  onChange={(e) => setPopupForm({ ...popupForm, megaJobFairTitle: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  placeholder="e.g. MEGA JOB FAIR 2026"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Scale & Subtitle
                </label>
                <input
                  type="text"
                  value={popupForm.megaJobFairSubtitle}
                  onChange={(e) =>
                    setPopupForm({ ...popupForm, megaJobFairSubtitle: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  placeholder="e.g. 500+ Companies | Tech & Non-Tech Domains"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                  <Calendar size={14} className="text-[#0077B6]" /> Event Date
                </label>
                <input
                  type="text"
                  value={popupForm.eventDate}
                  onChange={(e) => setPopupForm({ ...popupForm, eventDate: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  placeholder="e.g. 12 December 2026"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                  <MapPin size={14} className="text-[#0077B6]" /> Venue
                </label>
                <input
                  type="text"
                  value={popupForm.megaJobFairVenue}
                  onChange={(e) =>
                    setPopupForm({ ...popupForm, megaJobFairVenue: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  placeholder="e.g. Dr. M.G.R. University"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                  <Phone size={14} className="text-emerald-600" /> Helpline Contact
                </label>
                <input
                  type="text"
                  value={popupForm.megaJobFairHelpline}
                  onChange={(e) =>
                    setPopupForm({ ...popupForm, megaJobFairHelpline: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  placeholder="e.g. 7305940312"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                  <Globe size={14} className="text-blue-600" /> Website
                </label>
                <input
                  type="text"
                  value={popupForm.megaJobFairWebsite}
                  onChange={(e) =>
                    setPopupForm({ ...popupForm, megaJobFairWebsite: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  placeholder="e.g. www.gojobsync.com"
                  required
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <User size={14} className="text-[#0077B6]" /> Student / Jobseeker Fee Mode
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPopupForm({
                          ...popupForm,
                          megaJobFairJobseekerActive: !popupForm.megaJobFairJobseekerActive,
                        })
                      }
                      className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-full cursor-pointer transition-all border ${
                        popupForm.megaJobFairJobseekerActive
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200'
                          : 'bg-rose-100 text-rose-800 border-rose-300 hover:bg-rose-200'
                      }`}
                    >
                      {popupForm.megaJobFairJobseekerActive ? '🟢 Flow ON (Open)' : '🔴 Flow OFF (Closed)'}
                    </button>
                    <span
                      className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-full ${
                        popupForm.megaJobFairFee === 0
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-sky-100 text-[#0077B6] border border-sky-300'
                      }`}
                    >
                      {popupForm.megaJobFairFee === 0 ? '🎁 Free Registration' : `💳 Paid (₹${popupForm.megaJobFairFee})`}
                    </span>
                  </div>
                </div>

                {/* Free vs Paid Toggle Selector */}
                <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPopupForm({ ...popupForm, megaJobFairFee: 0 })}
                    className={`py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      popupForm.megaJobFairFee === 0
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/60'
                    }`}
                  >
                    <span>🎁 Free Registration (₹0)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPopupForm({
                        ...popupForm,
                        megaJobFairFee: popupForm.megaJobFairFee === 0 ? 99 : popupForm.megaJobFairFee,
                      })
                    }
                    className={`py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      popupForm.megaJobFairFee > 0
                        ? 'bg-[#0077B6] text-white shadow-md shadow-sky-600/20'
                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/60'
                    }`}
                  >
                    <span>💳 Paid Entry Fee</span>
                  </button>
                </div>

                {popupForm.megaJobFairFee === 0 ? (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-emerald-900 text-xs font-medium space-y-1">
                    <p className="font-extrabold flex items-center gap-1.5 text-emerald-700">
                      <span>✅ 100% Free Registration Active</span>
                    </p>
                    <p className="text-emerald-800 leading-relaxed">
                      Candidates will register without any payment gateway or Razorpay prompt. Tag ID pass and Career Bundle tools are unlocked instantly.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="font-semibold">Candidate Base Fee (Excl. 18% GST)</span>
                      <span className="font-bold text-slate-900">
                        ₹{popupForm.megaJobFairFee} + 18% GST = ₹{(popupForm.megaJobFairFee * 1.18).toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={popupForm.megaJobFairFee}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setPopupForm({ ...popupForm, megaJobFairFee: isNaN(val) ? 0 : val });
                      }}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                      placeholder="99"
                      required
                    />
                    <p className="text-xs text-slate-500">
                      Candidates pay ₹{popupForm.megaJobFairFee} + 18% GST (₹{(popupForm.megaJobFairFee * 0.18).toFixed(2)}) = ₹{(popupForm.megaJobFairFee * 1.18).toFixed(2)} at Razorpay checkout. Includes Full Career Bundle.
                    </p>
                  </div>
                )}
              </div>

              {/* Company / Employer Registration Fee Mode */}
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Building2 size={14} className="text-amber-500" /> Company / Employer Fee Mode
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPopupForm({
                          ...popupForm,
                          megaJobFairEmployerActive: !popupForm.megaJobFairEmployerActive,
                        })
                      }
                      className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-full cursor-pointer transition-all border ${
                        popupForm.megaJobFairEmployerActive
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200'
                          : 'bg-rose-100 text-rose-800 border-rose-300 hover:bg-rose-200'
                      }`}
                    >
                      {popupForm.megaJobFairEmployerActive ? '🟢 Flow ON (Open)' : '🔴 Flow OFF (Closed)'}
                    </button>
                    <span
                      className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-full ${
                        popupForm.megaJobFairEmployerFee === 0
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-amber-100 text-amber-900 border border-amber-300'
                      }`}
                    >
                      {popupForm.megaJobFairEmployerFee === 0 ? '🎁 Free Registration' : `💳 Paid (₹${popupForm.megaJobFairEmployerFee})`}
                    </span>
                  </div>
                </div>

                {/* Free vs Paid Toggle Selector */}
                <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPopupForm({ ...popupForm, megaJobFairEmployerFee: 0 })}
                    className={`py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      popupForm.megaJobFairEmployerFee === 0
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/60'
                    }`}
                  >
                    <span>🎁 Free Registration (₹0)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPopupForm({
                        ...popupForm,
                        megaJobFairEmployerFee: popupForm.megaJobFairEmployerFee === 0 ? 499 : popupForm.megaJobFairEmployerFee,
                      })
                    }
                    className={`py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      popupForm.megaJobFairEmployerFee > 0
                        ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/60'
                    }`}
                  >
                    <span>💳 Paid Entry Fee</span>
                  </button>
                </div>

                {popupForm.megaJobFairEmployerFee === 0 ? (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-emerald-900 text-xs font-medium space-y-1">
                    <p className="font-extrabold flex items-center gap-1.5 text-emerald-700">
                      <span>✅ 100% Free Company Registration Active</span>
                    </p>
                    <p className="text-emerald-800 leading-relaxed">
                      Employers will register their company booth <strong>100% Free without Razorpay payment</strong>. Official Company Booth Pass, portal credentials, and 2 free job postings are issued immediately.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="font-semibold">Company Base Fee (Excl. 18% GST)</span>
                      <span className="font-bold text-slate-900">
                        ₹{popupForm.megaJobFairEmployerFee} + 18% GST = ₹{(popupForm.megaJobFairEmployerFee * 1.18).toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={popupForm.megaJobFairEmployerFee}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setPopupForm({ ...popupForm, megaJobFairEmployerFee: isNaN(val) ? 0 : val });
                      }}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      placeholder="499"
                      required
                    />
                    <p className="text-xs text-slate-500">
                      Companies pay ₹{popupForm.megaJobFairEmployerFee} + 18% GST (₹{(popupForm.megaJobFairEmployerFee * 0.18).toFixed(2)}) = ₹{(popupForm.megaJobFairEmployerFee * 1.18).toFixed(2)} at Razorpay checkout. Includes 2 Free Job Postings.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                  <Tag size={14} className="text-amber-500" /> Tag ID Prefix
                </label>
                <input
                  type="text"
                  value={popupForm.tagPrefix}
                  onChange={(e) => setPopupForm({ ...popupForm, tagPrefix: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                  placeholder="MJF-"
                  required
                />
                <p className="text-xs text-slate-500 mt-1">
                  Prefix for generated candidate passes (e.g. MJF-2026-8912).
                </p>
              </div>
            </div>

            {/* Poster Graphic & Image Uploader */}
            <div className="p-5 rounded-2xl border-2 border-slate-200 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <Upload size={15} className="text-[#0077B6]" />
                  Event Poster Graphic & Upload
                </label>
                <span className="text-[11px] font-semibold text-slate-600 bg-slate-200/80 px-2.5 py-0.5 rounded-full">
                  JPG, PNG, WEBP up to 10MB
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-8">
                  <input
                    type="text"
                    value={popupForm.posterImageUrl}
                    onChange={(e) => setPopupForm({ ...popupForm, posterImageUrl: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6] bg-white"
                    placeholder="/images/jobfair/poster.png"
                    required
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    You can enter a direct image path or click &quot;Upload Poster Image&quot; to pick from your computer.
                  </p>
                </div>
                <div className="sm:col-span-4">
                  <label className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#0077B6] to-[#0096C7] hover:opacity-90 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all">
                    {uploadingPoster ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>{uploadingPoster ? 'Uploading...' : 'Upload Poster Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePosterUpload}
                      disabled={uploadingPoster}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {posterSuccessMessage && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>{posterSuccessMessage}</span>
                </div>
              )}
            </div>

            {/* Multi-Location Job Fair Manager */}
            <div className="p-6 rounded-3xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/60 via-sky-50/30 to-white space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-indigo-100">
                <div>
                  <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-indigo-600" />
                    <h3 className="font-extrabold text-slate-900 text-base">
                      Job Fair Locations & Dates (Multi-City Editions)
                    </h3>
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-indigo-100 text-indigo-700">
                      {locations.length} {locations.length === 1 ? 'Location' : 'Locations'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage all job fair cities. Specify confirmed dates for scheduled venues, or mark pending venues as &quot;Coming Soon&quot;. Students can choose their preferred city at registration.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddLocationModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  <Plus size={15} /> Add Another City / Venue
                </button>
              </div>

              {/* Locations List */}
              <div className="grid grid-cols-1 gap-3">
                {locations.map((loc, idx) => (
                  <div key={loc.id || idx}>
                    {editingLocationId === loc.id && editLocationForm ? (
                      /* Inline Edit Form Card */
                      <div className="p-5 rounded-2xl bg-sky-50/90 border-2 border-[#0077B6] space-y-4 shadow-md transition-all animate-in fade-in">
                        <div className="flex items-center justify-between border-b border-sky-200 pb-2.5">
                          <span className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-[#0077B6] text-white">
                              <Edit2 size={14} />
                            </div>
                            <span>Edit {loc.city} City & Venue Details</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleCancelEditLocation}
                            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200/50 transition-colors cursor-pointer"
                            title="Cancel Edit"
                          >
                            <X size={16} />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                              City / District *
                            </label>
                            <input
                              type="text"
                              value={editLocationForm.city}
                              onChange={(e) =>
                                setEditLocationForm({ ...editLocationForm, city: e.target.value })
                              }
                              className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                              placeholder="e.g. Chennai, Coimbatore"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                              Campus / Venue Name *
                            </label>
                            <input
                              type="text"
                              value={editLocationForm.venue}
                              onChange={(e) =>
                                setEditLocationForm({ ...editLocationForm, venue: e.target.value })
                              }
                              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                              placeholder="e.g. Dr. M.G.R. Educational and Research Institute"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                              Date Status
                            </label>
                            <select
                              value={editLocationForm.isComingSoon ? 'coming_soon' : 'confirmed'}
                              onChange={(e) => {
                                const isSoon = e.target.value === 'coming_soon';
                                setEditLocationForm({
                                  ...editLocationForm,
                                  isComingSoon: isSoon,
                                  status: isSoon ? 'coming_soon' : 'confirmed',
                                  eventDate: isSoon
                                    ? 'Coming Soon'
                                    : editLocationForm.eventDate === 'Coming Soon'
                                    ? '12 December 2026'
                                    : editLocationForm.eventDate,
                                });
                              }}
                              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                            >
                              <option value="confirmed">Confirmed Date</option>
                              <option value="coming_soon">Date Pending (Coming Soon)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                              {editLocationForm.isComingSoon ? 'Display Status' : 'Event Date *'}
                            </label>
                            <input
                              type="text"
                              disabled={editLocationForm.isComingSoon}
                              value={
                                editLocationForm.isComingSoon
                                  ? 'Coming Soon / To Be Announced'
                                  : editLocationForm.eventDate
                              }
                              onChange={(e) =>
                                setEditLocationForm({ ...editLocationForm, eventDate: e.target.value })
                              }
                              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0077B6] disabled:bg-slate-100 disabled:text-slate-500"
                              placeholder="e.g. 12 December 2026"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                              Tag Prefix Code
                            </label>
                            <input
                              type="text"
                              value={editLocationForm.tagCode}
                              onChange={(e) =>
                                setEditLocationForm({
                                  ...editLocationForm,
                                  tagCode: e.target.value.toUpperCase(),
                                })
                              }
                              className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                              placeholder="e.g. MGR, CBE"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                              Registration Fee (₹)
                            </label>
                            <input
                              type="number"
                              value={editLocationForm.feeAmount}
                              onChange={(e) =>
                                setEditLocationForm({
                                  ...editLocationForm,
                                  feeAmount: Number(e.target.value),
                                })
                              }
                              className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0077B6]"
                              placeholder="99"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-sky-200">
                          <button
                            type="button"
                            onClick={handleCancelEditLocation}
                            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/60 rounded-xl cursor-pointer transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveEditLocation}
                            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-[#0077B6] hover:bg-[#0096C7] text-white rounded-xl shadow-md cursor-pointer transition-all active:scale-95"
                          >
                            <Check size={14} /> Update Location
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Display Location Row */
                      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-indigo-300 transition-colors">
                        <div className="flex items-start gap-3">
                          <div
                            className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                              loc.isComingSoon ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            <Building2 size={18} />
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-slate-900 text-sm">{loc.city}</span>
                              <span
                                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                  loc.isComingSoon
                                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                }`}
                              >
                                {loc.isComingSoon ? '⏳ Coming Soon (Date TBA)' : '✅ Confirmed Date'}
                              </span>
                              <span className="text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                                Tag: {loc.tagCode}
                              </span>
                              <span className="text-[10px] font-bold text-slate-600 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                                ₹{loc.feeAmount || 99}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 font-medium">
                              📍 <strong>Venue:</strong> {loc.venue}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-slate-500 pt-0.5">
                              <Calendar size={13} className="text-[#0077B6]" />
                              <span>Event Date:</span>
                              {loc.isComingSoon ? (
                                <span className="font-bold text-amber-600 italic">Coming Soon / To Be Announced</span>
                              ) : (
                                <input
                                  type="text"
                                  value={loc.eventDate}
                                  onChange={(e) => handleUpdateLocationDate(loc.id, e.target.value)}
                                  className="px-2 py-0.5 text-xs font-bold border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  placeholder="e.g. 12 December 2026"
                                />
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                          {/* Edit Location Button */}
                          <button
                            type="button"
                            onClick={() => handleStartEditLocation(loc)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100 hover:border-sky-400 transition-all cursor-pointer shadow-xs active:scale-95"
                            title="Edit City, Venue & Details"
                          >
                            <Edit2 size={13} />
                            <span>Edit</span>
                          </button>

                          {/* Quick Toggle Status Button */}
                          <button
                            type="button"
                            onClick={() => handleToggleComingSoon(loc.id)}
                            className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                              loc.isComingSoon
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
                            }`}
                          >
                            {loc.isComingSoon ? 'Set Confirmed Date' : 'Mark as Coming Soon'}
                          </button>

                          {/* Delete Location Button */}
                          <button
                            type="button"
                            onClick={() => handleDeleteLocation(loc.id)}
                            disabled={locations.length <= 1}
                            title={locations.length <= 1 ? 'Minimum 1 location required' : 'Remove location'}
                            className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Add Location Modal / Inline Card */}
              {showAddLocationModal && (
                <div className="p-4 rounded-2xl bg-indigo-50 border-2 border-indigo-300 space-y-3 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-indigo-950 text-sm flex items-center gap-1.5">
                      <Plus size={16} className="text-indigo-600" /> Add New Job Fair City & Venue
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddLocationModal(false)}
                      className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                        City / District *
                      </label>
                      <input
                        type="text"
                        value={newLocationForm.city}
                        onChange={(e) => setNewLocationForm({ ...newLocationForm, city: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="e.g. Coimbatore, Madurai, Bangalore"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                        Campus / Venue Name
                      </label>
                      <input
                        type="text"
                        value={newLocationForm.venue}
                        onChange={(e) => setNewLocationForm({ ...newLocationForm, venue: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="e.g. Top Engineering College"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                        Date Status
                      </label>
                      <select
                        value={newLocationForm.isComingSoon ? 'coming_soon' : 'confirmed'}
                        onChange={(e) =>
                          setNewLocationForm({
                            ...newLocationForm,
                            isComingSoon: e.target.value === 'coming_soon',
                          })
                        }
                        className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="confirmed">Confirmed Date</option>
                        <option value="coming_soon">Date Pending (Coming Soon)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                        {newLocationForm.isComingSoon ? 'Label Display' : 'Event Date *'}
                      </label>
                      <input
                        type="text"
                        disabled={newLocationForm.isComingSoon}
                        value={newLocationForm.isComingSoon ? 'Coming Soon' : newLocationForm.eventDate}
                        onChange={(e) => setNewLocationForm({ ...newLocationForm, eventDate: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
                        placeholder="e.g. 15 January 2027"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddLocationModal(false)}
                      className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200/60 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddLocation}
                      className="px-4 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow cursor-pointer"
                    >
                      Save Location
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Featured Sectors & Domains
              </label>
              <textarea
                rows={3}
                value={popupForm.domains}
                onChange={(e) => setPopupForm({ ...popupForm, domains: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0077B6]/20 focus:border-[#0077B6]"
                placeholder="IT & Software, Engineering & Manufacturing..."
              />
            </div>

            {/* Poster & Preview Section */}
            <div className="pt-4 border-t border-slate-100">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-2">
                <Eye size={16} className="text-[#0077B6]" />
                Live Poster & Visual Preview
              </label>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 p-6 rounded-2xl border border-slate-200">
                {/* Poster Image */}
                <div className="flex flex-col items-center">
                  <div className="relative w-full max-w-[240px] aspect-[1/1] rounded-2xl overflow-hidden shadow-lg border-2 border-white bg-slate-900">
                    {popupForm.posterImageUrl ? (
                      <img
                        src={popupForm.posterImageUrl}
                        alt="Job Fair Poster"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800 text-slate-400 p-4 text-center">
                        <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mb-2" />
                        <span className="text-[11px] font-medium">Loading poster...</span>
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 mt-2 font-medium">
                    Official Event Poster
                  </span>
                </div>

                {/* Live Card Preview */}
                <div className="md:col-span-2 flex flex-col justify-center space-y-4">
                  <div className="bg-gradient-to-br from-[#0B0B14] to-[#161B26] p-6 rounded-2xl text-white shadow-xl border border-white/10 relative overflow-hidden">
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      {locations.some((l) => l.isComingSoon) && (
                        <span className="bg-rose-500 text-white text-[10px] font-black tracking-wider px-2 py-0.5 rounded-full uppercase shadow">
                          Coming Soon
                        </span>
                      )}
                      <span className="bg-emerald-500 text-white text-[10px] font-black tracking-wider px-2 py-0.5 rounded-full uppercase shadow">
                        {locations.length} {locations.length === 1 ? 'City' : 'Cities'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sky-400 text-xs font-bold">
                      <Megaphone size={14} /> GOJOBSYNC PRESENTS
                    </div>

                    <h3 className="text-2xl font-black mt-1 tracking-tight text-white">
                      {popupForm.megaJobFairTitle}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {popupForm.megaJobFairSubtitle}
                    </p>

                    {/* Multi-Location Chips in Preview */}
                    <div className="mt-4 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        SCHEDULED EDITIONS & VENUES ({locations.length})
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {locations.map((loc, i) => (
                          <div
                            key={loc.id || i}
                            className="bg-white/10 p-2.5 rounded-xl backdrop-blur-sm border border-white/5 space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white text-xs">{loc.city}</span>
                              <span
                                className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                  loc.isComingSoon
                                    ? 'bg-amber-400/20 text-amber-300'
                                    : 'bg-emerald-400/20 text-emerald-300'
                                }`}
                              >
                                {loc.isComingSoon ? 'Coming Soon' : 'Confirmed'}
                              </span>
                            </div>
                            <span className="text-slate-300 block text-[11px] truncate">
                              📍 {loc.venue}
                            </span>
                            <span className="text-sky-300 block text-[11px] font-semibold">
                              📅 {loc.eventDate}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between pt-3 border-t border-white/10 text-xs">
                      <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                        <Check size={14} /> {popupForm.megaJobFairFee === 0 ? 'Official Entry Pass & Tag ID Included' : 'Full Career Bundle Unlock Included'}
                      </div>
                      <span className="bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-extrabold px-3 py-1.5 rounded-xl shadow">
                        {popupForm.megaJobFairFee === 0 ? 'FREE REGISTRATION' : `₹${popupForm.megaJobFairFee} Only`}
                      </span>
                    </div>

                    {/* Live Registration Action Buttons Preview */}
                    <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Action Buttons Flow Status (Homepage Popup)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div
                          className={`p-2.5 rounded-xl border flex items-center justify-between ${
                            popupForm.megaJobFairJobseekerActive
                              ? 'bg-sky-600/30 border-sky-400/40 text-white'
                              : 'bg-white/5 border-white/10 text-slate-400 opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <User size={14} className="text-sky-300" />
                            <div>
                              <span className="font-extrabold block text-xs">I'm a Jobseeker</span>
                              <span className="text-[10px] text-sky-200">
                                {popupForm.megaJobFairJobseekerActive
                                  ? popupForm.megaJobFairFee === 0
                                    ? 'Free Entry Pass'
                                    : `₹${popupForm.megaJobFairFee} Only`
                                  : 'Flow Closed'}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                              popupForm.megaJobFairJobseekerActive
                                ? 'bg-emerald-500 text-white'
                                : 'bg-rose-500/80 text-white'
                            }`}
                          >
                            {popupForm.megaJobFairJobseekerActive ? 'Active' : 'Closed'}
                          </span>
                        </div>

                        <div
                          className={`p-2.5 rounded-xl border flex items-center justify-between ${
                            popupForm.megaJobFairEmployerActive
                              ? 'bg-amber-600/30 border-amber-400/40 text-white'
                              : 'bg-white/5 border-white/10 text-slate-400 opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-amber-300" />
                            <div>
                              <span className="font-extrabold block text-xs">I'm an Employer</span>
                              <span className="text-[10px] text-amber-200">
                                {popupForm.megaJobFairEmployerActive
                                  ? popupForm.megaJobFairEmployerFee === 0
                                    ? 'Free Booth'
                                    : `Booth ₹${popupForm.megaJobFairEmployerFee}`
                                  : 'Flow Closed'}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                              popupForm.megaJobFairEmployerActive
                                ? 'bg-emerald-500 text-white'
                                : 'bg-rose-500/80 text-white'
                            }`}
                          >
                            {popupForm.megaJobFairEmployerActive ? 'Active' : 'Closed'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Live Running Ticker Banner Preview */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold px-1">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        <Megaphone size={13} className="text-[#0077B6]" /> Live Running Ticker Preview:
                      </span>
                      <span
                        className={
                          popupForm.megaJobFairBannerActive
                            ? 'text-emerald-600 font-bold flex items-center gap-1'
                            : 'text-slate-400 font-medium'
                        }
                      >
                        {popupForm.megaJobFairBannerActive ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            Visible on Website
                          </>
                        ) : (
                          'Hidden (Turned Off)'
                        )}
                      </span>
                    </div>

                    <div
                      className={`overflow-hidden rounded-2xl bg-gradient-to-r from-[#03045E] via-[#0077B6] to-[#023E8A] text-white p-3 shadow-md border border-sky-400/20 transition-all ${
                        popupForm.megaJobFairBannerActive ? 'opacity-100 ring-2 ring-indigo-500/20' : 'opacity-40 grayscale'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                          </span>
                          <span className="bg-white/10 text-amber-300 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-white/20">
                            LIVE EVENT
                          </span>
                        </div>

                        <div className="flex-1 overflow-hidden truncate text-xs font-medium text-white/90">
                          {popupForm.megaJobFairTickerText?.trim() ? (
                            <span className="truncate block font-semibold text-amber-200">
                              {popupForm.megaJobFairTickerText}
                            </span>
                          ) : (
                            <span className="truncate block">
                              🎓 <strong>{popupForm.megaJobFairTitle}</strong> — 500+ Companies • 📅 {popupForm.eventDate} @ {popupForm.megaJobFairVenue} • 🎫 Pass: {popupForm.megaJobFairFee === 0 ? 'FREE' : `₹${popupForm.megaJobFairFee}`} • 📞 Helpline: {popupForm.megaJobFairHelpline}
                            </span>
                          )}
                        </div>

                        <span className="bg-gradient-to-r from-amber-400 to-amber-300 text-slate-950 font-black px-3 py-1 rounded-full shrink-0 text-[11px] shadow-sm">
                          {popupForm.megaJobFairFee === 0 ? 'Register (Free)' : `Register (₹${popupForm.megaJobFairFee})`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="p-6 bg-white rounded-3xl border border-slate-200/80 flex items-center justify-between shadow-sm">
            <span className="text-xs text-slate-500">
              Changes take effect immediately on public homepage visits
            </span>
            <button
              type="submit"
              disabled={savingPopup}
              className="flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-[#0077B6] to-[#0096C7] hover:from-[#023E8A] hover:to-[#0077B6] text-white font-bold rounded-2xl shadow-lg shadow-sky-600/20 transition-all disabled:opacity-70 cursor-pointer"
            >
              {savingPopup ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <Save size={18} />
              )}
              {savingPopup ? 'Saving Changes...' : 'Save & Publish Configuration'}
            </button>
          </div>
        </form>
      )}

      {/* ================= TAB 2: CAREER AD BANNERS ================= */}
      {activeTab === 'ads' && (
        <form onSubmit={handleSaveAd} className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
          <div className="p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Career Page Banner Ad</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Toggle to show or hide the banner on the careers page
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={adForm.isActive}
                  onChange={(e) => setAdForm({ ...adForm, isActive: e.target.checked })}
                />
                <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className={`space-y-6 ${!adForm.isActive ? 'opacity-50 pointer-events-none' : ''}`}>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Main Title Text
                </label>
                <input
                  type="text"
                  value={adForm.title}
                  onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                  placeholder="e.g. Try Mock AI Interview for just ₹49"
                  required
                />
                <p className="text-xs text-slate-500 mt-2">The large, bold text on the ad banner.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Sub Text</label>
                  <input
                    type="text"
                    value={adForm.subText}
                    onChange={(e) => setAdForm({ ...adForm, subText: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                    placeholder="e.g. Get Noticed Instantly"
                  />
                  <p className="text-xs text-slate-500 mt-2">The smaller text next to the badge.</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Badge Text
                  </label>
                  <input
                    type="text"
                    value={adForm.badgeText}
                    onChange={(e) => setAdForm({ ...adForm, badgeText: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                    placeholder="e.g. LIMITED OFFER"
                  />
                  <p className="text-xs text-slate-500 mt-2">The highlighted badge text.</p>
                </div>
              </div>

              {/* Live Preview */}
              <div className="mt-8">
                <label className="block text-sm font-semibold text-slate-700 mb-3">Live Preview</label>
                <div
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(14, 165, 233, 0.1), rgba(0, 119, 182, 0.2))',
                    border: '1px solid rgba(14, 165, 233, 0.3)',
                    borderRadius: 24,
                    padding: '2rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '1.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #0ea5e9, #0077B6)',
                        width: 60,
                        height: 60,
                        borderRadius: 16,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Megaphone size={30} color="white" />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span
                          style={{
                            background: '#f59e0b',
                            color: 'white',
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 10,
                            textTransform: 'uppercase',
                          }}
                        >
                          {adForm.badgeText || 'BADGE'}
                        </span>
                        <span style={{ color: '#475569', fontSize: '0.9rem', fontWeight: 600 }}>
                          {adForm.subText || 'Subtext here'}
                        </span>
                      </div>
                      <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                        {adForm.title || 'Main Title Here'}
                      </h3>
                    </div>
                  </div>
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #0ea5e9, #0077B6)',
                      color: 'white',
                      borderRadius: 12,
                      padding: '0.75rem 1.5rem',
                      fontWeight: 700,
                      fontSize: '1rem',
                    }}
                  >
                    View Package &gt;
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* HERO AD SECTION */}
          <div className="p-6 md:p-8 space-y-6 border-t border-slate-100 bg-blue-50/30">
            <div className="flex items-center justify-between border-b border-blue-100 pb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Floating Hero Ad Popup</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Configure the small floating ad next to "Your Dream Career"
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={adForm.heroIsActive}
                  onChange={(e) => setAdForm({ ...adForm, heroIsActive: e.target.checked })}
                />
                <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className={`space-y-6 ${!adForm.heroIsActive ? 'opacity-50 pointer-events-none' : ''}`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Hero Title</label>
                  <input
                    type="text"
                    value={adForm.heroTitle}
                    onChange={(e) => setAdForm({ ...adForm, heroTitle: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-white"
                    placeholder="e.g. Mock AI"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Hero Subtext</label>
                  <input
                    type="text"
                    value={adForm.heroSubText}
                    onChange={(e) => setAdForm({ ...adForm, heroSubText: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-white"
                    placeholder="e.g. ₹49 Only"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={savingAd}
              className="flex items-center gap-2 px-6 py-3 bg-[#03045E] hover:bg-blue-900 text-white font-semibold rounded-xl transition-colors disabled:opacity-70 cursor-pointer"
            >
              {savingAd ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <Save size={20} />
              )}
              {savingAd ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
