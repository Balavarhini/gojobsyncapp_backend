'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { COUNTRIES } from '@/lib/countries';
import { State, City } from 'country-state-city';
import { INDUSTRIES } from '@/lib/constants';
import { validateEmail } from '@/lib/emailValidator';
import {
  Building2,
  MapPin,
  Calendar,
  Users,
  CheckCircle,
  Briefcase,
  ArrowRight,
  ArrowLeft,
  Mail,
  Lock,
  Phone,
  Plus,
  Trash2,
  ShieldCheck,
  Check,
  Eye,
  EyeOff,
  Star,
  Award,
  Zap,
} from 'lucide-react';

const SearchableSelect = ({ options, value, onChange, placeholder, disabled = false, required = false }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt: any) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );
  const selectedOption = options.find((opt: any) => opt.value === value);

  return (
    <div className="relative" ref={dropdownRef}>
      <div
        className={`w-full px-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm flex justify-between items-center cursor-pointer transition-colors text-slate-900 dark:text-[#F8FAFC] shadow-sm ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-[#0077B6] dark:hover:border-sky-400'
        } ${!selectedOption && required ? 'text-slate-400' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className={selectedOption ? 'text-slate-900 dark:text-[#F8FAFC] font-medium' : 'text-slate-400'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </div>
      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
          <div className="sticky top-0 p-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
            <input
              type="text"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 text-slate-900 dark:text-white placeholder-slate-400"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          {filteredOptions.length > 0 ? (
            filteredOptions.map((opt: any) => (
              <div
                key={opt.value}
                className={`px-4 py-2.5 text-sm cursor-pointer hover:bg-sky-50 dark:hover:bg-sky-500/20 hover:text-[#0077B6] dark:hover:text-sky-300 text-slate-700 dark:text-slate-200 ${
                  opt.value === value ? 'bg-sky-50 dark:bg-sky-500/30 text-[#0077B6] dark:text-sky-200 font-semibold' : ''
                }`}
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                  setSearch('');
                }}
              >
                {opt.label}
              </div>
            ))
          ) : (
            <div className="px-4 py-3 text-xs text-slate-400 text-center">No options found</div>
          )}
        </div>
      )}
    </div>
  );
};

interface Representative {
  name: string;
  designation: string;
  gender: string;
}

interface JobRole {
  role: string;
  count: number;
  salaryPackage: string;
}

const DOMAIN_OPTIONS = [
  'IT & Software Development',
  'Engineering & Manufacturing',
  'Automobile & Core Engineering',
  'Sales, Business Dev & Marketing',
  'Banking, Finance & Accounts',
  'HR, Talent Acquisition & Admin',
  'BPO, Operations & Customer Support',
  'Healthcare & Pharmaceuticals',
  'Retail, FMCG & Logistics',
];

const TIERS = [
  {
    id: '2_rep',
    reps: 2,
    baseFee: 499,
    gst: 89.82,
    total: 588.82,
    popular: true,
    title: 'Standard Booth',
    subtitle: 'Ideal for 2 Company Representatives',
    perks: [
      '2 Representatives Entry Passes',
      'Dedicated Interview Booth & Stall Table',
      '🎉 2 FREE Job Postings on GoJobSync Portal',
      'Access to 5,000+ Pre-screened Candidates',
      'Official Mega Job Fair Company Badge',
    ],
  },
  {
    id: '3_rep',
    reps: 3,
    baseFee: 999,
    gst: 179.82,
    total: 1178.82,
    popular: false,
    title: 'Executive Booth',
    subtitle: 'Ideal for 3 Company Representatives',
    perks: [
      '3 Representatives Entry Passes',
      'Prime Booth Space & Interview Desks',
      '🎉 2 FREE Job Postings on GoJobSync Portal',
      'Priority Candidate Screening Queue',
      'Dedicated Volunteer & Interview Support',
      'Official Mega Job Fair Company Badge',
    ],
  },
  {
    id: '4_rep',
    reps: 4,
    baseFee: 1499,
    gst: 269.82,
    total: 1768.82,
    popular: false,
    title: 'Corporate Delegation',
    subtitle: 'Ideal for 4 Company Representatives',
    perks: [
      '4 Representatives Entry Passes',
      'Large Prime Corner Booth & VIP Amenities',
      '🎉 2 FREE Job Postings on GoJobSync Portal',
      'Stage Announcement & Brand Spotlight',
      'Direct Candidate Database Export',
      'Dedicated VIP Hospitality & Official Badges',
    ],
  },
];

export default function EmployerJobFairRegisterPage() {
  const router = useRouter();

  // Locations & Config
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [popupConfig, setPopupConfig] = useState<any>(null);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Selected Tier (Defaults to 2_rep Standard Booth)
  const [selectedTier, setSelectedTier] = useState<string>('2_rep');

  // Business Information (Matching screenshot & post-job)
  const [companyName, setCompanyName] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState('IN');
  const [gstNumber, setGstNumber] = useState('');
  const [selectedStateCode, setSelectedStateCode] = useState('TN');
  const [selectedCity, setSelectedCity] = useState('Chennai');
  const [specificAddress, setSpecificAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [natureOfCompany, setNatureOfCompany] = useState('');
  const [customNatureOfCompany, setCustomNatureOfCompany] = useState('');
  const [aboutCompany, setAboutCompany] = useState('');
  const [password, setPassword] = useState('');

  // Hiring Details
  const [totalOpenings, setTotalOpenings] = useState<number>(10);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([
    'IT & Software Development',
  ]);
  const [customDomain, setCustomDomain] = useState('');

  // Dynamic Representatives (Starts with 2 for Standard Booth)
  const [representatives, setRepresentatives] = useState<Representative[]>([
    { name: '', designation: 'HR / Recruiter', gender: 'Male' },
    { name: '', designation: 'Technical Interviewer', gender: 'Male' },
  ]);

  // Job Roles Openings
  const [jobRoles, setJobRoles] = useState<JobRole[]>([
    { role: 'Software Engineer / Developer', count: 5, salaryPackage: '3.5 - 6.0 LPA' },
    { role: 'Business Development Executive', count: 5, salaryPackage: '2.5 - 4.5 LPA' },
  ]);

  // Success State
  const [successData, setSuccessData] = useState<any>(null);

  // Existing Employer Account Detection
  const [loggedInEmployer, setLoggedInEmployer] = useState<any>(null);
  const [existingAccountDetected, setExistingAccountDetected] = useState<any>(null);
  const [checkingAccount, setCheckingAccount] = useState<boolean>(false);

  // Helper: auto-fill employer details
  const populateEmployerDetails = (emp: any) => {
    if (!emp) return;
    if (emp.companyName) setCompanyName(emp.companyName);
    if (emp.email) setWorkEmail(emp.email);
    if (emp.contactPerson) {
      setContactPerson(emp.contactPerson);
      setRepresentatives((prev) => {
        const copy = [...prev];
        if (copy.length > 0) {
          copy[0] = { ...copy[0], name: emp.contactPerson };
        }
        return copy;
      });
    }
    if (emp.contactPhone) {
      const cleaned = emp.contactPhone.replace(/^\+\d+\s*/, '').replace(/\D/g, '');
      setContactPhone(cleaned || emp.contactPhone);
    }
    if (emp.address) setSpecificAddress(emp.address);
    if (emp.gstNumber && emp.gstNumber !== 'NA') setGstNumber(emp.gstNumber);
    if (emp.industry) {
      if ((INDUSTRIES as readonly string[]).includes(emp.industry)) {
        setNatureOfCompany(emp.industry);
        setCustomNatureOfCompany('');
      } else {
        setNatureOfCompany('Other');
        setCustomNatureOfCompany(emp.industry);
      }
    }
    if (emp.about) setAboutCompany(emp.about);
  };

  // Check if employer is already logged in on this browser
  useEffect(() => {
    fetch('/api/employer/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.id) {
          setLoggedInEmployer(data);
          populateEmployerDetails(data);
        }
      })
      .catch(() => {});
  }, []);

  // Check if entered email belongs to an existing employer
  const handleEmailBlur = async () => {
    if (!workEmail || !workEmail.includes('@') || loggedInEmployer) return;
    setCheckingAccount(true);
    try {
      const res = await fetch(
        `/api/employer/jobfair/check-account?email=${encodeURIComponent(workEmail.trim().toLowerCase())}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.exists && data.employer) {
          setExistingAccountDetected(data.employer);
        } else {
          setExistingAccountDetected(null);
        }
      }
    } catch (e) {
      console.error('Account lookup error:', e);
    } finally {
      setCheckingAccount(false);
    }
  };

  const POPUP_CONFIG_CACHE_KEY = 'gjs_popup_config_cache';

  // Load locations and active events with instant local cache
  useEffect(() => {
    // 1. Immediately read synchronously from local cache on mount (0ms latency)
    try {
      const cached = localStorage.getItem(POPUP_CONFIG_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed) {
          setPopupConfig(parsed);
          if (Array.isArray(parsed.locations) && parsed.locations.length > 0) {
            setLocations(parsed.locations);
            setSelectedLocation(parsed.locations[0]);
          }
        }
      }
    } catch {}

    // 2. Fetch fresh config from backend
    fetch('/api/popup-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setPopupConfig(data);
          try {
            localStorage.setItem(POPUP_CONFIG_CACHE_KEY, JSON.stringify(data));
          } catch {}
          let locs: any[] = [];
          if (Array.isArray(data.locations) && data.locations.length > 0) {
            locs = data.locations;
          } else {
            locs = [
              {
                id: 'loc-chennai',
                city: 'Chennai',
                venue: data.megaJobFairVenue || 'Dr. M.G.R. Educational and Research Institute',
                eventDate: data.eventDate || '12 December 2026',
                tagCode: 'MGR',
                status: 'confirmed',
              },
              {
                id: 'loc-coimbatore',
                city: 'Coimbatore',
                venue: 'Top Engineering College Campus',
                eventDate: 'Coming Soon',
                tagCode: 'CBE',
                status: 'coming_soon',
              },
            ];
          }
          setLocations(locs);
          setSelectedLocation(locs[0]);
        }
      })
      .catch(() => {
        // Silently retain cached config if offline or dev server is restarting
      });
  }, []);

  // Synchronize representative slots when tier changes
  const handleTierChange = (tierId: string) => {
    setSelectedTier(tierId);
    const tier = TIERS.find((t) => t.id === tierId) || TIERS[0];
    const targetCount = tier.reps;

    setRepresentatives((prev) => {
      const next = [...prev];
      if (next.length < targetCount) {
        for (let i = next.length; i < targetCount; i++) {
          next.push({
            name: '',
            designation: i === 2 ? 'Senior Talent Partner' : 'Company Lead',
            gender: 'Male',
          });
        }
      } else if (next.length > targetCount) {
        return next.slice(0, targetCount);
      }
      return next;
    });
  };

  const handleRepresentativeChange = (
    index: number,
    field: keyof Representative,
    value: string
  ) => {
    setRepresentatives((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddJobRole = () => {
    setJobRoles((prev) => [
      ...prev,
      { role: '', count: 2, salaryPackage: '3.0 - 5.0 LPA' },
    ]);
  };

  const handleRemoveJobRole = (index: number) => {
    if (jobRoles.length <= 1) return;
    setJobRoles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRoleChange = (index: number, field: keyof JobRole, value: any) => {
    setJobRoles((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const toggleDomain = (domain: string) => {
    setSelectedDomains((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  };

  const addCustomDomain = () => {
    if (!customDomain.trim()) return;
    if (!selectedDomains.includes(customDomain.trim())) {
      setSelectedDomains((prev) => [...prev, customDomain.trim()]);
    }
    setCustomDomain('');
  };

  const handleContactPersonChange = (val: string) => {
    setContactPerson(val);
    setRepresentatives((prev) => {
      const copy = [...prev];
      if (copy.length > 0 && (!copy[0].name || copy[0].name === contactPerson)) {
        copy[0] = { ...copy[0], name: val };
      }
      return copy;
    });
  };

  const isFreeRegistration = popupConfig?.megaJobFairEmployerFee === 0;
  const isEmployerClosed = popupConfig && popupConfig.megaJobFairEmployerActive === false;
  const currentTierObj = TIERS.find((t) => t.id === selectedTier) || TIERS[0];

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEmployerClosed) {
      alert('Online Company & Employer Booth Bookings are currently closed.');
      return;
    }

    if (!companyName.trim()) {
      alert('Please enter your company name');
      return;
    }
    if (!gstNumber.trim()) {
      alert('Please enter your GST / Tax Number');
      return;
    }
    if (!specificAddress.trim()) {
      alert('Please enter your specific office address & PIN');
      return;
    }
    if (!contactPerson.trim()) {
      alert('Please enter the contact person full name');
      return;
    }
    if (!contactPhone.trim()) {
      alert('Please enter your mobile contact number');
      return;
    }
    if (!workEmail.trim()) {
      alert('Please enter your official work email');
      return;
    }
    const emailResult = validateEmail(workEmail);
    if (!emailResult.isValid) {
      alert(emailResult.error || 'Please enter a valid official work email address');
      return;
    }
    const resolvedNature = natureOfCompany === 'Other' ? customNatureOfCompany.trim() : natureOfCompany.trim();
    if (!resolvedNature) {
      alert(natureOfCompany === 'Other' ? 'Please enter the nature of your company' : 'Please select the nature of your company');
      return;
    }
    if (!aboutCompany.trim()) {
      alert('Please provide a brief description about your company');
      return;
    }
    if (!password || password.length < 6) {
      alert('Please choose a secure password with at least 6 characters for your employer portal login.');
      return;
    }

    // Validate representatives
    for (let i = 0; i < representatives.length; i++) {
      if (!representatives[i].name.trim()) {
        alert(`Please enter Representative #${i + 1} Name`);
        return;
      }
    }

    setLoading(true);

    const countryObj = COUNTRIES.find((c) => c.code === selectedCountryCode) || COUNTRIES[0];
    const fullPhone = `${countryObj.dialCode} ${contactPhone.trim()}`;

    const payload = {
      companyName: companyName.trim(),
      companyEmail: workEmail.trim().toLowerCase(),
      workEmail: workEmail.trim().toLowerCase(),
      companyPhone: fullPhone,
      contactNumber: fullPhone,
      companyAddress: specificAddress.trim(),
      specificAddress: specificAddress.trim(),
      country: countryObj.name,
      gstNumber: gstNumber.trim(),
      state: selectedStateCode,
      city: selectedCity,
      contactPerson: contactPerson.trim(),
      natureOfCompany: resolvedNature,
      aboutCompany: aboutCompany.trim(),
      location: `${selectedLocation?.city || selectedCity}, Tamil Nadu`,
      selectedCity: selectedLocation?.city || selectedCity,
      selectedVenue: selectedLocation?.venue || 'Dr. M.G.R. Educational and Research Institute',
      selectedEventDate: selectedLocation?.eventDate || '12 December 2026',
      selectedTagCode: selectedLocation?.tagCode || 'MGR',
      repCount: currentTierObj.reps,
      representatives,
      domain: selectedDomains.join(', '),
      totalOpenings: Number(totalOpenings) || 0,
      jobRoles,
      tier: selectedTier,
      password,
    };

    try {
      // 1. Create Razorpay Order in Backend
      const res = await fetch('/api/employer/jobfair/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const orderData = await res.json();
      if (!res.ok || orderData.error) {
        alert(orderData.error || 'Failed to initiate order. Please try again.');
        setLoading(false);
        return;
      }

      // Free Company Registration Flow (Instant pass, no Razorpay)
      if (orderData.isFree) {
        setSuccessData({
          tagNumber: orderData.tagNumber,
          companyName: orderData.companyName || companyName,
          venue: orderData.venue || selectedLocation?.venue || 'Dr. M.G.R. Educational and Research Institute',
          city: orderData.city || selectedLocation?.city || selectedCity || 'Chennai',
          eventDate: orderData.eventDate || selectedLocation?.eventDate || '12 December 2026',
          representatives: orderData.representatives || representatives,
          invoiceNumber: orderData.invoiceNumber,
          totalAmount: 0,
          freeJobs: 2,
        });
        setLoading(false);
        return;
      }

      // Check if Razorpay SDK loaded
      if (typeof window === 'undefined' || !(window as any).Razorpay) {
        alert('Payment gateway is loading. Please wait a few seconds.');
        setLoading(false);
        return;
      }

      // 2. Open Razorpay Checkout Modal
      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: 'INR',
        name: 'GoJobSync Mega Job Fair',
        description: `Employer Booth Pass (${currentTierObj.reps} Reps) - ${selectedLocation?.city || selectedCity || 'Tamil Nadu'}`,
        order_id: orderData.orderId,
        image: 'https://gojobsync.com/favicon.ico',
        handler: async function (response: any) {
          try {
            // 3. Verify Payment and Generate Company Account + Pass
            const verifyRes = await fetch('/api/employer/jobfair/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...payload,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setSuccessData({
                tagNumber: verifyData.tagNumber,
                companyName,
                venue: selectedLocation?.venue || 'Dr. M.G.R. Educational and Research Institute',
                city: selectedLocation?.city || selectedCity || 'Chennai',
                eventDate: selectedLocation?.eventDate || '12 December 2026',
                representatives,
                invoiceNumber: verifyData.invoiceNumber,
                totalAmount: currentTierObj.total,
                freeJobs: 2,
              });
            } else {
              alert('Payment confirmation error: ' + (verifyData.error || 'Please contact support.'));
            }
          } catch (verifyErr) {
            console.error('Payment verification error:', verifyErr);
            alert('An error occurred while confirming payment. Please contact GoJobSync support.');
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: contactPerson || representatives[0]?.name || companyName,
          email: workEmail,
          contact: contactPhone,
        },
        theme: {
          color: '#0077B6',
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      console.error('Submit error:', err);
      alert('Error connecting to registration service. Please try again.');
      setLoading(false);
    }
  };

  return (
    <main className="font-sans flex flex-col relative overflow-x-hidden bg-[#F8FAFC] dark:bg-[#0B0B14] text-slate-900 dark:text-[#F8FAFC] transition-colors duration-300 min-h-screen">
      {/* Razorpay Script */}
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={() => setRazorpayReady(true)}
      />

      <Navbar />

      {/* Animated background mesh & celestial glow — matching Home page Hero */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div
          className="absolute -top-10 right-0 sm:right-1/4 w-[750px] h-[750px] rounded-full bg-[radial-gradient(circle,rgba(216,180,254,0.18)_0%,rgba(99,102,241,0.12)_35%,transparent_70%)] animate-pulse"
          style={{ animationDuration: '8s' }}
        />
        <div className="absolute top-1/4 -left-32 w-[650px] h-[650px] rounded-full bg-[radial-gradient(circle,rgba(79,70,229,0.10)_0%,transparent_65%)]" />
        <div className="absolute -bottom-40 right-10 w-[550px] h-[550px] rounded-full bg-[radial-gradient(circle,rgba(165,180,252,0.08)_0%,transparent_70%)]" />
        <div
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(255,255,255,0.7) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
      </div>

      <div className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-20 space-y-8">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#0077B6] dark:text-sky-400 hover:underline transition-colors"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-white/10 border border-amber-200 dark:border-white/10 text-xs font-semibold text-amber-700 dark:text-amber-300 shadow-sm">
            <ShieldCheck size={14} />
            Mega Job Fair 2026 Employer Enrollment
          </div>
        </div>

        {/* ================= SUCCESS PASS SCREEN ================= */}
        {successData ? (
          <div className="bg-white dark:bg-[#12121E] rounded-3xl p-8 sm:p-12 border border-emerald-500/30 shadow-2xl space-y-8 text-center animate-in fade-in zoom-in-95 duration-300">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border-2 border-emerald-500/30">
              <CheckCircle size={44} />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 px-3.5 py-1 rounded-full">
                Booth Confirmed • Official Pass Issued
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                Registration Confirmed!
              </h1>
              <p className="text-slate-600 dark:text-slate-300 text-sm max-w-xl mx-auto">
                Welcome to Mega Job Fair 2026! Your company booth is confirmed and your official
                employer credentials have been activated.
              </p>
            </div>

            {/* Official Pass Badge Card */}
            <div className="max-w-xl mx-auto bg-gradient-to-br from-[#03045E] via-[#0077B6] to-[#023E8A] text-white rounded-3xl p-6 sm:p-8 border-2 border-sky-400/40 text-left shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center justify-between border-b border-white/15 pb-4 mb-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-sky-200">
                    Official Company Stall Pass
                  </span>
                  <h3 className="text-2xl font-black text-white">{successData.companyName}</h3>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-sky-200 block">Tag ID</span>
                  <span className="font-mono font-black text-lg text-amber-300 bg-black/30 border border-amber-300/40 px-3 py-1 rounded-xl block">
                    {successData.tagNumber}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-sky-100 mb-6">
                <div>
                  <span className="text-[10px] uppercase text-sky-200 font-bold block mb-1">
                    Event Venue
                  </span>
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <MapPin size={14} className="text-rose-300 shrink-0" />
                    <span>{successData.venue}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] uppercase text-sky-200 font-bold block mb-1">
                    Event Date
                  </span>
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <Calendar size={14} className="text-sky-300 shrink-0" />
                    <span>{successData.eventDate}</span>
                  </div>
                </div>
              </div>

              {/* Representatives */}
              <div className="border-t border-white/15 pt-4 mb-4">
                <span className="text-[10px] uppercase text-sky-200 font-bold block mb-2">
                  Accredited Company Representatives ({successData.representatives.length})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {successData.representatives.map((rep: any, idx: number) => (
                    <div
                      key={idx}
                      className="bg-black/20 border border-white/15 rounded-xl p-2.5 text-xs flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-white block">{rep.name}</span>
                        <span className="text-[11px] text-sky-200">{rep.designation}</span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/20 text-white font-semibold">
                        {rep.gender}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2 Free Jobs Perk Badge */}
              <div className="p-3.5 rounded-2xl bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-white/20 text-emerald-200">
                    <Zap size={18} />
                  </div>
                  <div>
                    <span className="text-xs font-black text-white block">
                      2 FREE Job Postings Unlocked!
                    </span>
                    <span className="text-[11px] text-emerald-100">
                      You can immediately publish 2 active job openings on GoJobSync portal.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <button
                onClick={() => window.print()}
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-800 dark:text-white font-bold text-xs border border-slate-200 dark:border-white/20 transition-all cursor-pointer"
              >
                Print / Save Stall Pass
              </button>

              <button
                onClick={() => router.push('/employer/dashboard')}
                className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#03045E] via-[#0077B6] to-[#0096C7] hover:from-[#023E8A] hover:to-[#0077B6] text-white font-bold text-sm shadow-xl shadow-sky-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <span>Go to Employer Dashboard</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        ) : (
          /* ================= MAIN REGISTRATION FORM ================= */
          <form onSubmit={handleSubmit} className="space-y-8">
            {isEmployerClosed && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-3">
                <span className="text-base">🔒</span>
                <div>
                  <strong className="block text-sm font-bold text-rose-950 dark:text-white">Company Registrations Closed</strong>
                  <span>Online company registrations for Mega Job Fair 2026 are temporarily closed by the organizers. For queries or stall allocation, please contact helpline: <strong>{popupConfig?.megaJobFairHelpline || '9003096078'}</strong>.</span>
                </div>
              </div>
            )}
            {/* Header Hero */}
            <div className="text-center space-y-3 pt-2">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161626] text-[#4F46E5] dark:text-[#A5B4FC] text-xs font-bold tracking-widest uppercase shadow-sm">
                <Building2 size={13} className="text-[#4F46E5] dark:text-[#A5B4FC]" />
                Company Registration & Stall Booking
              </div>
              <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-[#F8FAFC] tracking-tight leading-tight">
                Register Your Company at{' '}
                <span className="bg-gradient-to-r from-[#03045E] via-[#0077B6] to-[#4F46E5] dark:from-white dark:via-[#93C5FD] dark:to-[#A5B4FC] bg-clip-text text-transparent">
                  Mega Job Fair 2026
                </span>
              </h1>
              <p className="text-slate-500 dark:text-[#94A3B8] text-sm sm:text-base max-w-2xl mx-auto font-medium">
                Connect with 5,000+ top engineering, arts, science, and management candidates in a
                single day. Enroll your booth and get 2 Free Job Postings on our portal!
              </p>
            </div>

            {/* ================= STEP 1: SELECT LOCATION ================= */}
            <div className="bg-white dark:bg-[#12121E] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-white/10 shadow-xl shadow-slate-200/40 dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] space-y-4">
              <div className="flex items-center gap-2 text-[#0077B6] dark:text-sky-400 font-extrabold text-xs uppercase tracking-wider">
                <MapPin size={16} />
                <span>Step 1: Choose Your Job Fair Location / Venue</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {locations.map((loc) => {
                  const isSelected = selectedLocation?.id === loc.id;
                  return (
                    <div
                      key={loc.id}
                      onClick={() => setSelectedLocation(loc)}
                      className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                        isSelected
                          ? 'bg-sky-50/80 dark:bg-sky-500/15 border-[#0077B6] dark:border-sky-400 shadow-md shadow-sky-500/15 ring-2 ring-[#0077B6]/20 dark:ring-sky-400/30'
                          : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50/50 dark:hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase tracking-wider text-[#0077B6] dark:text-sky-400">
                          {loc.city} Drive
                        </span>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-[#0077B6] dark:bg-sky-400 text-white dark:text-slate-900 flex items-center justify-center text-xs font-black">
                            <Check size={13} strokeWidth={3} />
                          </span>
                        )}
                      </div>

                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-white text-base">
                          {loc.venue}
                        </h4>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-300 mt-1">
                          <Calendar size={13} className="text-[#0077B6] dark:text-sky-400" />
                          <span>{loc.eventDate}</span>
                        </div>
                      </div>

                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {loc.status === 'confirmed' ? '✓ Venue Confirmed' : '• Coming Soon'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ================= STEP 2: COMPANY INFORMATION & CREDENTIALS ================= */}
            <div className="bg-white dark:bg-[#12121E] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-white/10 shadow-xl shadow-slate-200/40 dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] space-y-6">
              <div className="border-b border-slate-100 dark:border-white/10 pb-4">
                <div className="flex items-center gap-2 text-[#0077B6] dark:text-sky-400 font-extrabold text-xs uppercase tracking-wider mb-1">
                  <Building2 size={16} />
                  <span>Company Information</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  Fill in your business details
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  This information will appear on your employer profile.
                </p>
              </div>

              {/* Logged in employer detection banner */}
              {loggedInEmployer && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-50 via-blue-50/60 to-indigo-50/40 dark:from-sky-950/40 dark:via-blue-950/30 dark:to-indigo-950/30 border border-[#0077B6]/30 dark:border-sky-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in duration-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#03045E] to-[#0077B6] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-md">
                      {loggedInEmployer.companyName?.charAt(0) || 'C'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-extrabold text-slate-900 dark:text-white text-sm">
                          {loggedInEmployer.companyName}
                        </p>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider">
                          ✓ Logged In Account
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 text-xs mt-0.5">
                        Your registered company details ({loggedInEmployer.email}) have been pre-filled. Enter your existing portal password below to confirm your stall booking.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => populateEmployerDetails(loggedInEmployer)}
                    className="px-3 py-1.5 text-xs font-bold bg-[#0077B6] hover:bg-[#03045E] text-white rounded-lg transition-colors whitespace-nowrap shadow-sm self-start sm:self-auto"
                  >
                    Reset to Saved Profile
                  </button>
                </div>
              )}

              <div className="space-y-5">
                {/* Company Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Infosys, TCS, Zoho"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 transition-colors shadow-sm"
                  />
                </div>

                {/* Country and Tax / GST Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Country *
                    </label>
                    <SearchableSelect
                      options={COUNTRIES.map((c) => ({
                        value: c.code,
                        label: `${c.flag} ${c.name}`,
                      }))}
                      value={selectedCountryCode}
                      onChange={(val: string) => {
                        setSelectedCountryCode(val);
                        setSelectedStateCode('');
                        setSelectedCity('');
                      }}
                      placeholder="Select Country"
                      required={true}
                    />
                  </div>
                  <div>
                    {(() => {
                      const countryData =
                        COUNTRIES.find((c) => c.code === selectedCountryCode) || COUNTRIES[0];
                      return (
                        <>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                            {countryData.taxLabel} *
                          </label>
                          <input
                            type="text"
                            placeholder={countryData.taxPlaceholder}
                            required
                            value={gstNumber}
                            onChange={(e) => setGstNumber(e.target.value)}
                            className="w-full px-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 transition-colors shadow-sm"
                          />
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* State / Province and City / District */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      State / Province *
                    </label>
                    <SearchableSelect
                      options={
                        selectedCountryCode
                          ? State.getStatesOfCountry(selectedCountryCode).map((s) => ({
                              value: s.isoCode,
                              label: s.name,
                            }))
                          : []
                      }
                      value={selectedStateCode}
                      onChange={(val: string) => {
                        setSelectedStateCode(val);
                        setSelectedCity('');
                      }}
                      placeholder="Select State"
                      disabled={!selectedCountryCode}
                      required={true}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      City / District *
                    </label>
                    <SearchableSelect
                      options={
                        selectedStateCode
                          ? City.getCitiesOfState(selectedCountryCode, selectedStateCode).map(
                              (c) => ({
                                value: c.name,
                                label: c.name,
                              })
                            )
                          : []
                      }
                      value={selectedCity}
                      onChange={(val: string) => setSelectedCity(val)}
                      placeholder="Select City/District"
                      disabled={!selectedStateCode}
                      required={true}
                    />
                  </div>
                </div>

                {/* Specific Address */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Specific Address *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Street address, PIN"
                    value={specificAddress}
                    onChange={(e) => setSpecificAddress(e.target.value)}
                    className="w-full px-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 transition-colors shadow-sm"
                  />
                </div>

                {/* Contact Person and Contact Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Contact Person *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Full name"
                      value={contactPerson}
                      onChange={(e) => handleContactPersonChange(e.target.value)}
                      className="w-full px-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 transition-colors shadow-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Contact Number *
                    </label>
                    {(() => {
                      const countryData =
                        COUNTRIES.find((c) => c.code === selectedCountryCode) || COUNTRIES[0];
                      const maxLen =
                        { IN: 10, US: 10, GB: 11, AE: 9, AU: 9, SG: 8, CA: 10, MY: 10 }[
                          countryData.code
                        ] || 15;
                      return (
                        <div className="flex w-full border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden focus-within:border-[#0077B6] dark:focus-within:border-sky-400 transition-colors bg-white dark:bg-slate-900 shadow-sm">
                          <div className="flex items-center justify-center px-3 bg-slate-50 dark:bg-slate-800/80 border-r border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium">
                            <span className="mr-1.5 text-base leading-none">{countryData.flag}</span>
                            <span>{countryData.dialCode}</span>
                          </div>
                          <input
                            type="tel"
                            maxLength={maxLen}
                            placeholder="Mobile number"
                            required
                            value={contactPhone}
                            onChange={(e) =>
                              setContactPhone(e.target.value.replace(/\D/g, '').slice(0, maxLen))
                            }
                            className="flex-1 px-3 py-3.5 bg-transparent text-sm focus:outline-none text-slate-900 dark:text-white placeholder-slate-400"
                          />
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Work Email */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Work Email *
                    </label>
                    {checkingAccount && (
                      <span className="text-[11px] text-[#0077B6] dark:text-sky-400 animate-pulse font-medium">
                        Checking account...
                      </span>
                    )}
                  </div>
                  <input
                    type="email"
                    required
                    placeholder="you@company.com"
                    value={workEmail}
                    onChange={(e) => {
                      setWorkEmail(e.target.value);
                      if (existingAccountDetected) setExistingAccountDetected(null);
                    }}
                    onBlur={handleEmailBlur}
                    className="w-full px-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 transition-colors shadow-sm"
                  />

                  {/* Existing account detected notification */}
                  {existingAccountDetected && (
                    <div className="mt-2.5 p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-[#0077B6]/30 dark:border-sky-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs animate-in fade-in duration-200">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle size={16} className="text-[#0077B6] dark:text-sky-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">
                            Existing GoJobSync Account Found ({existingAccountDetected.companyName || 'Registered Employer'})
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            You can register with your existing account! Enter your current portal password below.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => populateEmployerDetails(existingAccountDetected)}
                        className="px-3 py-1.5 text-xs font-bold bg-[#0077B6] hover:bg-[#03045E] text-white rounded-lg transition-colors whitespace-nowrap shadow-sm self-start sm:self-auto shrink-0"
                      >
                        Auto-Fill Company Details
                      </button>
                    </div>
                  )}
                </div>

                {/* Nature of Company */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nature of Company *
                  </label>
                  <select
                    value={natureOfCompany}
                    onChange={(e) => {
                      setNatureOfCompany(e.target.value);
                      if (e.target.value !== 'Other') setCustomNatureOfCompany('');
                    }}
                    required
                    className="w-full px-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-[#F8FAFC] focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 transition-colors appearance-none cursor-pointer shadow-sm"
                    style={{
                      backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E\")",
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 1rem center',
                      backgroundSize: '1.2em',
                    }}
                  >
                    <option value="" disabled className="bg-white dark:bg-slate-900 text-slate-400">
                      Select nature of business
                    </option>
                    {INDUSTRIES.map((ind) => (
                      <option
                        key={ind}
                        value={ind}
                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      >
                        {ind}
                      </option>
                    ))}
                  </select>
                  {natureOfCompany === 'Other' && (
                    <input
                      type="text"
                      value={customNatureOfCompany}
                      onChange={(e) => setCustomNatureOfCompany(e.target.value)}
                      placeholder="Please specify your company's nature of work *"
                      required
                      className="mt-2.5 w-full px-4 py-3.5 bg-white dark:bg-slate-900 border border-blue-300 dark:border-sky-500/60 rounded-xl text-sm text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 transition-colors shadow-sm"
                    />
                  )}
                </div>

                {/* About the Company */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    About the Company *
                  </label>
                  <textarea
                    rows={3}
                    value={aboutCompany}
                    onChange={(e) => setAboutCompany(e.target.value)}
                    placeholder="Briefly describe your company — culture, mission, what you do..."
                    required
                    className="w-full px-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 transition-colors resize-none shadow-sm"
                  />
                </div>

                {/* Portal Login Password */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {loggedInEmployer || existingAccountDetected
                        ? 'Portal Password * (Your existing GoJobSync password)'
                        : 'Portal Password * (For /employer/dashboard login)'}
                    </label>
                    <span className="text-[11px] text-[#0077B6] dark:text-sky-400 font-semibold">
                      {loggedInEmployer || existingAccountDetected
                        ? 'Use your current GoJobSync password'
                        : 'Existing account? Use your same password'}
                    </span>
                  </div>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        loggedInEmployer || existingAccountDetected
                          ? 'Enter your existing portal password'
                          : 'Min 6 characters password'
                      }
                      className="w-full pl-10 pr-10 py-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {loggedInEmployer || existingAccountDetected
                      ? '✓ Your Mega Job Fair stall pass & 2 Free Job Postings will be activated directly in your existing account.'
                      : 'Use this password with your Work Email to log into your employer portal dashboard.'}
                  </p>
                </div>
              </div>
            </div>

            {/* ================= STEP 3: ENROLLMENT FEE TIERS (TRIAL PACK + STANDARD TIERS) ================= */}
            <div className="bg-white dark:bg-[#12121E] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-white/10 shadow-xl shadow-slate-200/40 dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#0077B6] dark:text-sky-400 font-extrabold text-xs uppercase tracking-wider">
                  <Award size={16} />
                  <span>Step 3: Select Company Enrollment Fee & Representative Plan</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-400/10 border border-amber-200 dark:border-amber-400/30 px-3 py-1 rounded-full w-fit font-bold">
                  <Zap size={13} />
                  <span>2 FREE Job Postings included with all packages!</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {TIERS.map((tier) => {
                  const isSelected = selectedTier === tier.id;
                  return (
                    <div
                      key={tier.id}
                      onClick={() => handleTierChange(tier.id)}
                      className={`relative rounded-3xl p-5 sm:p-6 border-2 transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-gradient-to-b from-sky-50 via-white to-sky-50/40 dark:from-sky-950/60 dark:to-slate-900 border-[#0077B6] dark:border-sky-400 shadow-xl shadow-sky-500/20 ring-2 ring-[#0077B6]/20 dark:ring-sky-400/40'
                          : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25 hover:shadow-md'
                      }`}
                    >
                      {tier.popular && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-[10px] uppercase tracking-wider px-3 py-0.5 rounded-full shadow-md">
                          Most Popular
                        </div>
                      )}

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">
                              {tier.title}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {tier.subtitle}
                            </p>
                          </div>
                          <div
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-[#0077B6] dark:bg-sky-400 border-[#0077B6] dark:border-sky-400 text-white dark:text-slate-900'
                                : 'border-slate-300 dark:border-white/30'
                            }`}
                          >
                            {isSelected && <Check size={14} strokeWidth={3} />}
                          </div>
                        </div>

                        {/* Price Display */}
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-1">
                          <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-black text-slate-900 dark:text-white">
                              {isFreeRegistration ? 'FREE' : `₹${tier.baseFee}`}
                            </span>
                            {isFreeRegistration ? (
                              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                (No Payment Required)
                              </span>
                            ) : tier.gst > 0 ? (
                              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                + 18% GST
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                (Testing Fee)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                            Total: {isFreeRegistration ? 'FREE (₹0)' : `₹${tier.total.toFixed(2)}`} ({tier.reps} Rep{tier.reps > 1 ? 's' : ''} Allowed)
                          </div>
                        </div>

                        {/* Perks */}
                        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                          {tier.perks.map((perk, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle
                                size={14}
                                className="text-[#0077B6] dark:text-sky-400 shrink-0 mt-0.5"
                              />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-5 mt-4 border-t border-slate-100 dark:border-white/10 text-center">
                        <span
                          className={`text-xs font-bold block ${
                            isSelected
                              ? 'text-[#0077B6] dark:text-sky-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {isSelected ? '✓ Selected Plan' : 'Click to Select'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ================= STEP 4: REPRESENTATIVE DETAILS (DYNAMIC AS PER TIER) ================= */}
            <div className="bg-white dark:bg-[#12121E] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-white/10 shadow-xl shadow-slate-200/40 dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#0077B6] dark:text-sky-400 font-extrabold text-xs uppercase tracking-wider">
                  <Users size={16} />
                  <span>
                    Step 4: Representative Details ({representatives.length} Representatives)
                  </span>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                  Accredited for Official Stall Badges
                </span>
              </div>

              <div className="space-y-4">
                {representatives.map((rep, index) => (
                  <div
                    key={index}
                    className="p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-white/10 pb-2.5">
                      <span className="text-xs font-black uppercase text-amber-600 dark:text-amber-400">
                        Representative #{index + 1}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Official MJF Delegate
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={rep.name}
                          onChange={(e) =>
                            handleRepresentativeChange(index, 'name', e.target.value)
                          }
                          placeholder="e.g. Ramesh Kumar"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 shadow-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Designation *
                        </label>
                        <input
                          type="text"
                          required
                          value={rep.designation}
                          onChange={(e) =>
                            handleRepresentativeChange(index, 'designation', e.target.value)
                          }
                          placeholder="e.g. HR Manager / Tech Lead"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 shadow-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Gender *
                        </label>
                        <select
                          value={rep.gender}
                          onChange={(e) =>
                            handleRepresentativeChange(index, 'gender', e.target.value)
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 shadow-sm"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ================= STEP 5: HIRING OPENINGS & DOMAINS ================= */}
            <div className="bg-white dark:bg-[#12121E] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-white/10 shadow-xl shadow-slate-200/40 dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] space-y-6">
              <div className="flex items-center gap-2 text-[#0077B6] dark:text-sky-400 font-extrabold text-xs uppercase tracking-wider">
                <Briefcase size={16} />
                <span>Step 5: Hiring Domains & Job Openings</span>
              </div>

              {/* Domains to Hire in */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Select Which Domains You Are Hiring In *
                </label>
                <div className="flex flex-wrap gap-2">
                  {DOMAIN_OPTIONS.map((domain) => {
                    const isChecked = selectedDomains.includes(domain);
                    return (
                      <button
                        type="button"
                        key={domain}
                        onClick={() => toggleDomain(domain)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-gradient-to-r from-[#03045E] to-[#0077B6] text-white shadow-md shadow-sky-600/20'
                            : 'bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10'
                        }`}
                      >
                        {isChecked && '✓ '}
                        {domain}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Domain Input */}
                <div className="flex items-center gap-2 mt-3 max-w-md">
                  <input
                    type="text"
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                    placeholder="Add other domain (e.g. AI / ML)..."
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={addCustomDomain}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-xs font-bold text-slate-800 dark:text-white transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Total Openings */}
              <div className="max-w-xs">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Total Estimated Number of Openings *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={totalOpenings}
                  onChange={(e) => setTotalOpenings(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 shadow-sm"
                />
              </div>

              {/* Specific Job Roles List */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Specify Job Roles, Openings Count & CTC Package
                  </label>
                  <button
                    type="button"
                    onClick={handleAddJobRole}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0077B6] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>+ Add Another Role</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {jobRoles.map((role, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-5">
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">
                          Role Title / Designation
                        </label>
                        <input
                          type="text"
                          required
                          value={role.role}
                          onChange={(e) => handleRoleChange(idx, 'role', e.target.value)}
                          placeholder="e.g. Full Stack Developer"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 shadow-sm"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">
                          Vacancies
                        </label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={role.count}
                          onChange={(e) =>
                            handleRoleChange(idx, 'count', parseInt(e.target.value) || 1)
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 shadow-sm"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">
                          Salary Package / CTC
                        </label>
                        <input
                          type="text"
                          required
                          value={role.salaryPackage}
                          onChange={(e) =>
                            handleRoleChange(idx, 'salaryPackage', e.target.value)
                          }
                          placeholder="e.g. 3.5 - 5.0 LPA"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0077B6] dark:focus:border-sky-400 shadow-sm"
                        />
                      </div>

                      <div className="sm:col-span-1 flex items-center justify-end sm:justify-center pt-2 sm:pt-4">
                        {jobRoles.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveJobRole(idx)}
                            className="p-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ================= STEP 6: ORDER SUMMARY & PAYMENT ================= */}
            <div className="bg-gradient-to-br from-white via-sky-50/50 to-indigo-50/30 dark:from-slate-900 dark:to-sky-950/80 rounded-3xl p-6 sm:p-8 border-2 border-[#0077B6]/30 dark:border-sky-500/30 shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-4">
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    Enrollment Fee Summary
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Location: <strong>{selectedLocation?.city || selectedCity || 'Chennai'}</strong>{' '}
                    • Venue:{' '}
                    <strong>{selectedLocation?.venue || 'Dr. M.G.R. University'}</strong>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold block">
                    Selected Tier
                  </span>
                  <span className="text-sm font-black text-[#0077B6] dark:text-sky-400">
                    {currentTierObj.reps} Representative{currentTierObj.reps > 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center justify-between py-1">
                  <span>Company Enrollment Fee ({currentTierObj.reps} Rep{currentTierObj.reps > 1 ? 's' : ''} Allowed)</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {isFreeRegistration ? <span className="text-emerald-600 dark:text-emerald-400 font-black">FREE (₹0)</span> : `₹${currentTierObj.baseFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span>Goods & Services Tax (18% GST)</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {isFreeRegistration ? '₹0.00' : `₹${currentTierObj.gst.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-t border-slate-200/80 dark:border-white/10 text-base font-black text-slate-900 dark:text-white">
                  <span>Total Amount Payable</span>
                  <span className="text-emerald-600 dark:text-emerald-400 text-xl font-black">
                    {isFreeRegistration ? 'FREE' : `₹${currentTierObj.total.toFixed(2)}`}
                  </span>
                </div>
              </div>

              {/* Free Jobs Guarantee Callout */}
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 shrink-0">
                  <CheckCircle size={20} />
                </div>
                <div className="text-xs">
                  <strong className="text-emerald-950 dark:text-white block font-bold">
                    Includes 2 Free Job Postings on GoJobSync!
                  </strong>
                  <span className="text-emerald-800 dark:text-emerald-200/90 text-[11px]">
                    2 job posting credits will be loaded directly into your employer dashboard at no extra charge.
                  </span>
                </div>
              </div>

              {/* Submit & Pay Button */}
              <button
                type="submit"
                disabled={loading || isEmployerClosed}
                className={`w-full py-4 rounded-2xl text-white font-extrabold text-sm sm:text-base shadow-xl transition-all flex items-center justify-center gap-2 active:scale-98 ${
                  isEmployerClosed
                    ? 'bg-slate-400 cursor-not-allowed opacity-80'
                    : 'bg-gradient-to-r from-[#03045E] via-[#0077B6] to-[#0096C7] hover:from-[#023E8A] hover:to-[#0077B6] shadow-sky-600/30 cursor-pointer disabled:opacity-60'
                }`}
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                    <span>Processing Registration...</span>
                  </>
                ) : isEmployerClosed ? (
                  <span>🔒 Company Registrations Closed</span>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    <span>
                      {isFreeRegistration
                        ? 'Complete Free Company Registration (Instant Stall Pass)'
                        : `Pay ₹${currentTierObj.total.toFixed(2)} & Generate Company Stall Pass`}
                    </span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                <span>{isFreeRegistration ? '🎉 Instant Booth Pass Issued' : '🔒 256-bit Encrypted Checkout'}</span>
                <span>•</span>
                <span>{isFreeRegistration ? '2 Free Job Postings Unlocked' : 'UPI, Cards & NetBanking'}</span>
                <span>•</span>
                <span>{isFreeRegistration ? 'Official Company Stall Badge' : 'Instant GST Invoice Generated'}</span>
              </div>
            </div>
          </form>
        )}
      </div>

      <Footer />
    </main>
  );
}
