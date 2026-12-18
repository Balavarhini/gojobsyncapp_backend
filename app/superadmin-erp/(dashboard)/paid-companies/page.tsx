'use client';

import { useState, useEffect } from 'react';
import { 
  RefreshCw, CheckCircle, Briefcase, Building2, MapPin, Phone, Mail, 
  Globe, Users, X, Search, FileText, ExternalLink, Download,
  MessageCircle, Eye, Clock, ShieldCheck, ChevronDown, ChevronUp
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'react-hot-toast';
import { cleanLocation } from '@/lib/formatters';

export default function PaidCompaniesPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 1 });
  const [isExporting, setIsExporting] = useState(false);

  // Modal State
  const [selectedSub, setSelectedSub] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'jobs' | 'profile' | 'plans'>('jobs');
  const [jobSearch, setJobSearch] = useState('');
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  const fetchPaidCompanies = async (page = 1, searchQuery = search) => {
    setLoading(true);
    try {
      const q = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : '';
      const res = await fetch(`/api/admin/paid-companies?page=${page}&limit=${pagination.limit}${q}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
        if (json.pagination) setPagination(json.pagination);
      } else {
        toast.error("Failed to load partner companies");
      }
    } catch (e) {
      toast.error("Error connecting to server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaidCompanies(pagination.page, search);
  }, [pagination.page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchPaidCompanies(1, search);
  };

  const exportToExcel = async () => {
    setIsExporting(true);
    try {
      const q = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
      const res = await fetch(`/api/admin/paid-companies?limit=all${q}`);
      if (!res.ok) {
        toast.error('Failed to fetch partner companies for export');
        return;
      }

      const json = await res.json();
      const exportData = json.data || [];
      if (exportData.length === 0) {
        toast.error('No partner companies to export');
        return;
      }

      const formattedData = exportData.map((sub: any) => ({
        'Company Name': sub.employer?.companyName || 'Unknown Company',
        'Industry': sub.employer?.industry || '',
        'Contact Person': sub.employer?.contactPerson || '',
        'Email': sub.employer?.email || '',
        'Phone': sub.employer?.contactPhone || '',
        'Location': cleanLocation(sub.employer?.address) || '',
        'GST Number': sub.employer?.gstNumber || '',
        'Plan Name': sub.planName || '',
        'Amount (INR)': sub.amount ?? 0,
        'Jobs Posted': sub.employer?.jobs?.length || 0,
        'Jobs Usage': `${sub.jobsUsed ?? 0}/${sub.jobsAllowed ?? 0}`,
        'Resume Views Usage': `${sub.resumeViewsUsed ?? 0}/${sub.resumeViewsAllowed ?? 0}`,
        'Payment ID': sub.razorpayPaymentId || 'N/A',
        'Order ID': sub.razorpayOrderId || 'N/A',
        'Purchased Date': sub.createdAt ? new Date(sub.createdAt).toLocaleDateString('en-IN') : '',
        'Expires At': sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString('en-IN') : '',
        'Status': sub.status ? sub.status.toUpperCase() : 'ACTIVE',
      }));

      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      worksheet['!cols'] = [
        { wch: 30 }, { wch: 22 }, { wch: 24 }, { wch: 28 }, { wch: 16 },
        { wch: 28 }, { wch: 18 }, { wch: 18 }, { wch: 14 }, { wch: 12 },
        { wch: 14 }, { wch: 18 }, { wch: 24 }, { wch: 24 }, { wch: 15 },
        { wch: 15 }, { wch: 12 },
      ];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Partner Companies');

      const dateTag = new Date().toISOString().split('T')[0];
      XLSX.writeFile(workbook, `Partner_Companies_${dateTag}.xlsx`);
      toast.success('Excel export successful!');
    } catch (e) {
      toast.error('Error exporting partner companies');
    } finally {
      setIsExporting(false);
    }
  };

  // Helper to open WhatsApp directly
  const getWhatsAppLink = (phone: string, companyName: string) => {
    if (!phone) return '#';
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.length === 10) clean = '91' + clean;
    return `https://api.whatsapp.com/send?phone=${clean}&text=${encodeURIComponent(`Hello ${companyName || ''}, Greetings from GoJobSync Super Admin Team.`)}`;
  };

  // Selected company data
  const emp = selectedSub?.employer;
  const postedJobs: any[] = emp?.jobs || [];
  
  const filteredJobs = postedJobs.filter((j: any) => {
    if (!jobSearch) return true;
    const q = jobSearch.toLowerCase();
    return j.title?.toLowerCase().includes(q) ||
           j.field?.toLowerCase().includes(q) ||
           j.location?.toLowerCase().includes(q) ||
           j.skills?.toLowerCase().includes(q);
  });

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Page Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Briefcase className="text-emerald-500" /> Partner Companies
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Companies with an active premium package. Click any company name to inspect full details and posted jobs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              placeholder="Search company, email, contact..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64 shadow-2xs"
            />
          </form>
          <button
            type="button"
            onClick={exportToExcel}
            disabled={isExporting}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold shadow-sm hover:bg-emerald-700 transition disabled:opacity-70 cursor-pointer"
          >
            <Download size={16} className={isExporting ? "animate-bounce" : ""} /> {isExporting ? "Exporting..." : "Export Excel"}
          </button>
          <button 
            type="button"
            onClick={() => fetchPaidCompanies(pagination.page, search)} 
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-sm hover:bg-indigo-700 transition disabled:opacity-70 cursor-pointer"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/60 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                <th className="p-4">Company Details</th>
                <th className="p-4">Plan & Amount</th>
                <th className="p-4 text-center">Usage</th>
                <th className="p-4">Payment ID</th>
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
                        <div className="h-4 w-40 rounded apple-shimmer mb-1.5" />
                        <div className="h-3 w-32 rounded apple-shimmer" />
                      </td>
                      <td className="p-4">
                        <div className="h-4 w-28 rounded apple-shimmer mb-1.5" />
                        <div className="h-3.5 w-16 rounded-full apple-shimmer" />
                      </td>
                      <td className="p-4 text-center">
                        <div className="h-3.5 w-24 rounded apple-shimmer mx-auto mb-1" />
                        <div className="h-3 w-20 rounded apple-shimmer mx-auto" />
                      </td>
                      <td className="p-4">
                        <div className="h-4 w-28 rounded apple-shimmer mb-1.5" />
                        <div className="h-3 w-20 rounded apple-shimmer" />
                      </td>
                      <td className="p-4 text-center">
                        <div className="h-4 w-20 rounded apple-shimmer mx-auto" />
                      </td>
                      <td className="p-4 text-center">
                        <div className="h-6 w-16 rounded-full apple-shimmer mx-auto" />
                      </td>
                      <td className="p-4 text-center">
                        <div className="h-7 w-20 rounded-lg apple-shimmer mx-auto" />
                      </td>
                    </tr>
                  ))}
                </>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-500">
                    <div className="bg-slate-50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-3">
                      <Briefcase size={28} className="text-slate-400" />
                    </div>
                    <div className="font-bold text-slate-700">No partner companies found</div>
                    <p className="text-xs text-slate-400 mt-1">Try clearing your search query or refresh.</p>
                  </td>
                </tr>
              ) : (
                data.map((sub: any) => (
                  <tr key={sub.id} className="border-b border-slate-100 hover:bg-indigo-50/20 transition-colors">
                    {/* Company Details Clickable */}
                    <td className="p-4">
                      <button
                        onClick={() => {
                          setSelectedSub(sub);
                          setActiveTab('jobs');
                        }}
                        className="text-left group cursor-pointer block"
                        title="Click to view full company profile and posted jobs"
                      >
                        <div className="font-extrabold text-slate-900 group-hover:text-indigo-600 transition flex items-center gap-1.5">
                          <span>{sub.employer?.companyName || 'Unknown Company'}</span>
                          <span className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 border border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white transition font-medium">
                            {sub.employer?.jobs?.length || 0} Jobs
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                          <span>👤 {sub.employer?.contactPerson || 'N/A'}</span>
                          {sub.employer?.contactPhone && (
                            <span>• 📞 {sub.employer.contactPhone}</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 truncate max-w-xs">{sub.employer?.email}</div>
                      </button>
                    </td>

                    <td className="p-4">
                      <div className="inline-block px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-md text-xs font-bold mb-1">
                        {sub.planName}
                      </div>
                      <div className="text-sm font-black text-slate-800">₹{sub.amount}</div>
                    </td>

                    <td className="p-4 text-center">
                      <div className="text-xs text-slate-700">
                        Jobs: <span className="font-bold text-indigo-600">{sub.jobsUsed}/{sub.jobsAllowed}</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Resumes: <span className="font-medium">{sub.resumeViewsUsed}/{sub.resumeViewsAllowed}</span>
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="text-xs font-mono text-slate-700 bg-slate-100 px-2 py-1 rounded w-fit border border-slate-200/60">
                        {sub.razorpayPaymentId || 'N/A'}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {new Date(sub.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </td>

                    <td className="p-4 text-center">
                      <div className="text-xs text-slate-700 font-semibold">
                        {new Date(sub.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </td>

                    <td className="p-4 text-center">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <CheckCircle size={12} /> {sub.status.toUpperCase()}
                      </span>
                    </td>

                    {/* Action Button */}
                    <td className="p-4 text-center">
                      <button
                        onClick={() => {
                          setSelectedSub(sub);
                          setActiveTab('jobs');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-lg text-xs font-bold border border-indigo-200 transition cursor-pointer shadow-2xs whitespace-nowrap"
                      >
                        <Eye size={13} /> View Jobs
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50">
            <div className="text-xs text-slate-500">
              Showing page <span className="font-bold text-slate-700">{pagination.page}</span> of <span className="font-bold text-slate-700">{pagination.totalPages}</span>
              <span className="ml-2 font-medium">({pagination.total} total companies)</span>
            </div>
            <div className="flex gap-2">
              <button 
                disabled={pagination.page === 1}
                onClick={() => fetchPaidCompanies(pagination.page - 1, search)}
                className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button 
                disabled={pagination.page === pagination.totalPages}
                onClick={() => fetchPaidCompanies(pagination.page + 1, search)}
                className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          COMPANY DETAILS & POSTED JOBS MODAL
          ========================================================================= */}
      {selectedSub && emp && (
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
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-2xl shadow-lg border border-white/20 shrink-0">
                    {emp.companyName ? emp.companyName.charAt(0).toUpperCase() : 'C'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl sm:text-2xl font-black tracking-tight">{emp.companyName}</h2>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        <ShieldCheck size={12} /> Verified Partner
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-300 mt-1 flex-wrap">
                      <span>🏷️ {emp.industry || 'General Industry'}</span>
                      {emp.address && <span>• 📍 {cleanLocation(emp.address)}</span>}
                      {emp.gstNumber && <span>• GST: <span className="font-mono text-indigo-300">{emp.gstNumber}</span></span>}
                    </div>
                  </div>
                </div>

                {/* Active Plan Pill */}
                <div className="bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2 rounded-xl text-right">
                  <div className="text-[10px] uppercase tracking-wider text-indigo-300 font-bold">Active Plan</div>
                  <div className="text-base font-extrabold text-white">{selectedSub.planName}</div>
                  <div className="text-xs text-emerald-400 font-bold">₹{selectedSub.amount} • Valid till {new Date(selectedSub.expiresAt).toLocaleDateString()}</div>
                </div>
              </div>

              {/* Quick Contact Bar */}
              <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-3 text-xs">
                {emp.contactPerson && (
                  <span className="bg-white/10 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                    👤 <strong className="text-white">{emp.contactPerson}</strong>
                  </span>
                )}
                {emp.contactPhone && (
                  <>
                    <a 
                      href={`tel:${emp.contactPhone}`} 
                      className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-white transition"
                    >
                      <Phone size={13} className="text-emerald-400" /> {emp.contactPhone}
                    </a>
                    <a 
                      href={getWhatsAppLink(emp.contactPhone, emp.companyName)} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="bg-emerald-600/40 hover:bg-emerald-600/60 border border-emerald-500/30 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-emerald-200 transition"
                    >
                      <MessageCircle size={13} /> Chat on WhatsApp
                    </a>
                  </>
                )}
                {emp.email && (
                  <a 
                    href={`mailto:${emp.email}`} 
                    className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-white transition"
                  >
                    <Mail size={13} className="text-sky-400" /> {emp.email}
                  </a>
                )}
                {emp.website && (
                  <a 
                    href={emp.website.startsWith('http') ? emp.website : `https://${emp.website}`} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-indigo-200 transition"
                  >
                    <Globe size={13} /> Website <ExternalLink size={11} />
                  </a>
                )}
              </div>
            </div>

            {/* Modal Tabs Bar (Apple Segmented Tray) */}
            <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 bg-slate-50/80">
              <div className="apple-segmented-tray">
                <button
                  type="button"
                  onClick={() => setActiveTab('jobs')}
                  className={`apple-segmented-item ${activeTab === 'jobs' ? 'active' : ''}`}
                >
                  <Briefcase size={15} /> <span>Posted Jobs</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold transition-colors ${
                    activeTab === 'jobs' ? 'bg-indigo-600/10 text-indigo-600' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {postedJobs.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className={`apple-segmented-item ${activeTab === 'profile' ? 'active' : ''}`}
                >
                  <Building2 size={15} /> <span>Company Profile</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('plans')}
                  className={`apple-segmented-item ${activeTab === 'plans' ? 'active' : ''}`}
                >
                  <FileText size={15} /> <span>Subscriptions & Usage</span>
                </button>
              </div>

              {activeTab === 'jobs' && postedJobs.length > 3 && (
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Filter jobs..."
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    className="pl-8 pr-3 py-1 bg-white border border-slate-200 rounded-lg text-xs w-44 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              )}
            </div>

            {/* Modal Body Content */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
              {/* TAB 1: POSTED JOBS */}
              {activeTab === 'jobs' && (
                <div className="space-y-4">
                  {filteredJobs.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-8">
                      <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-400 flex items-center justify-center mx-auto mb-3">
                        <Briefcase size={28} />
                      </div>
                      <h3 className="font-extrabold text-slate-800 text-base">
                        {jobSearch ? 'No jobs match your filter' : 'No jobs posted yet'}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        {jobSearch 
                          ? 'Try changing your search keywords.' 
                          : `${emp.companyName} has not posted any active job vacancies under this account yet.`}
                      </p>
                    </div>
                  ) : (
                    filteredJobs.map((job: any) => {
                      let parsedSkills: string[] = [];
                      try {
                        if (job.skills) {
                          const p = JSON.parse(job.skills);
                          if (Array.isArray(p)) parsedSkills = p;
                        }
                      } catch {
                        parsedSkills = job.skills ? job.skills.split(',').map((s: string) => s.trim()) : [];
                      }

                      const isExpanded = expandedJobId === job.id;

                      return (
                        <div 
                          key={job.id} 
                          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-indigo-300 transition"
                        >
                          {/* Job Header */}
                          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-black text-slate-900 text-base sm:text-lg">{job.title}</h3>
                                <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                                  job.status === 'active' 
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}>
                                  {job.status || 'Active'}
                                </span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase">
                                  {job.jobType || 'Full-time'}
                                </span>
                              </div>
                              <div className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                                <span>📁 <strong>Field:</strong> {job.field || 'General'}</span>
                                <span>• 👥 <strong>Openings:</strong> {job.openings || 1}</span>
                                <span>• 📅 <strong>Posted:</strong> {new Date(job.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                              </div>
                            </div>

                            {/* Salary & Location Badge */}
                            <div className="text-right">
                              <div className="text-sm font-black text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
                                {job.salaryRange || 'Best in Industry'}
                              </div>
                            </div>
                          </div>

                          {/* Key Details Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/60 text-xs mb-3">
                            <div className="flex items-center gap-2 text-slate-700">
                              <MapPin size={14} className="text-indigo-500 shrink-0" />
                              <span className="truncate"><strong>Location:</strong> {cleanLocation(job.location)}</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-700">
                              <Clock size={14} className="text-indigo-500 shrink-0" />
                              <span><strong>Experience:</strong> {job.experience || 'Not specified'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-700">
                              <Briefcase size={14} className="text-indigo-500 shrink-0" />
                              <span><strong>Department:</strong> {job.field || 'General'}</span>
                            </div>
                          </div>

                          {/* Skills Tags */}
                          {parsedSkills.length > 0 && (
                            <div className="mb-3">
                              <div className="text-[11px] font-bold text-slate-500 mb-1.5">Required Skills:</div>
                              <div className="flex flex-wrap gap-1.5">
                                {parsedSkills.map((sk, idx) => (
                                  <span key={idx} className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200 font-medium">
                                    {sk}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* HR Contact details on this Job */}
                          {(job.hrName || job.hrPhone || job.hrEmail) && (
                            <div className="mb-3 p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 flex flex-wrap items-center gap-3 text-xs text-slate-700">
                              <span className="font-bold text-indigo-900">Job HR Contact:</span>
                              {job.hrName && <span>👤 {job.hrName}</span>}
                              {job.hrPhone && <span>📞 {job.hrPhone}</span>}
                              {job.hrEmail && <span>✉️ {job.hrEmail}</span>}
                              {job.hrWhatsapp && (
                                <a 
                                  href={`https://api.whatsapp.com/send?phone=${job.hrWhatsapp.replace(/[^0-9]/g, '')}`} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
                                >
                                  <MessageCircle size={12} /> WhatsApp
                                </a>
                              )}
                            </div>
                          )}

                          {/* Job Description Collapsible */}
                          {job.description && (
                            <div>
                              <button
                                type="button"
                                onClick={() => setExpandedJobId(isExpanded ? null : job.id)}
                                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                              >
                                {isExpanded ? 'Hide Description' : 'View Full Job Description'}
                                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                              </button>

                              {isExpanded && (
                                <div className="mt-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap font-sans">
                                  {job.description}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 2: COMPANY PROFILE & CONTACTS */}
              {activeTab === 'profile' && (
                <div className="space-y-4">
                  {/* Overview Card */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                      <Building2 size={18} className="text-indigo-600" /> Complete Company Profile
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-400 font-semibold mb-1">Company Registered Name</div>
                        <div className="font-extrabold text-slate-900 text-sm">{emp.companyName}</div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-400 font-semibold mb-1">Industry / Sector</div>
                        <div className="font-extrabold text-slate-900 text-sm">{emp.industry || 'Not specified'}</div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-400 font-semibold mb-1">GST / Tax Registration Number</div>
                        <div className="font-mono font-bold text-slate-900 text-sm">{emp.gstNumber || 'Not provided'}</div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-400 font-semibold mb-1">Official Website</div>
                        {emp.website ? (
                          <a 
                            href={emp.website.startsWith('http') ? emp.website : `https://${emp.website}`} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="font-bold text-indigo-600 hover:underline flex items-center gap-1 text-sm"
                          >
                            {emp.website} <ExternalLink size={12} />
                          </a>
                        ) : (
                          <div className="text-slate-400">None provided</div>
                        )}
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 md:col-span-2">
                        <div className="text-slate-400 font-semibold mb-1">Full Office Address</div>
                        <div className="font-medium text-slate-800 leading-relaxed text-sm">{cleanLocation(emp.address) || 'Not specified'}</div>
                      </div>

                      {emp.about && (
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 md:col-span-2">
                          <div className="text-slate-400 font-semibold mb-1">About Company</div>
                          <div className="text-slate-700 leading-relaxed whitespace-pre-wrap">{emp.about}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Primary Contact Person Card */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                      <Users size={18} className="text-indigo-600" /> Authorized Contact Person
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-400 font-semibold mb-1">Contact Person</div>
                        <div className="font-bold text-slate-900 text-sm">{emp.contactPerson || 'Not provided'}</div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-400 font-semibold mb-1">Contact Phone</div>
                        <div className="font-bold text-slate-900 text-sm">{emp.contactPhone || 'Not provided'}</div>
                        {emp.contactPhone && (
                          <div className="mt-2 flex gap-2">
                            <a 
                              href={`tel:${emp.contactPhone}`} 
                              className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-[11px] font-bold hover:bg-indigo-100"
                            >
                              Call
                            </a>
                            <a 
                              href={getWhatsAppLink(emp.contactPhone, emp.companyName)} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded text-[11px] font-bold hover:bg-emerald-100"
                            >
                              WhatsApp
                            </a>
                          </div>
                        )}
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-400 font-semibold mb-1">Email Address</div>
                        <div className="font-bold text-slate-900 text-sm truncate">{emp.email || 'Not provided'}</div>
                        {emp.email && (
                          <div className="mt-2">
                            <a 
                              href={`mailto:${emp.email}`} 
                              className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-[11px] font-bold hover:bg-indigo-100"
                            >
                              Send Email
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: SUBSCRIPTIONS & USAGE */}
              {activeTab === 'plans' && (
                <div className="space-y-4">
                  {/* Current Active Subscription */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                      <FileText size={18} className="text-indigo-600" /> Active Subscription Details
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                        <div className="text-slate-500 font-semibold mb-1">Plan Package</div>
                        <div className="font-black text-indigo-900 text-base">{selectedSub.planName}</div>
                        <div className="text-xs text-indigo-600 font-bold mt-1">₹{selectedSub.amount}</div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-500 font-semibold mb-1">Razorpay Payment ID</div>
                        <div className="font-mono font-bold text-slate-800 text-xs break-all">{selectedSub.razorpayPaymentId || 'N/A'}</div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-500 font-semibold mb-1">Activated On</div>
                        <div className="font-bold text-slate-800 text-sm">
                          {new Date(selectedSub.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-slate-500 font-semibold mb-1">Valid Until (Expires)</div>
                        <div className="font-bold text-emerald-700 text-sm">
                          {new Date(selectedSub.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </div>
                    </div>

                    {/* Progress Bars for Job & Resume Quotas */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70">
                        <div className="flex justify-between items-center text-xs font-bold mb-1.5">
                          <span className="text-slate-700">Job Postings Quota</span>
                          <span className="text-indigo-600">{selectedSub.jobsUsed} / {selectedSub.jobsAllowed} Used</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.round(((selectedSub.jobsUsed || 0) / (selectedSub.jobsAllowed || 1)) * 100))}%` }}
                          />
                        </div>
                      </div>

                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70">
                        <div className="flex justify-between items-center text-xs font-bold mb-1.5">
                          <span className="text-slate-700">Resume / CV Views Quota</span>
                          <span className="text-indigo-600">{selectedSub.resumeViewsUsed} / {selectedSub.resumeViewsAllowed} Used</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.round(((selectedSub.resumeViewsUsed || 0) / Math.max(1, selectedSub.resumeViewsAllowed || 1)) * 100))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Past / All Subscriptions of this Employer */}
                  {emp.subscriptions && emp.subscriptions.length > 0 && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                      <h4 className="font-black text-slate-800 text-sm">Package Purchase History ({emp.subscriptions.length})</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500 font-bold">
                              <th className="py-2">Plan</th>
                              <th className="py-2">Amount</th>
                              <th className="py-2">Payment ID</th>
                              <th className="py-2">Activated</th>
                              <th className="py-2">Expires</th>
                              <th className="py-2 text-center">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {emp.subscriptions.map((s: any) => (
                              <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                                <td className="py-2.5 font-bold text-slate-800">{s.planName}</td>
                                <td className="py-2.5 font-semibold text-slate-700">₹{s.amount}</td>
                                <td className="py-2.5 font-mono text-slate-500">{s.razorpayPaymentId || 'N/A'}</td>
                                <td className="py-2.5 text-slate-600">{new Date(s.createdAt).toLocaleDateString()}</td>
                                <td className="py-2.5 text-slate-600">{new Date(s.expiresAt).toLocaleDateString()}</td>
                                <td className="py-2.5 text-center">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    s.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                                  }`}>
                                    {s.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-white flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedSub(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
