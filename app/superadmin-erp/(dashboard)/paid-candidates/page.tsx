'use client';

import { useState, useEffect } from 'react';
import { 
  RefreshCw, CheckCircle, Award, Download, Search, Eye, X, 
  Phone, Mail, Globe, MapPin, Briefcase, GraduationCap, Code, 
  FileText, ExternalLink, MessageCircle, ShieldCheck, User, 
  Calendar, CreditCard, Layers
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'react-hot-toast';
import { cleanLocation, cleanExperience, cleanEducation, parseExperienceList, parseEducationList, formatLanguagesString } from '@/lib/formatters';
import { openResumeSafe, downloadResumeSafe } from '@/lib/resume';

export default function PaidCandidatesPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 1 });
  const [isExporting, setIsExporting] = useState(false);

  // Modal State
  const [selectedSub, setSelectedSub] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'profile' | 'subscription' | 'applications'>('profile');
  const [appSearch, setAppSearch] = useState('');

  const fetchPaidCandidates = async (page = 1, searchQuery = search) => {
    setLoading(true);
    try {
      const q = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : '';
      const res = await fetch(`/api/admin/paid-candidates?page=${page}&limit=${pagination.limit}${q}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
        if (json.pagination) setPagination(json.pagination);
      } else {
        toast.error("Failed to load enrolled candidates");
      }
    } catch (e) {
      toast.error("Error connecting to server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaidCandidates(pagination.page, search);
  }, [pagination.page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchPaidCandidates(1, search);
  };

  const exportToExcel = async () => {
    setIsExporting(true);
    try {
      const res = await fetch(`/api/admin/paid-candidates?limit=all`);
      if (res.ok) {
        const json = await res.json();
        const exportData = json.data || [];
        
        if (exportData.length === 0) {
          toast.error("No data to export");
          return;
        }

        const formattedData = exportData.map((sub: any) => ({
          'Candidate Name': sub.candidateAccount?.name || 'Unknown',
          'Email': sub.candidateAccount?.email || '',
          'Phone': sub.candidateAccount?.phone || '',
          'Location': cleanLocation(sub.candidateAccount?.location),
          'Experience': cleanExperience(sub.candidateAccount?.experience),
          'Education': cleanEducation(sub.candidateAccount?.education),
          'Languages': formatLanguagesString(sub.candidateAccount?.languages),
          'Plan Name': sub.planName || '',
          'Amount': sub.amount || 0,
          'GST Amount': sub.gstAmount || 0,
          'Total Amount': sub.totalAmount || sub.amount || 0,
          'Payment ID': sub.razorpayPaymentId || 'N/A',
          'Order ID': sub.razorpayOrderId || 'N/A',
          'Enrolled Date': new Date(sub.createdAt).toLocaleDateString('en-IN'),
          'Expires At': new Date(sub.expiresAt).toLocaleDateString('en-IN'),
          'Status': sub.status ? sub.status.toUpperCase() : 'ACTIVE',
          'Applications Count': sub.candidateAccount?.applications?.length || 0
        }));

        const worksheet = XLSX.utils.json_to_sheet(formattedData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Enrolled Candidates");
        
        XLSX.writeFile(workbook, "Enrolled_Candidates.xlsx");
        toast.success("Export successful!");
      } else {
        toast.error("Failed to fetch data for export");
      }
    } catch (e) {
      toast.error("Error exporting data");
    } finally {
      setIsExporting(false);
    }
  };

  // WhatsApp Link Helper
  const getWhatsAppLink = (phone: string, candidateName: string) => {
    if (!phone) return '#';
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.length === 10) clean = '91' + clean;
    return `https://api.whatsapp.com/send?phone=${clean}&text=${encodeURIComponent(`Hello ${candidateName || 'Candidate'}, Greetings from GoJobSync Super Admin Team.`)}`;
  };

  // Safe parse skills
  const parseSkills = (skillsRaw: any): string[] => {
    if (!skillsRaw) return [];
    if (Array.isArray(skillsRaw)) return skillsRaw;
    try {
      const parsed = JSON.parse(skillsRaw);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      if (typeof skillsRaw === 'string') {
        return skillsRaw.split(',').map(s => s.trim()).filter(Boolean);
      }
    }
    return [];
  };

  // Selected Candidate Data
  const cand = selectedSub?.candidateAccount;
  const applications: any[] = cand?.applications || [];
  const skillsList = parseSkills(cand?.skills);
  const experienceList = parseExperienceList(cand?.experience);
  const educationList = parseEducationList(cand?.education);

  const filteredApplications = applications.filter((app: any) => {
    if (!appSearch) return true;
    const q = appSearch.toLowerCase();
    const title = app.requirement?.title?.toLowerCase() || '';
    const company = app.requirement?.client?.companyName?.toLowerCase() || '';
    const loc = app.requirement?.location?.toLowerCase() || '';
    const status = app.status?.toLowerCase() || '';
    return title.includes(q) || company.includes(q) || loc.includes(q) || status.includes(q);
  });

  // Feature decoder
  const parseSubFeatures = (featuresJson: string | null | undefined) => {
    if (!featuresJson) return [];
    try {
      const parsed = JSON.parse(featuresJson);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
    return [];
  };

  const currentFeatures = parseSubFeatures(selectedSub?.features);

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Page Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Award className="text-emerald-500" /> Enrolled Candidates
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Candidates with an active and verified premium package. Click any candidate name to inspect full profile & applications.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              placeholder="Search candidate, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64 shadow-2xs"
            />
          </form>

          {/* Export Button */}
          <button 
            onClick={exportToExcel} 
            disabled={isExporting}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold shadow-sm hover:bg-emerald-700 transition disabled:opacity-70 cursor-pointer"
          >
            <Download size={16} className={isExporting ? "animate-bounce" : ""} /> {isExporting ? "Exporting..." : "Export Excel"}
          </button>

          {/* Refresh Button */}
          <button 
            onClick={() => fetchPaidCandidates(pagination.page, search)} 
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-sm hover:bg-indigo-700 transition disabled:opacity-70 cursor-pointer"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh Data
          </button>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                <th className="p-4">Candidate Details</th>
                <th className="p-4">Enrolled Plan & Amount</th>
                <th className="p-4">Payment & Order ID</th>
                <th className="p-4 text-center">Expires At</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && data.length === 0 ? (
                <>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <tr key={i} className="border-b border-slate-100 animate-pulse">
                      <td className="p-4">
                        <div className="h-4 w-36 rounded apple-shimmer mb-1.5" />
                        <div className="h-3 w-48 rounded apple-shimmer" />
                      </td>
                      <td className="p-4">
                        <div className="h-4 w-28 rounded apple-shimmer mb-1.5" />
                        <div className="h-3.5 w-16 rounded-full apple-shimmer" />
                      </td>
                      <td className="p-4">
                        <div className="h-3.5 w-32 rounded apple-shimmer mb-1.5" />
                        <div className="h-3 w-24 rounded apple-shimmer" />
                      </td>
                      <td className="p-4 text-center">
                        <div className="h-4 w-20 rounded apple-shimmer mx-auto" />
                      </td>
                      <td className="p-4 text-center">
                        <div className="h-6 w-16 rounded-full apple-shimmer mx-auto" />
                      </td>
                      <td className="p-4 text-center">
                        <div className="h-8 w-20 rounded-xl apple-shimmer mx-auto" />
                      </td>
                    </tr>
                  ))}
                </>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-500">
                    <div className="bg-slate-50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-3 border border-slate-200">
                      <Award size={28} className="text-slate-400" />
                    </div>
                    <p className="font-bold text-slate-700 text-base">No enrolled candidates found</p>
                    <p className="text-xs text-slate-400 mt-1">Try adjusting your search keywords or clear filters</p>
                  </td>
                </tr>
              ) : (
                data.map((sub: any) => {
                  const candidateAccount = sub.candidateAccount;
                  const appsCount = candidateAccount?.applications?.length || 0;

                  return (
                    <tr key={sub.id} className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors">
                      {/* Candidate Details (Clickable Name) */}
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSub(sub);
                            setActiveTab('profile');
                          }}
                          className="text-left group cursor-pointer"
                          title="Click to view full candidate profile, subscription, and job applications"
                        >
                          <div className="font-extrabold text-slate-900 group-hover:text-indigo-600 transition flex items-center gap-1.5">
                            <span>{candidateAccount?.name || 'Unknown Candidate'}</span>
                            <span className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 border border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white transition font-medium">
                              {appsCount} Applied
                            </span>
                          </div>
                          
                          {candidateAccount?.headline && (
                            <div className="text-xs text-slate-600 font-medium truncate max-w-xs mt-0.5">
                              {candidateAccount.headline}
                            </div>
                          )}

                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                            <span>✉️ {candidateAccount?.email}</span>
                            {candidateAccount?.phone && <span>• 📞 {candidateAccount.phone}</span>}
                          </div>
                          {candidateAccount?.location && (
                            <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                              <MapPin size={11} /> {cleanLocation(candidateAccount.location)}
                            </div>
                          )}
                        </button>
                      </td>

                      {/* Enrolled Plan & Amount */}
                      <td className="p-4">
                        <div className="inline-block px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-md text-xs font-bold mb-1">
                          {sub.planName}
                        </div>
                        <div className="text-sm font-black text-slate-800">
                          ₹{sub.amount}
                          {sub.gstAmount ? <span className="text-[11px] font-normal text-slate-500 ml-1">(+₹{sub.gstAmount} GST)</span> : null}
                        </div>
                      </td>

                      {/* Payment & Order ID */}
                      <td className="p-4">
                        <div className="text-xs font-mono text-slate-700 bg-slate-100 px-2 py-1 rounded w-fit border border-slate-200/60">
                          {sub.razorpayPaymentId || 'N/A'}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Enrolled: {new Date(sub.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </td>

                      {/* Expires At */}
                      <td className="p-4 text-center">
                        <div className="text-xs text-slate-700 font-semibold">
                          {new Date(sub.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-4 text-center">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <CheckCircle size={12} /> {sub.status?.toUpperCase() || 'ACTIVE'}
                        </span>
                      </td>

                      {/* Action Button */}
                      <td className="p-4 text-center">
                        <button
                          onClick={() => {
                            setSelectedSub(sub);
                            setActiveTab('profile');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-lg text-xs font-bold border border-indigo-200 transition cursor-pointer shadow-2xs whitespace-nowrap"
                        >
                          <Eye size={13} /> View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50">
            <div className="text-xs text-slate-500">
              Showing page <span className="font-bold text-slate-700">{pagination.page}</span> of <span className="font-bold text-slate-700">{pagination.totalPages}</span>
              <span className="ml-2 font-medium">({pagination.total} total enrolled candidates)</span>
            </div>
            <div className="flex gap-2">
              <button 
                disabled={pagination.page === 1}
                onClick={() => fetchPaidCandidates(pagination.page - 1, search)}
                className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button 
                disabled={pagination.page === pagination.totalPages}
                onClick={() => fetchPaidCandidates(pagination.page + 1, search)}
                className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          CANDIDATE FULL DETAILS MODAL
          ========================================================================= */}
      {selectedSub && cand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div 
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden apple-specular-edge animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white relative">
              <button 
                onClick={() => setSelectedSub(null)} 
                className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="flex flex-wrap items-start justify-between gap-4 pr-10">
                <div className="flex items-start gap-4">
                  {cand.photoUrl ? (
                    <img 
                      src={cand.photoUrl} 
                      alt={cand.name} 
                      className="w-16 h-16 rounded-2xl object-cover shadow-lg border-2 border-white/20 shrink-0" 
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-2xl shadow-lg border border-white/20 shrink-0">
                      {cand.name ? cand.name.charAt(0).toUpperCase() : 'C'}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl sm:text-2xl font-black tracking-tight">{cand.name}</h2>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        <ShieldCheck size={12} /> Verified Candidate
                      </span>
                    </div>

                    <div className="text-sm text-indigo-200 font-semibold mt-0.5">
                      {cand.headline || cand.currentRole || 'Job Seeker / Candidate'}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-300 mt-1 flex-wrap">
                      {cand.location && <span>📍 {cleanLocation(cand.location)}</span>}
                      {cand.currentCompany && <span>• 🏢 {cand.currentCompany}</span>}
                      {cand.experience && <span>• ⏳ {cleanExperience(cand.experience)}</span>}
                    </div>
                  </div>
                </div>

                {/* Active Plan Pill */}
                <div className="bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2.5 rounded-2xl text-right">
                  <div className="text-[10px] uppercase tracking-wider text-indigo-300 font-bold">Active Package</div>
                  <div className="text-base font-extrabold text-white">{selectedSub.planName}</div>
                  <div className="text-xs text-emerald-400 font-bold">
                    ₹{selectedSub.amount} • Valid till {new Date(selectedSub.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </div>
                </div>
              </div>

              {/* Quick Contact & Links Bar */}
              <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-3 text-xs">
                {cand.phone && (
                  <>
                    <a 
                      href={`tel:${cand.phone}`} 
                      className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-white transition"
                    >
                      <Phone size={13} className="text-emerald-400" /> {cand.phone}
                    </a>
                    <a 
                      href={getWhatsAppLink(cand.phone, cand.name)} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="bg-emerald-600/40 hover:bg-emerald-600/60 border border-emerald-500/30 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-emerald-200 transition"
                    >
                      <MessageCircle size={13} /> Chat on WhatsApp
                    </a>
                  </>
                )}
                {cand.email && (
                  <a 
                    href={`mailto:${cand.email}`} 
                    className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-white transition"
                  >
                    <Mail size={13} className="text-sky-400" /> {cand.email}
                  </a>
                )}
                {cand.portfolioSlug && (
                  <a 
                    href={`/portfolio/${cand.portfolioSlug}`} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="bg-indigo-600/50 hover:bg-indigo-600/80 border border-indigo-400/30 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-indigo-200 transition"
                  >
                    <Globe size={13} /> View Live Portfolio <ExternalLink size={11} />
                  </a>
                )}
                {cand.resumeUrl && (
                  <button 
                    type="button"
                    onClick={(e) => openResumeSafe(cand.resumeUrl, e)}
                    className="bg-amber-600/40 hover:bg-amber-600/60 border border-amber-400/30 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-amber-200 transition cursor-pointer"
                  >
                    <FileText size={13} /> View Resume PDF <ExternalLink size={11} />
                  </button>
                )}
              </div>
            </div>

            {/* Modal Tabs Bar (Apple Segmented Tray) */}
            <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 bg-slate-50/80">
              <div className="apple-segmented-tray">
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className={`apple-segmented-item ${activeTab === 'profile' ? 'active' : ''}`}
                >
                  <User size={15} /> <span>Profile & Resume</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('subscription')}
                  className={`apple-segmented-item ${activeTab === 'subscription' ? 'active' : ''}`}
                >
                  <CreditCard size={15} /> <span>Package & Subscription</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('applications')}
                  className={`apple-segmented-item ${activeTab === 'applications' ? 'active' : ''}`}
                >
                  <Briefcase size={15} /> <span>Job Applications</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold transition-colors ${
                    activeTab === 'applications' ? 'bg-indigo-600/10 text-indigo-600' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {applications.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Modal Body Content */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50/40">
              {/* TAB 1: PROFILE & RESUME */}
              {activeTab === 'profile' && (
                <div className="space-y-6">
                  {/* Summary / About Me */}
                  {cand.summary && (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                        <FileText size={14} className="text-indigo-500" /> Professional Summary
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {cand.summary}
                      </p>
                    </div>
                  )}

                  {/* Skills Grid */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                      <Code size={14} className="text-indigo-500" /> Key Skills & Technologies
                    </h3>
                    {skillsList.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {skillsList.map((skill: string, i: number) => (
                          <span 
                            key={i} 
                            className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg text-xs font-bold"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No skills listed yet.</p>
                    )}
                  </div>

                  {/* Experience & Employment Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                        <Briefcase size={14} className="text-indigo-500" /> Employment Details
                      </h3>
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2">
                          <span className="text-slate-500 shrink-0">Current Company</span>
                          <span className="font-bold text-slate-800 text-right">{cand.currentCompany || experienceList[0]?.company || 'Not specified'}</span>
                        </div>
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2">
                          <span className="text-slate-500 shrink-0">Current Role</span>
                          <span className="font-bold text-slate-800 text-right">{cand.currentRole || experienceList[0]?.role || cand.headline || 'Not specified'}</span>
                        </div>
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2">
                          <span className="text-slate-500 shrink-0">Experience</span>
                          <span className="font-bold text-slate-800 text-right">{cleanExperience(cand.experience)}</span>
                        </div>
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2">
                          <span className="text-slate-500 shrink-0">Expected Salary</span>
                          <span className="font-bold text-emerald-600 text-right">{cand.expectedSalary || 'Not specified'}</span>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-slate-500 shrink-0">Notice Period</span>
                          <span className="font-bold text-slate-800 text-right">{cand.noticePeriod || 'Immediate'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                        <GraduationCap size={14} className="text-indigo-500" /> Education & General Info
                      </h3>
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2">
                          <span className="text-slate-500 shrink-0">Education</span>
                          <span className="font-bold text-slate-800 text-right">{cleanEducation(cand.education)}</span>
                        </div>
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2">
                          <span className="text-slate-500 shrink-0">Languages</span>
                          <span className="font-bold text-slate-800 text-right">{formatLanguagesString(cand.languages)}</span>
                        </div>
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2">
                          <span className="text-slate-500 shrink-0">Location</span>
                          <span className="font-bold text-slate-800 text-right">{cleanLocation(cand.location)}</span>
                        </div>
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2">
                          <span className="text-slate-500 shrink-0">Willing to Relocate</span>
                          <span className="font-bold text-slate-800 text-right">{cand.willingToRelocate ? 'Yes' : 'No'}</span>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-slate-500 shrink-0">Member Since</span>
                          <span className="font-bold text-slate-800 text-right">
                            {cand.createdAt ? new Date(cand.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Career Experience History (if multiple roles or structured data exists) */}
                  {experienceList.length > 0 && (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                        <Briefcase size={14} className="text-indigo-500" /> Career History & Roles ({experienceList.length})
                      </h3>
                      <div className="space-y-2.5">
                        {experienceList.map((item, idx) => (
                          <div key={idx} className="flex items-start justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                            <div>
                              <div className="text-xs font-bold text-slate-900">{item.role || 'Role not specified'}</div>
                              <div className="text-xs text-indigo-600 font-semibold">{item.company}</div>
                            </div>
                            {(item.from || item.to) && (
                              <span className="text-[11px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0">
                                {item.from || ''} – {item.current ? 'Present' : (item.to || 'Present')}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Education History (if structured array exists) */}
                  {educationList.length > 1 && (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                        <GraduationCap size={14} className="text-indigo-500" /> Education History ({educationList.length})
                      </h3>
                      <div className="space-y-2.5">
                        {educationList.map((item, idx) => (
                          <div key={idx} className="flex items-start justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                            <div>
                              <div className="text-xs font-bold text-slate-900">{item.degree || 'Degree'}</div>
                              <div className="text-xs text-slate-600 font-medium">{item.institution}</div>
                            </div>
                            {item.year && (
                              <span className="text-[11px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0">
                                {item.year}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Social & Portfolio Profiles */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                      <Globe size={14} className="text-indigo-500" /> Online Profiles & Portfolio
                    </h3>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {cand.portfolioSlug && (
                        <a 
                          href={`/portfolio/${cand.portfolioSlug}`} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-bold flex items-center gap-1.5 transition"
                        >
                          <Globe size={14} /> Live Portfolio (/portfolio/{cand.portfolioSlug}) <ExternalLink size={12} />
                        </a>
                      )}
                      {cand.linkedinUrl && (
                        <a 
                          href={cand.linkedinUrl.startsWith('http') ? cand.linkedinUrl : `https://${cand.linkedinUrl}`} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl font-bold flex items-center gap-1.5 transition"
                        >
                          LinkedIn Profile <ExternalLink size={12} />
                        </a>
                      )}
                      {cand.githubUrl && (
                        <a 
                          href={cand.githubUrl.startsWith('http') ? cand.githubUrl : `https://${cand.githubUrl}`} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold flex items-center gap-1.5 transition"
                        >
                          GitHub Profile <ExternalLink size={12} />
                        </a>
                      )}
                      {cand.leetcodeUrl && (
                        <a 
                          href={cand.leetcodeUrl.startsWith('http') ? cand.leetcodeUrl : `https://${cand.leetcodeUrl}`} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl font-bold flex items-center gap-1.5 transition"
                        >
                          LeetCode Profile <ExternalLink size={12} />
                        </a>
                      )}
                      {cand.resumeUrl && (
                        <div className="flex items-center gap-2">
                          <button 
                            type="button"
                            onClick={(e) => openResumeSafe(cand.resumeUrl, e)}
                            className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer"
                            title="Open Resume in Safe Viewer"
                          >
                            <FileText size={14} /> View Resume <ExternalLink size={12} />
                          </button>
                          <button 
                            type="button"
                            onClick={(e) => downloadResumeSafe(cand.resumeUrl, `${cand.name || 'Candidate'}_Resume.pdf`, e)}
                            className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer"
                            title="Download Resume PDF"
                          >
                            <Download size={14} /> Download
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: SUBSCRIPTION & PACKAGE DETAILS */}
              {activeTab === 'subscription' && (
                <div className="space-y-6">
                  {/* Package Overview Card */}
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-3xl border border-indigo-100 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-indigo-600 bg-indigo-100/80 px-2.5 py-1 rounded-full">
                          Enrolled Plan
                        </span>
                        <h3 className="text-2xl font-black text-slate-900 mt-2">{selectedSub.planName}</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          Enrolled on {new Date(selectedSub.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="text-3xl font-black text-slate-900">₹{selectedSub.amount}</div>
                        {selectedSub.gstAmount ? (
                          <div className="text-xs text-slate-500 font-semibold mt-0.5">
                            + ₹{selectedSub.gstAmount} GST = ₹{selectedSub.totalAmount || selectedSub.amount} Total
                          </div>
                        ) : null}
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full mt-2">
                          <CheckCircle size={12} /> Status: {selectedSub.status?.toUpperCase() || 'ACTIVE'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Payment & Validity Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                        <CreditCard size={14} className="text-indigo-500" /> Razorpay Transaction Info
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                          <span className="text-slate-500">Payment ID</span>
                          <span className="font-mono font-bold text-slate-800">{selectedSub.razorpayPaymentId || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                          <span className="text-slate-500">Order ID</span>
                          <span className="font-mono text-slate-700">{selectedSub.razorpayOrderId || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Currency</span>
                          <span className="font-bold text-slate-800">{selectedSub.currency || 'INR'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                        <Calendar size={14} className="text-indigo-500" /> Plan Validity & Expiry
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                          <span className="text-slate-500">Activated Date</span>
                          <span className="font-bold text-slate-800">
                            {new Date(selectedSub.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                          <span className="text-slate-500">Expiry Date</span>
                          <span className="font-bold text-emerald-600">
                            {new Date(selectedSub.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Days Remaining</span>
                          <span className="font-bold text-indigo-600">
                            {Math.max(0, Math.ceil((new Date(selectedSub.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))} days
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Included Plan Features */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                      <Layers size={14} className="text-indigo-500" /> Plan Features & Entitlements
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                          <CheckCircle size={18} />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800">ATS Resume PDF & Score</div>
                          <div className="text-[11px] text-slate-500">
                            {cand.hasResumePackage ? 'Unlocked (Active)' : 'Standard'}
                          </div>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                          <Globe size={18} />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800">Dynamic Portfolio Website</div>
                          <div className="text-[11px] text-slate-500">
                            {cand.hasPortfolioPackage || cand.portfolioSlug ? `Unlocked (${cand.portfolioSlug || 'Custom'})` : 'Standard'}
                          </div>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                          <Award size={18} />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800">AI Mock Interview</div>
                          <div className="text-[11px] text-slate-500">
                            AI evaluation with voice & coding challenges
                          </div>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                          <Phone size={18} />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800">Direct Recruiter Contacts</div>
                          <div className="text-[11px] text-slate-500">
                            {cand.hasHrContactPackage ? `Unlocked (${cand.hrContactUnlocksLeft} unlocks left)` : 'Standard'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Invoices List if available */}
                  {Array.isArray(cand.invoices) && cand.invoices.length > 0 && (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                        <FileText size={14} className="text-indigo-500" /> Candidate Invoices
                      </h4>
                      <div className="divide-y divide-slate-100 text-xs">
                        {cand.invoices.map((inv: any) => (
                          <div key={inv.id} className="py-2.5 flex items-center justify-between">
                            <div>
                              <div className="font-bold text-slate-800">{inv.invoiceNumber || inv.id}</div>
                              <div className="text-[11px] text-slate-400">
                                {new Date(inv.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-slate-900">₹{inv.totalAmount || inv.amount}</div>
                              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                {inv.status?.toUpperCase() || 'PAID'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: JOB APPLICATIONS */}
              {activeTab === 'applications' && (
                <div className="space-y-4">
                  {/* Job Search inside modal */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="text"
                        placeholder="Filter applied jobs..."
                        value={appSearch}
                        onChange={(e) => setAppSearch(e.target.value)}
                        className="pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full"
                      />
                    </div>
                    <div className="text-xs font-semibold text-slate-500">
                      Total: <span className="text-indigo-600 font-bold">{applications.length}</span> Applications
                    </div>
                  </div>

                  {filteredApplications.length === 0 ? (
                    <div className="bg-white p-8 rounded-2xl border border-slate-200/80 text-center">
                      <Briefcase size={32} className="text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-700">No applications match your filter</p>
                      <p className="text-xs text-slate-400 mt-0.5">This candidate has not applied to matching jobs yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredApplications.map((app: any) => {
                        const job = app.requirement;
                        const client = job?.client;

                        return (
                          <div 
                            key={app.id} 
                            className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-indigo-300 transition-all shadow-2xs"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <h4 className="font-extrabold text-slate-900 text-sm">
                                  {job?.title || 'Job Position'}
                                </h4>
                                <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                  <span className="font-semibold text-indigo-600">🏢 {client?.companyName || 'GoJobSync Partner'}</span>
                                  {job?.location && <span>• 📍 {cleanLocation(job.location)}</span>}
                                  {job?.salaryRange && <span>• 💰 {job.salaryRange}</span>}
                                </div>
                              </div>

                              <div className="text-right">
                                <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                  app.status === 'selected' ? 'bg-emerald-100 text-emerald-800' :
                                  app.status === 'shortlisted' ? 'bg-indigo-100 text-indigo-800' :
                                  app.status === 'interviewing' ? 'bg-purple-100 text-purple-800' :
                                  app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                  'bg-slate-100 text-slate-700'
                                }`}>
                                  {app.status ? app.status.toUpperCase() : 'APPLIED'}
                                </span>
                                <div className="text-[10px] text-slate-400 mt-1">
                                  Applied on {new Date(app.appliedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </div>
                              </div>
                            </div>

                            {app.coverNote && (
                              <div className="mt-2.5 p-2.5 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-100">
                                <span className="font-bold text-slate-700">Cover Note:</span> {app.coverNote}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 px-6 border-t border-slate-200 bg-white flex items-center justify-between">
              <div className="text-xs text-slate-500">
                Candidate ID: <span className="font-mono text-slate-700 font-bold">{cand.id}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSub(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Close Modal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
