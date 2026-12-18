'use client';

import React, { useState } from 'react';
import {
  Database, Clock, Briefcase, CreditCard, MapPin,
  CheckCircle2, Plus, Edit2, Search, Sliders, ChevronRight,
  Shield, AlertCircle, FileText, Sparkles, Building2
} from 'lucide-react';
import { SHIFTS, TARGET_WORK_HOURS } from '@/lib/shiftConfig';
import { PLAN_CONFIGS } from '@/app/api/employer/plans/route';
import {
  JOB_DOMAINS,
  DOMAIN_SKILLS_MAP,
  EXPERIENCE_LEVELS,
  SALARY_RANGES,
  EXTRA_SKILLS
} from '@/lib/constants';
import toast from 'react-hot-toast';

export default function MasterDataManagementPage() {
  const [activeTab, setActiveTab] = useState<'shifts' | 'domains' | 'plans' | 'locations' | 'taxonomy'>('shifts');
  const [selectedDomain, setSelectedDomain] = useState<string>(JOB_DOMAINS[0] || 'IT & Software');
  const [domainSearch, setDomainSearch] = useState('');
  const [newSkillTag, setNewSkillTag] = useState('');
  const [customSkills, setCustomSkills] = useState<string[]>([]);

  // Candidate rejection reasons master list
  const [rejectionReasons, setRejectionReasons] = useState([
    'Experience / Skill Mismatch for Role',
    'Current CTC / Budget Expectations Exceed Range',
    'Notice Period Beyond Immediate Joining Requirement',
    'Candidate Relocation / Location Mismatch',
    'Candidate Did Not Attend Scheduled L1 Interview',
    'Failed Technical Assessment / Coding Test',
    'Position Closed / Put On Hold by Client',
  ]);
  const [newReasonText, setNewReasonText] = useState('');

  // Lead sources master list
  const [leadSources] = useState([
    'Direct Portal Registration',
    'Mega Job Fair & Campus Drive',
    'LinkedIn Recruiter Sourcing',
    'Client DMS Corporate Referral',
    'Field Business Development Walk-in',
    'WhatsApp Community Broadcast',
  ]);

  // Interview rounds master list
  const [interviewRounds] = useState([
    { id: 'screening', name: 'Initial Telephonic / HR Screening', duration: '15-20 min' },
    { id: 'l1_tech', name: 'L1 Technical Assessment / Live Coding', duration: '45-60 min' },
    { id: 'managerial', name: 'L2 Managerial & System Design Round', duration: '45 min' },
    { id: 'hr_final', name: 'HR Negotiation & Final Offer Discussion', duration: '30 min' },
  ]);

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSkillTag.trim();
    if (!trimmed) return;
    if (customSkills.includes(trimmed)) {
      toast.error('Skill already exists in catalog');
      return;
    }
    setCustomSkills([...customSkills, trimmed]);
    setNewSkillTag('');
    toast.success(`Skill "${trimmed}" added to master taxonomy!`);
  };

  const handleAddRejectionReason = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newReasonText.trim();
    if (!trimmed) return;
    setRejectionReasons([...rejectionReasons, trimmed]);
    setNewReasonText('');
    toast.success('New rejection reason added to master taxonomy!');
  };

  const filteredDomains = JOB_DOMAINS.filter(d =>
    d.toLowerCase().includes(domainSearch.toLowerCase())
  );

  const currentDomainSkills = [
    ...(DOMAIN_SKILLS_MAP[selectedDomain] || []),
    ...customSkills,
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-emerald-600/20 via-blue-600/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[11px] font-extrabold uppercase tracking-wider rounded-full shadow-sm flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" /> Platform Master Catalogs
              </span>
              <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                Centralized Schema Reference
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              Master Data Management & Taxonomy Control
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Standardized configurations for official shifts, job domains, employer billing tiers, geographical hiring hubs, and candidate evaluation taxonomy.
            </p>
          </div>
        </div>
      </div>

      {/* Master Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto custom-scrollbar">
        <button
          onClick={() => setActiveTab('shifts')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'shifts'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Office Shifts & Policies (4 Shifts)</span>
        </button>

        <button
          onClick={() => setActiveTab('domains')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'domains'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Job Domains & Skills ({JOB_DOMAINS.length} Domains)</span>
        </button>

        <button
          onClick={() => setActiveTab('plans')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'plans'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Pricing Packages & Quotas</span>
        </button>

        <button
          onClick={() => setActiveTab('locations')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'locations'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Hiring Hubs & Geography</span>
        </button>

        <button
          onClick={() => setActiveTab('taxonomy')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'taxonomy'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Taxonomies & Evaluation Rules</span>
        </button>
      </div>

      {/* TAB 1: Office Shifts & Work Policies */}
      {activeTab === 'shifts' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
            <div className="p-2 bg-blue-100 text-blue-700 rounded-xl shrink-0 mt-0.5">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-blue-950">
                GoJobSync Net Productive Work Requirement: {TARGET_WORK_HOURS} Hours / Day
              </h4>
              <p className="text-xs text-blue-800 mt-0.5 leading-relaxed">
                Every office shift is calibrated to guarantee {TARGET_WORK_HOURS} productive hours. Attendance logs track exact login timestamps, calculate dynamic target logout times, and accommodate a 15-minute standard grace period.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.values(SHIFTS).map((shift) => (
              <div
                key={shift.id}
                className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4 hover:border-blue-300 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {shift.id.replace(/_/g, ' ').toUpperCase()}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-1">{shift.name}</h3>
                  </div>
                  <div className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-extrabold">
                    {shift.targetWorkHours}h Target
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">Start Time</span>
                    <span className="font-bold text-slate-800">{shift.startTime} IST</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">Scheduled End</span>
                    <span className="font-bold text-slate-800">{shift.endTime} IST</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">Break Duration</span>
                    <span className="font-bold text-slate-800">{shift.breakHours > 0 ? `${shift.breakHours}h Lunch` : 'Continuous'}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-500 space-y-1">
                  <p className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Auto-detection window: {Math.floor(shift.detectWindowStartMinutes / 60)}:00 to {Math.floor(shift.detectWindowEndMinutes / 60)}:00 IST</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Cutoff buffer: Shift end + 30m grace</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Domains & Skills Catalog */}
      {activeTab === 'domains' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Domains Column */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Job Domains</h3>
              <span className="text-xs font-semibold text-slate-400">{filteredDomains.length} total</span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter domains..."
                value={domainSearch}
                onChange={(e) => setDomainSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <div className="max-h-[480px] overflow-y-auto space-y-1 custom-scrollbar pr-1">
              {filteredDomains.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedDomain(domain)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center justify-between ${
                    selectedDomain === domain
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{domain}</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Associated Skills Column */}
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  Selected Domain Taxonomy
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">{selectedDomain}</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pre-configured skill chips automatically presented to employers in the Job Posting Wizard.
                </p>
              </div>
            </div>

            {/* Add Skill Tag Input */}
            <form onSubmit={handleAddSkill} className="flex items-center gap-2">
              <input
                type="text"
                placeholder={`Add custom skill tag for ${selectedDomain}...`}
                value={newSkillTag}
                onChange={(e) => setNewSkillTag(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Skill</span>
              </button>
            </form>

            {/* Skills Pills Cloud */}
            <div>
              <p className="text-xs font-bold text-slate-700 mb-2">
                Active Skills ({currentDomainSkills.length} tags):
              </p>
              <div className="flex flex-wrap gap-2">
                {currentDomainSkills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200 shadow-2xs"
                  >
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Experience Levels Reference */}
            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700 mb-2">Standard Experience Slabs:</p>
              <div className="flex flex-wrap gap-2">
                {EXPERIENCE_LEVELS.map((exp) => (
                  <span key={exp} className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                    {exp}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Pricing Packages & Quotas */}
      {activeTab === 'plans' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(PLAN_CONFIGS).map(([key, plan]) => (
            <div
              key={key}
              className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4 flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {key.toUpperCase()} TIER
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-2">{key}</h3>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">
                  ₹{plan.amount.toLocaleString('en-IN')}
                  <span className="text-xs text-slate-400 font-normal"> + 18% GST</span>
                </div>
                <p className="text-xs text-slate-500 mt-2">{plan.description}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Job Posts Quota:</span>
                  <span className="font-bold text-slate-800">{plan.jobsAllowed >= 9999 ? 'Unlimited' : plan.jobsAllowed}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Resume Downloads:</span>
                  <span className="font-bold text-slate-800">{plan.resumeViewsAllowed >= 9999 ? 'Unlimited' : plan.resumeViewsAllowed}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Validity Days:</span>
                  <span className="font-bold text-slate-800">{plan.durationDays} Days</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: Locations & Geography */}
      {activeTab === 'locations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              Primary India Hiring Hubs (Tier-1 & Tier-2)
            </h3>
            <div className="flex flex-wrap gap-2 pt-2">
              {[
                'Chennai, Tamil Nadu', 'Bangalore, Karnataka', 'Hyderabad, Telangana',
                'Mumbai, Maharashtra', 'Pune, Maharashtra', 'Delhi NCR', 'Coimbatore, Tamil Nadu',
                'Madurai, Tamil Nadu', 'Kochi, Kerala', 'Ahmedabad, Gujarat'
              ].map(city => (
                <span key={city} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                  {city}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-600" />
              Overseas & Remote Hiring Hubs
            </h3>
            <div className="flex flex-wrap gap-2 pt-2">
              {[
                'Dubai, UAE (Dubai Creek Office)', 'Abu Dhabi, UAE', 'Sharjah, UAE',
                'Singapore', 'Kuala Lumpur, Malaysia', 'Remote — All India', 'Hybrid Model'
              ].map(city => (
                <span key={city} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {city}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Taxonomies & Evaluation Rules */}
      {activeTab === 'taxonomy' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Rejection Reasons */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">Standard Candidate Rejection Reasons</h3>
              <span className="text-xs text-slate-400 font-semibold">{rejectionReasons.length} reasons</span>
            </div>

            <form onSubmit={handleAddRejectionReason} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Add standard rejection reason..."
                value={newReasonText}
                onChange={(e) => setNewReasonText(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700 shrink-0"
              >
                Add
              </button>
            </form>

            <ul className="space-y-2">
              {rejectionReasons.map((reason, idx) => (
                <li key={idx} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700">
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-[10px] shrink-0">
                    {idx + 1}
                  </span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Interview Stages & Lead Sources */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Standard Interview Evaluation Stages
              </h3>
              <div className="space-y-2">
                {interviewRounds.map((rnd) => (
                  <div key={rnd.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <span className="font-bold text-slate-800">{rnd.name}</span>
                    <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                      {rnd.duration}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Candidate & Client Lead Sources
              </h3>
              <div className="flex flex-wrap gap-2">
                {leadSources.map((src) => (
                  <span key={src} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {src}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
