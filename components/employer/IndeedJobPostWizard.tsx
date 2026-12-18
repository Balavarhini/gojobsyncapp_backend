'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  ChevronRight,
  ChevronLeft,
  Briefcase,
  MapPin,
  IndianRupee,
  Eye,
  Edit2,
  AlertCircle,
  HelpCircle,
  Building2,
  Calendar,
  Users,
  Clock,
  ShieldCheck,
  Plus,
  Minus,
  CheckCircle2,
  ArrowRight,
  Loader2,
  MessageSquare,
  Globe,
  ExternalLink,
  Zap,
  Trash2
} from 'lucide-react';
import { Country, State, City } from 'country-state-city';
import { parseJobApplyInfo, isValidHttpUrl } from '@/lib/jobApplyUtils';
import {
  EXPERIENCE_LEVELS,
  JOB_DOMAINS,
  DEPARTMENT_ROLES,
  DOMAIN_SKILLS_MAP
} from '@/lib/constants';

const FIELDS = JOB_DOMAINS;

// Pre-defined Indeed-style benefits
const INDEED_BENEFITS = [
  'Flexible schedule',
  'Food provided / Cafeteria',
  'Health insurance',
  'Provident Fund (PF)',
  'Cell phone reimbursement',
  'Paid sick time',
  'Paid time off (PTO)',
  'Commuter assistance / Cab',
  'Work from home allowance',
  'Performance bonus',
  'Life insurance',
  'Internet reimbursement'
];

// Indeed-style job types
const JOB_TYPES = [
  { id: 'full-time', label: 'Full-time' },
  { id: 'part-time', label: 'Part-time' },
  { id: 'permanent', label: 'Permanent' },
  { id: 'fresher', label: 'Fresher' },
  { id: 'contract', label: 'Contractual / Temporary' },
  { id: 'internship', label: 'Internship' }
];

// Hiring timelines
const HIRING_TIMELINES = [
  '1 to 3 days (Urgent)',
  '1 to 2 weeks',
  '2 to 4 weeks',
  'More than 4 weeks'
];

interface IndeedJobPostWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (jobData: any, isDraft: boolean) => Promise<void>;
  posting: boolean;
  postError?: string | null;
  activePlan?: any;
  companyName?: string;
  initialData?: any;
  onDeleteDraft?: (draftId: string) => Promise<void> | void;
}

export default function IndeedJobPostWizard({
  isOpen,
  onClose,
  onSubmit,
  posting,
  postError,
  activePlan,
  companyName = 'Your Company',
  initialData,
  onDeleteDraft
}: IndeedJobPostWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Auto-Draft tracking & status
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(initialData?.id || null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [isDiscarding, setIsDiscarding] = useState(false);

  // Form State
  const [title, setTitle] = useState(initialData?.title || '');
  const [workplaceType, setWorkplaceType] = useState(initialData?.workMode || 'In person'); // 'In person' | 'Fully remote' | 'Hybrid'
  const [remoteResideRequired, setRemoteResideRequired] = useState<'yes' | 'no'>('no');
  const [remoteResideLocation, setRemoteResideLocation] = useState('');

  // Location
  const [locCountry, setLocCountry] = useState(initialData?.locCountry || 'IN');
  const [locState, setLocState] = useState(initialData?.locState || 'TN');
  const [locDistrict, setLocDistrict] = useState(initialData?.locDistrict || '');
  const [locCity, setLocCity] = useState(initialData?.locCity || '');

  // Field / Domain
  const [field, setField] = useState(initialData?.field || 'Technology');
  const [role, setRole] = useState(initialData?.role || '');

  // Hiring details
  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>(
    initialData?.jobType ? [initialData.jobType] : ['full-time']
  );
  const [hiringTimeline, setHiringTimeline] = useState(initialData?.hiringTimeline || '1 to 2 weeks');
  const [openings, setOpenings] = useState<number>(initialData?.openings || 1);
  const [experience, setExperience] = useState(initialData?.experience || 'Fresher (0 years)');

  // Pay & Benefits
  const [showPayBy, setShowPayBy] = useState<'range' | 'starting' | 'exact' | 'negotiable'>('range');
  const [negotiableLabel, setNegotiableLabel] = useState<string>('Discuss in interview');
  const [minPay, setMinPay] = useState(initialData?.minPay ? String(initialData.minPay) : '');
  const [maxPay, setMaxPay] = useState(initialData?.maxPay ? String(initialData.maxPay) : '');
  const [payRate, setPayRate] = useState<'per year' | 'per month'>('per year');
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>(
    Array.isArray(initialData?.benefits) ? initialData.benefits : []
  );

  // Description
  const [aboutJob, setAboutJob] = useState(initialData?.aboutJob || '');
  const [responsibilities, setResponsibilities] = useState(initialData?.responsibilities || '');
  const [requirements, setRequirements] = useState(initialData?.requirements || '');
  const [skills, setSkills] = useState(
    Array.isArray(initialData?.skills) ? initialData.skills.join(', ') : (initialData?.skills || '')
  );
  const [skillInput, setSkillInput] = useState('');

  // Pre-Screening Qualifications
  const [minEducation, setMinEducation] = useState(initialData?.minEducation || "Bachelor's degree");
  const [requireResume, setRequireResume] = useState(true);
  const [applicationEmail, setApplicationEmail] = useState(initialData?.hrEmail || '');
  const [hrPhone, setHrPhone] = useState(initialData?.hrPhone || '');

  // Application Method (GoJobSync 1-Click vs Company Website External Apply)
  const [applyMethod, setApplyMethod] = useState<'internal' | 'external'>(initialData?.applyMethod || 'internal');
  const [externalApplyUrl, setExternalApplyUrl] = useState<string>(initialData?.externalApplyUrl || '');

  // Reset form to clean fresh state
  const resetForm = React.useCallback(() => {
    setStep(1);
    setValidationError(null);
    setCurrentDraftId(null);
    setAutoSaveStatus('idle');
    setLastSavedTime(null);
    setIsDiscarding(false);

    setTitle('');
    setWorkplaceType('In person');
    setRemoteResideRequired('no');
    setRemoteResideLocation('');
    setLocCountry('IN');
    setLocState('TN');
    setLocDistrict('');
    setLocCity('');
    setField('Technology');
    setRole('');

    setSelectedJobTypes(['full-time']);
    setHiringTimeline('1 to 2 weeks');
    setOpenings(1);
    setExperience('Fresher (0 years)');

    setShowPayBy('range');
    setNegotiableLabel('Discuss in interview');
    setMinPay('');
    setMaxPay('');
    setPayRate('per year');
    setSelectedBenefits([]);

    setAboutJob('');
    setResponsibilities('');
    setRequirements('');
    setSkills('');
    setSkillInput('');

    setMinEducation("Bachelor's degree");
    setRequireResume(true);
    setApplicationEmail('');
    setHrPhone('');
    setApplyMethod('internal');
    setExternalApplyUrl('');
  }, []);

  // Sync initialData when editing an incomplete draft, or reset for fresh job
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setStep(1);
        setValidationError(null);
        setCurrentDraftId(initialData.id || null);
        setTitle(initialData.title || '');
        setField(initialData.field || 'Technology');
        setRole(initialData.role || '');
        setWorkplaceType(initialData.workMode || 'In person');
        setAboutJob(initialData.aboutJob || '');
        setResponsibilities(initialData.responsibilities || '');
        setRequirements(initialData.requirements || '');
        setSkills(Array.isArray(initialData.skills) ? initialData.skills.join(', ') : (initialData.skills || ''));
        setMinPay(initialData.minPay ? String(initialData.minPay) : '');
        setMaxPay(initialData.maxPay ? String(initialData.maxPay) : '');
        setOpenings(initialData.openings || 1);
        setExperience(initialData.experience || 'Fresher (0 years)');
        setSelectedBenefits(Array.isArray(initialData.benefits) ? initialData.benefits : []);
        setApplicationEmail(initialData.hrEmail || '');
        setHrPhone(initialData.hrPhone || '');
        if (initialData.jobType) {
          setSelectedJobTypes([initialData.jobType]);
        } else {
          setSelectedJobTypes(['full-time']);
        }
        if (initialData.hiringTimeline) setHiringTimeline(initialData.hiringTimeline);

        if (initialData.location) {
          if (initialData.location.includes('Remote')) {
            setWorkplaceType('Fully remote');
          } else {
            if (initialData.location.includes('Hybrid')) setWorkplaceType('Hybrid');
            const cleanLoc = initialData.location.replace(/^Hybrid\s*-\s*/i, '');
            const parts = cleanLoc.split(',').map((p: string) => p.trim());
            if (parts[0]) setLocCity(parts[0]);
          }
        }
        if (initialData.description) {
          const applyInfo = parseJobApplyInfo(initialData.description);
          if (applyInfo.isExternal && applyInfo.applyUrl) {
            setApplyMethod('external');
            setExternalApplyUrl(applyInfo.applyUrl);
          }
        }
        if (initialData.applyMethod) setApplyMethod(initialData.applyMethod);
        if (initialData.externalApplyUrl) setExternalApplyUrl(initialData.externalApplyUrl);
        if (initialData.salaryRange) {
          const sr = String(initialData.salaryRange).toLowerCase();
          if (
            sr.includes('interview') ||
            sr.includes('negotiable') ||
            sr.includes('disclose') ||
            sr.includes('standard') ||
            sr.includes('competitive') ||
            sr.includes('best in industry') ||
            sr.includes('not specified')
          ) {
            setShowPayBy('negotiable');
            setNegotiableLabel(initialData.salaryRange);
          }
        }
      } else {
        // Fresh new job post: reset everything!
        resetForm();
      }
    }
  }, [initialData, isOpen, resetForm]);

  // Benefits toggle
  const toggleBenefit = (b: string) => {
    setSelectedBenefits(prev =>
      prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b]
    );
  };

  // Job type toggle
  const toggleJobType = (t: string) => {
    setSelectedJobTypes(prev => {
      if (prev.includes(t)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter(x => x !== t);
      }
      return [...prev, t];
    });
  };

  // Skills array helper
  const skillsArray = skills
    ? skills.split(',').map((s: string) => s.trim()).filter(Boolean)
    : [];

  const addSkill = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!skillsArray.includes(trimmed)) {
      setSkills(skills ? `${skills}, ${trimmed}` : trimmed);
    }
    setSkillInput('');
  };

  const removeSkill = (val: string) => {
    const next = skillsArray.filter((s: string) => s !== val).join(', ');
    setSkills(next);
  };

  // Compile full salary string
  const getCompiledSalary = () => {
    if (showPayBy === 'negotiable') {
      return negotiableLabel || 'Discuss in interview';
    }
    if (showPayBy === 'range') {
      return `₹${minPay} - ₹${maxPay} ${payRate}`;
    }
    if (showPayBy === 'starting') {
      return `Starting at ₹${minPay} ${payRate}`;
    }
    return `₹${minPay} ${payRate}`;
  };

  // Compile full location string
  const getCompiledLocation = () => {
    if (workplaceType === 'Fully remote') {
      if (remoteResideRequired === 'yes' && remoteResideLocation) {
        return `Remote (${remoteResideLocation})`;
      }
      return 'Fully Remote';
    }
    const parts = [locCity, locDistrict, locState, locCountry].filter(Boolean);
    return `${workplaceType === 'Hybrid' ? 'Hybrid - ' : ''}${parts.join(', ')}`;
  };

  // Validation before step transition
  const validateStep = (currentStep: number): boolean => {
    setValidationError(null);
    if (currentStep === 1) {
      if (!title.trim()) {
        setValidationError('Please enter a Job Title to continue.');
        return false;
      }
      if (workplaceType !== 'Fully remote' && !locCity.trim()) {
        setValidationError('Please specify the Job Location / City.');
        return false;
      }
      if (workplaceType === 'Fully remote' && remoteResideRequired === 'yes' && !remoteResideLocation.trim()) {
        setValidationError('Please specify in what location employees must reside.');
        return false;
      }
    }
    if (currentStep === 2) {
      if (selectedJobTypes.length === 0) {
        setValidationError('Please select at least one Job Type.');
        return false;
      }
    }
    if (currentStep === 3) {
      if (showPayBy !== 'negotiable') {
        if (!minPay.trim()) {
          setValidationError('Please specify the pay details or choose "Discuss in interview".');
          return false;
        }
        if (showPayBy === 'range' && !maxPay.trim()) {
          setValidationError('Please specify the maximum pay or choose "Starting at" / "Discuss in interview".');
          return false;
        }
      }
    }
    if (currentStep === 4) {
      if (!aboutJob.trim()) {
        setValidationError('Please provide a brief summary about the job.');
        return false;
      }
    }
    if (currentStep === 5) {
      if (applyMethod === 'external') {
        const cleanUrl = externalApplyUrl.trim();
        if (!cleanUrl) {
          setValidationError('Please enter your company careers or application URL.');
          return false;
        }
        if (!isValidHttpUrl(cleanUrl)) {
          setValidationError('Company URL must be a valid link starting with https:// or http:// (e.g. https://company.com/careers)');
          return false;
        }
      }
    }
    return true;
  };

  // Payload builder
  const buildJobPayload = (isDraft: boolean = false) => {
    const fullDescParts = [
      aboutJob.trim(),
      responsibilities ? `\n\nKey Responsibilities:\n${responsibilities.split('\n').filter(Boolean).map((r: string) => `• ${r}`).join('\n')}` : '',
      requirements ? `\n\nKey Requirements:\n${requirements.split('\n').filter(Boolean).map((r: string) => `• ${r}`).join('\n')}` : '',
      selectedBenefits.length > 0 ? `\n\nBenefits & Perks:\n${selectedBenefits.map(b => `✓ ${b}`).join('\n')}` : '',
      `\n\nHiring Timeline: ${hiringTimeline}`,
      `Work Mode: ${workplaceType}`,
      minEducation ? `Minimum Qualification: ${minEducation}` : '',
      applyMethod === 'external' && externalApplyUrl.trim() ? `\n\n<!-- APPLY_EXTERNAL_URL: ${externalApplyUrl.trim()} -->` : ''
    ].filter(Boolean);

    return {
      id: currentDraftId || initialData?.id || undefined,
      title: title.trim(),
      description: fullDescParts.join('') || (isDraft ? `Draft for ${title.trim()}` : ''),
      aboutJob,
      responsibilities,
      requirements,
      workMode: workplaceType,
      field,
      role: role || title,
      openings,
      jobType: selectedJobTypes[0] || 'full-time',
      experience,
      salaryRange: getCompiledSalary(),
      location: getCompiledLocation(),
      skills,
      benefits: selectedBenefits,
      hrEmail: applicationEmail,
      hrPhone,
      applyMethod,
      externalApplyUrl: applyMethod === 'external' ? externalApplyUrl.trim() : null,
      isDraft,
      status: isDraft ? 'draft' : 'active'
    };
  };

  // Auto-save draft handler
  const autoSaveDraft = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle || trimmedTitle.length < 2) return null;
    try {
      setAutoSaveStatus('saving');
      const payload = buildJobPayload(true);
      const res = await fetch('/api/employer/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.job?.id) {
        setCurrentDraftId(data.job.id);
        setAutoSaveStatus('saved');
        const now = new Date();
        setLastSavedTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        setTimeout(() => {
          setAutoSaveStatus(prev => prev === 'saved' ? 'idle' : prev);
        }, 3000);
        return data.job;
      } else {
        setAutoSaveStatus('idle');
      }
    } catch (err) {
      console.warn('Auto-save failed:', err);
      setAutoSaveStatus('idle');
    }
    return null;
  };

  // Debounced auto-save on typing/updating fields
  useEffect(() => {
    if (!isOpen || !title.trim() || title.trim().length < 3) return;
    const timer = setTimeout(() => {
      autoSaveDraft();
    }, 3000);
    return () => clearTimeout(timer);
  }, [
    title,
    workplaceType,
    locCity,
    field,
    role,
    selectedJobTypes,
    openings,
    experience,
    showPayBy,
    minPay,
    maxPay,
    aboutJob,
    responsibilities,
    requirements,
    skills,
    selectedBenefits,
    applyMethod,
    externalApplyUrl
  ]);

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(prev => Math.min(6, prev + 1));
      if (title.trim()) {
        autoSaveDraft();
      }
    }
  };

  const handleBack = () => {
    setValidationError(null);
    setStep(prev => Math.max(1, prev - 1));
  };

  const handleClose = async () => {
    if (title.trim()) {
      autoSaveDraft().catch(() => { });
    }
    resetForm();
    onClose();
  };

  // Final submit handler
  const handleFinalSubmit = (isDraft: boolean = false) => {
    const payload = buildJobPayload(isDraft);
    onSubmit(payload, isDraft);
    resetForm();
  };

  const STEPS_NAV = [
    { num: 1, label: 'Basics' },
    { num: 2, label: 'Details' },
    { num: 3, label: 'Pay & Perks' },
    { num: 4, label: 'Description' },
    { num: 5, label: 'Criteria' },
    { num: 6, label: 'Review' }
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 md:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">

        {/* Top Header & Step Progress Bar */}
        <div className="p-5 md:px-8 bg-slate-50/90 border-b border-slate-200 shrink-0">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
                  <Briefcase className="w-4 h-4" />
                </span>
                <h2 className="text-base md:text-lg font-bold text-slate-900">
                  Post a Job on GoJobSync
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Guided multi-step posting • Directly reaches active job seekers
              </p>
            </div>

            <div className="flex items-center gap-2">
              {/* Auto-Draft Status Pill */}
              {autoSaveStatus === 'saving' && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs font-semibold animate-pulse">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                  <span>Auto-saving draft...</span>
                </span>
              )}
              {autoSaveStatus === 'saved' && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-semibold">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Draft auto-saved {lastSavedTime ? `(${lastSavedTime})` : ''}</span>
                </span>
              )}
              {autoSaveStatus === 'idle' && (currentDraftId || initialData?.id) && (
                <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
                  <span>Draft active</span>
                </span>
              )}

              {activePlan && (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{activePlan.planName || 'Active Plan'} ({Math.max(0, activePlan.jobsAllowed - activePlan.jobsUsed)} left)</span>
                </div>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition-colors"
                title="Save & Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Stepper Progress Badges */}
          <div className="grid grid-cols-6 gap-2 pt-1">
            {STEPS_NAV.map(s => {
              const isPast = step > s.num;
              const isCurrent = step === s.num;
              return (
                <button
                  type="button"
                  key={s.num}
                  onClick={() => {
                    if (s.num < step || validateStep(step)) {
                      setStep(s.num);
                    }
                  }}
                  className={`text-left group transition-all`}
                >
                  <div className={`h-1.5 rounded-full mb-1.5 transition-colors ${isCurrent ? 'bg-blue-600' : isPast ? 'bg-emerald-500' : 'bg-slate-200'
                    }`} />
                  <span className={`text-[11px] font-semibold block truncate ${isCurrent ? 'text-blue-700 font-bold' : isPast ? 'text-slate-700' : 'text-slate-400'
                    }`}>
                    {s.num}. {s.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Validation Banner (Indeed Image 4) */}
        {validationError && (
          <div className="px-6 py-2.5 bg-red-50 border-b border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Server Post Error Banner */}
        {postError && (
          <div className="px-6 py-2.5 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs font-medium flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{postError}</span>
            </div>
          </div>
        )}

        {/* Step Content Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">

          {/* ================= STEP 1: JOB BASICS ================= */}
          {step === 1 && (
            <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">Add job basics</h3>
                <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md font-medium">
                  Job post in English • India
                </span>
              </div>

              {/* Job Title */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Job title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Software Engineer, Video Editor, HR Recruiter"
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-2xs"
                />
                <p className="text-[11px] text-slate-400 mt-1">A clear title helps qualified candidates discover your post quickly.</p>
              </div>

              {/* Job Location Type (Indeed Image 4 & 5) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Job location type <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'In person', label: 'In person', desc: 'On-site work required' },
                    { id: 'Fully remote', label: 'Fully remote', desc: 'No on-site work required' },
                    { id: 'Hybrid', label: 'Hybrid', desc: 'Both on-site and remote' }
                  ].map(m => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setWorkplaceType(m.id)}
                      className={`p-3.5 rounded-xl border text-left transition-all ${workplaceType === m.id
                          ? 'border-blue-600 bg-blue-50/70 text-blue-900 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                        }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold">{m.label}</span>
                        {workplaceType === m.id && <Check className="w-4 h-4 text-blue-600" />}
                      </div>
                      <span className="text-[10px] text-slate-500 block leading-tight">{m.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Conditional Location Details */}
              {workplaceType === 'Fully remote' ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <label className="block text-xs font-bold text-slate-800">
                    Are employees required to reside in a specific location?
                  </label>
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="resideOption"
                        checked={remoteResideRequired === 'yes'}
                        onChange={() => setRemoteResideRequired('yes')}
                        className="text-blue-600"
                      />
                      <span>Yes</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="resideOption"
                        checked={remoteResideRequired === 'no'}
                        onChange={() => setRemoteResideRequired('no')}
                        className="text-blue-600"
                      />
                      <span>No</span>
                    </label>
                  </div>

                  {remoteResideRequired === 'yes' && (
                    <div className="pt-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        In what location must employees reside? <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={remoteResideLocation}
                        onChange={(e) => setRemoteResideLocation(e.target.value)}
                        placeholder="e.g. Tamil Nadu, Bangalore, Karnataka"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">State *</label>
                    <select
                      value={locState}
                      onChange={(e) => setLocState(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {State.getStatesOfCountry('IN').map(s => (
                        <option key={s.isoCode} value={s.isoCode}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">City / Location *</label>
                    <input
                      type="text"
                      value={locCity}
                      onChange={(e) => setLocCity(e.target.value)}
                      placeholder="e.g. Chennai, Ambattur, Bangalore"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              )}

              {/* Field / Domain */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Field / Department *</label>
                  <select
                    value={field}
                    onChange={(e) => {
                      const val = e.target.value;
                      setField(val);
                      if (DOMAIN_SKILLS_MAP[val]) {
                        setSkills(DOMAIN_SKILLS_MAP[val]);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {FIELDS.map((f: string) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Role Category</label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Frontend Developer, Video Editor"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 2: HIRING DETAILS & TIMELINE ================= */}
          {step === 2 && (
            <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
              <div className="pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">Add hiring details</h3>
                <p className="text-xs text-slate-500">Specify job type, hiring urgency, and number of openings.</p>
              </div>

              {/* Job Type Pills (Indeed Image 20) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Job type <span className="text-red-500">*</span> (Select all that apply)
                </label>
                <div className="flex flex-wrap gap-2">
                  {JOB_TYPES.map(t => {
                    const isSelected = selectedJobTypes.includes(t.id);
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => toggleJobType(t.id)}
                        className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all flex items-center gap-1.5 ${isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                          }`}
                      >
                        {isSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 opacity-60" />}
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hiring Timeline Dropdown (Indeed Image 20) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Hiring timeline for this job <span className="text-red-500">*</span>
                </label>
                <select
                  value={hiringTimeline}
                  onChange={(e) => setHiringTimeline(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-2xs font-medium"
                >
                  {HIRING_TIMELINES.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">This sets expectations with candidates regarding how quickly you will contact them.</p>
              </div>

              {/* Number of Openings Stepper (Indeed Image 20) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Number of people to hire in the next 30 days *
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setOpenings(prev => Math.max(1, prev - 1))}
                      className="w-10 h-10 rounded-xl border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      value={openings}
                      onChange={(e) => setOpenings(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-20 text-center py-2 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setOpenings(prev => prev + 1)}
                      className="w-10 h-10 rounded-xl border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Experience Required */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Experience required *
                  </label>
                  <select
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {EXPERIENCE_LEVELS.map(exp => (
                      <option key={exp} value={exp}>{exp}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 3: PAY & BENEFITS ================= */}
          {step === 3 && (
            <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
              <div className="pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">Add pay and benefits</h3>
                <p className="text-xs text-slate-500">Competitive compensation attracts up to 60% more qualified applicants.</p>
              </div>

              {/* Pay Mode and Currency */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800">Show pay by</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'range', label: 'Range' },
                      { id: 'starting', label: 'Starting at' },
                      { id: 'exact', label: 'Exact amount' },
                      { id: 'negotiable', label: 'Discuss in interview' }
                    ].map(p => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => setShowPayBy(p.id as any)}
                        className={`px-3 py-1 text-xs rounded-lg font-semibold transition-all cursor-pointer ${showPayBy === p.id
                            ? 'bg-blue-600 text-white shadow-2xs font-bold'
                            : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-100'
                          }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {showPayBy === 'negotiable' ? (
                  <div className="p-4 bg-blue-50/70 border border-blue-200/80 rounded-2xl space-y-3 animate-in fade-in duration-150">
                    <div className="flex items-start gap-3">
                      <span className="p-2 bg-blue-100 text-blue-700 rounded-xl shrink-0 mt-0.5">
                        <MessageSquare className="w-4 h-4" />
                      </span>
                      <div className="flex-1">
                        <h4 className="text-xs font-bold text-slate-900">Salary to be discussed during interview</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                          No numerical salary range will be shown on the public job posting. Compensation will be finalized directly with qualified candidates during interview rounds.
                        </p>
                      </div>
                    </div>

                    <div className="pt-2">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                        Display Text for Candidates
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {[
                          'Discuss in interview',
                          'Best in industry',
                          'Negotiable (As per candidate merit)',
                          'Not Disclosed / As per Company Standards',
                          'Competitive Compensation'
                        ].map(label => (
                          <button
                            type="button"
                            key={label}
                            onClick={() => setNegotiableLabel(label)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${negotiableLabel === label
                                ? 'bg-blue-600 text-white border-blue-600 shadow-2xs font-bold'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                              }`}
                          >
                            {negotiableLabel === label ? `✓ ${label}` : label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center animate-in fade-in duration-150">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {showPayBy === 'range' ? 'Minimum (₹)' : 'Amount (₹)'}
                      </label>
                      <input
                        type="text"
                        value={minPay}
                        onChange={(e) => setMinPay(e.target.value)}
                        placeholder="e.g. 3,75,000"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    {showPayBy === 'range' && (
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Maximum (₹)</label>
                        <input
                          type="text"
                          value={maxPay}
                          onChange={(e) => setMaxPay(e.target.value)}
                          placeholder="e.g. 8,50,000"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Rate</label>
                      <select
                        value={payRate}
                        onChange={(e) => setPayRate(e.target.value as any)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="per year">per year (Annual)</option>
                        <option value="per month">per month (Monthly)</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Quick Toggle Checkbox */}
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showPayBy === 'negotiable'}
                      onChange={(e) => setShowPayBy(e.target.checked ? 'negotiable' : 'range')}
                      className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                    />
                    <span>Do not specify salary range (Discuss in interview / Not disclosed)</span>
                  </label>
                  {showPayBy === 'negotiable' && (
                    <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                      ✓ Salary Discussed in Interview
                    </span>
                  )}
                </div>
              </div>

              {/* Benefits Pills (Indeed Image 19) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Benefits & Perks (Click to add or remove)
                </label>
                <div className="flex flex-wrap gap-2">
                  {INDEED_BENEFITS.map(b => {
                    const isSelected = selectedBenefits.includes(b);
                    return (
                      <button
                        type="button"
                        key={b}
                        onClick={() => toggleBenefit(b)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1.5 ${isSelected
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300 shadow-2xs font-bold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                      >
                        {isSelected ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        <span>{b}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 4: DESCRIBE THE JOB ================= */}
          {step === 4 && (
            <div className="space-y-5 max-w-2xl mx-auto animate-in fade-in duration-200">
              <div className="pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">Describe the job</h3>
                <p className="text-xs text-slate-500">Highlight responsibilities, skills, and expectations clearly.</p>
              </div>

              {/* About Role */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  About the Job <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={aboutJob}
                  onChange={(e) => setAboutJob(e.target.value)}
                  placeholder="Overview of the position and company culture..."
                  className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 leading-relaxed resize-none"
                />
              </div>

              {/* Responsibilities & Requirements */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Key Responsibilities (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={responsibilities}
                    onChange={(e) => setResponsibilities(e.target.value)}
                    placeholder="Deliver high quality tasks&#10;Collaborate with team&#10;Monitor pipelines"
                    className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 leading-relaxed font-mono resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Key Requirements (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Bachelor's degree or equivalent&#10;Good communication skills&#10;Strong technical focus"
                    className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 leading-relaxed font-mono resize-none"
                  />
                </div>
              </div>

              {/* Skills Tags */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Required Skills & Keywords
                </label>
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap gap-1.5 mb-2">
                  {skillsArray.map((s: string) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 bg-white border border-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1 shadow-2xs"
                    >
                      <span>{s}</span>
                      <button
                        type="button"
                        onClick={() => removeSkill(s)}
                        className="hover:text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill(skillInput);
                      }
                    }}
                    placeholder="Type skill & press Enter..."
                    className="bg-transparent text-xs text-slate-800 focus:outline-none px-2 py-1 flex-1 min-w-[140px]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 5: CRITERIA & SETTINGS ================= */}
          {step === 5 && (
            <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
              <div className="pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">Customized pre-screening & application settings</h3>
                <p className="text-xs text-slate-500">Configure qualifications to filter out irrelevant applications automatically.</p>
              </div>

              {/* Minimum Education */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Minimum Education Qualification
                </label>
                <select
                  value={minEducation}
                  onChange={(e) => setMinEducation(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Bachelor's degree">Bachelor's degree</option>
                  <option value="Master's degree">Master's degree</option>
                  <option value="Diploma">Diploma / Vocational</option>
                  <option value="Higher Secondary (12th Pass)">Higher Secondary (12th Pass)</option>
                  <option value="Any Qualification">Any Qualification</option>
                </select>
              </div>

              {/* Resume Required */}
              <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Require candidates to submit a resume?</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">Recommended: Yes, for better screening accuracy.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRequireResume(true)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg ${requireResume ? 'bg-blue-600 text-white' : 'bg-white border text-slate-600'
                      }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setRequireResume(false)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg ${!requireResume ? 'bg-blue-600 text-white' : 'bg-white border text-slate-600'
                      }`}
                  >
                    No
                  </button>
                </div>
              </div>

              {/* Application Updates Email / HR Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Application notification email
                  </label>
                  <input
                    type="email"
                    value={applicationEmail}
                    onChange={(e) => setApplicationEmail(e.target.value)}
                    placeholder="e.g. hr@company.com"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    HR WhatsApp / Contact (Optional)
                  </label>
                  <input
                    type="tel"
                    value={hrPhone}
                    onChange={(e) => setHrPhone(e.target.value)}
                    placeholder="e.g. +91 9876543210"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* Application Method: GoJobSync 1-Click vs Company Website */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3.5">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-blue-600" />
                    <span>Application Method (How should candidates apply?)</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Choose whether candidates apply directly on GoJobSync with 1-click or redirect to your official company website / ATS page.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
                  {/* Option 1: On GoJobSync */}
                  <button
                    type="button"
                    onClick={() => { setApplyMethod('internal'); setExternalApplyUrl(''); }}
                    className={`p-3.5 rounded-xl border text-left transition-all ${applyMethod === 'internal'
                        ? 'bg-blue-50/90 border-blue-600 ring-2 ring-blue-600/20 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-blue-600" /> Apply on GoJobSync
                      </span>
                      {applyMethod === 'internal' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Recommended. Candidates apply with 1-click using their GoJobSync profile and resume.
                    </p>
                  </button>

                  {/* Option 2: On Company Website */}
                  <button
                    type="button"
                    onClick={() => setApplyMethod('external')}
                    className={`p-3.5 rounded-xl border text-left transition-all ${applyMethod === 'external'
                        ? 'bg-blue-50/90 border-blue-600 ring-2 ring-blue-600/20 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <ExternalLink className="w-3.5 h-3.5 text-indigo-600" /> Apply on Company Site
                      </span>
                      {applyMethod === 'external' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Redirects candidates directly to your official careers page or external ATS form to complete application.
                    </p>
                  </button>
                </div>

                {/* External URL Input */}
                {applyMethod === 'external' && (
                  <div className="pt-3 border-t border-slate-200/80 animate-in fade-in duration-200 space-y-1.5">
                    <label className="block text-xs font-bold text-slate-800">
                      Company Application URL / Careers Link <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="url"
                        value={externalApplyUrl}
                        onChange={(e) => setExternalApplyUrl(e.target.value)}
                        placeholder="https://company.com/careers/apply-here"
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <span>Enter the exact page link starting with <code className="bg-slate-200/80 text-slate-800 px-1 py-0.5 rounded text-[10px] font-mono">https://</code> or <code className="bg-slate-200/80 text-slate-800 px-1 py-0.5 rounded text-[10px] font-mono">http://</code></span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= STEP 6: REVIEW & LIVE PREVIEW ================= */}
          {step === 6 && (
            <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Review job post</h3>
                  <p className="text-xs text-slate-500">Confirm everything looks right before publishing.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(true)}
                  className="px-3.5 py-1.5 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl text-xs font-bold hover:bg-blue-100 flex items-center gap-1.5 shadow-2xs transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                  <span>Preview candidate view</span>
                </button>
              </div>

              {/* Structured Summary Table (Indeed Images 7 & 17) */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs divide-y divide-slate-100 text-xs">
                {/* Title */}
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold w-1/3">Job title</span>
                  <span className="text-slate-900 font-bold flex-1">{title}</span>
                  <button type="button" onClick={() => setStep(1)} className="text-blue-600 p-1 hover:bg-blue-50 rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Company */}
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold w-1/3">Company</span>
                  <span className="text-slate-900 font-semibold flex-1">{companyName}</span>
                </div>

                {/* Openings */}
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold w-1/3">Openings</span>
                  <span className="text-slate-900 font-semibold flex-1">{openings} position(s)</span>
                  <button type="button" onClick={() => setStep(2)} className="text-blue-600 p-1 hover:bg-blue-50 rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Location */}
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold w-1/3">Location</span>
                  <span className="text-slate-900 font-semibold flex-1">{getCompiledLocation()}</span>
                  <button type="button" onClick={() => setStep(1)} className="text-blue-600 p-1 hover:bg-blue-50 rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Job Type */}
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold w-1/3">Job type</span>
                  <span className="text-slate-900 font-semibold flex-1 capitalize">{selectedJobTypes.join(', ')}</span>
                  <button type="button" onClick={() => setStep(2)} className="text-blue-600 p-1 hover:bg-blue-50 rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Pay */}
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold w-1/3">Pay</span>
                  <div className="flex-1 flex items-center gap-2">
                    <span className="text-slate-900 font-bold text-emerald-700">{getCompiledSalary()}</span>
                    {showPayBy === 'negotiable' && (
                      <span className="text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
                        Discuss in interview
                      </span>
                    )}
                  </div>
                  <button type="button" onClick={() => setStep(3)} className="text-blue-600 p-1 hover:bg-blue-50 rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Benefits */}
                <div className="p-3.5 flex items-start justify-between">
                  <span className="text-slate-400 font-semibold w-1/3 pt-0.5">Benefits</span>
                  <div className="flex-1 flex flex-wrap gap-1">
                    {selectedBenefits.length > 0 ? (
                      selectedBenefits.map(b => (
                        <span key={b} className="bg-emerald-50 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-emerald-200">
                          ✓ {b}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400 italic">None selected</span>
                    )}
                  </div>
                  <button type="button" onClick={() => setStep(3)} className="text-blue-600 p-1 hover:bg-blue-50 rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Qualifications */}
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold w-1/3">Minimum qualification</span>
                  <span className="text-slate-900 font-semibold flex-1">{minEducation}</span>
                  <button type="button" onClick={() => setStep(5)} className="text-blue-600 p-1 hover:bg-blue-50 rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Timeline */}
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold w-1/3">Hiring timeline</span>
                  <span className="text-slate-900 font-semibold flex-1">{hiringTimeline}</span>
                  <button type="button" onClick={() => setStep(2)} className="text-blue-600 p-1 hover:bg-blue-50 rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Application Method */}
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold w-1/3">Application method</span>
                  <div className="flex-1 flex items-center gap-1.5">
                    {applyMethod === 'external' ? (
                      <span className="font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full flex items-center gap-1 text-[11px]">
                        <ExternalLink className="w-3 h-3" />
                        <span>Company Site ({externalApplyUrl || 'External Link'})</span>
                      </span>
                    ) : (
                      <span className="font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full flex items-center gap-1 text-[11px]">
                        <Zap className="w-3 h-3" />
                        <span>Apply on GoJobSync (1-Click)</span>
                      </span>
                    )}
                  </div>
                  <button type="button" onClick={() => setStep(5)} className="text-blue-600 p-1 hover:bg-blue-50 rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation Buttons */}
        <div className="p-4 md:px-8 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-100 transition-colors flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-slate-500 rounded-xl text-xs font-semibold hover:bg-slate-200/50 transition-colors"
              >
                Cancel
              </button>
            )}

            {(currentDraftId || initialData?.id) && onDeleteDraft && (
              <button
                type="button"
                disabled={isDiscarding}
                onClick={async () => {
                  const targetId = currentDraftId || initialData?.id;
                  if (!targetId) return;
                  if (confirm('Are you sure you want to delete and discard this draft? This will remove it permanently.')) {
                    setIsDiscarding(true);
                    try {
                      await onDeleteDraft(targetId);
                    } finally {
                      setIsDiscarding(false);
                    }
                  }
                }}
                className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
                title="Delete this draft"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDiscarding ? 'Deleting...' : 'Delete Draft'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {/* Save Draft Option */}
            <button
              type="button"
              disabled={posting}
              onClick={() => handleFinalSubmit(true)}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs"
            >
              Save as draft
            </button>

            {step < 6 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={posting}
                onClick={() => handleFinalSubmit(false)}
                className="px-6 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                {posting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm & Post Job</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ================= INDEED-STYLE LIVE JOB POST PREVIEW MODAL (Indeed Image 15) ================= */}
      {showPreviewModal && (
        <div
          onClick={() => setShowPreviewModal(false)}
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 text-left animate-in zoom-in-95 duration-150 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                  <Eye className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Job post preview</h4>
                  <p className="text-[11px] text-slate-400">The live post job seekers view may look slightly different.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Candidate View Card (Indeed Image 15) */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{title || 'Job Title'}</h3>
                <p className="text-xs font-semibold text-blue-700 mt-0.5">
                  {companyName} • {getCompiledLocation()}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold shadow-xs cursor-default flex items-center gap-1.5"
                >
                  {applyMethod === 'external' ? (
                    <>
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Apply on Company Site</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>Apply Now</span>
                    </>
                  )}
                </button>
                <span className="text-xs text-slate-500 font-medium">♡ Save</span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-700 pt-2 border-t border-slate-200/80">
                <p><strong className="text-slate-900">Pay:</strong> {getCompiledSalary()}</p>
                <p><strong className="text-slate-900">Work Location:</strong> {getCompiledLocation()}</p>
                <p><strong className="text-slate-900">Job Type:</strong> {selectedJobTypes.join(', ')}</p>
                <p><strong className="text-slate-900">Timeline:</strong> {hiringTimeline}</p>
              </div>

              {selectedBenefits.length > 0 && (
                <div className="pt-2">
                  <h5 className="text-[11px] font-bold text-slate-900 mb-1.5 uppercase tracking-wider">Benefits & Perks:</h5>
                  <div className="flex flex-wrap gap-1">
                    {selectedBenefits.map(b => (
                      <span key={b} className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                        ✓ {b}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200/80">
                <h5 className="text-[11px] font-bold text-slate-900 mb-1 uppercase tracking-wider">Job Description:</h5>
                <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                  {aboutJob}
                </p>
              </div>
            </div>

            <div className="mt-5 text-right">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
