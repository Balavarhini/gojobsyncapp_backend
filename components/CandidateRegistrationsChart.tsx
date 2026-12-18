'use client';

import { useState, useEffect } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { Loader2, Mail, Phone, MapPin, User, Calendar, ShieldAlert, Download, MessageSquare, CheckSquare, X, Send, CheckCircle, Check, Search } from 'lucide-react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { parseLocation } from '@/lib/parseLocation';

export default function CandidateRegistrationsChart() {
  const [data, setData] = useState<{ date: string; count: number }[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [totalPortal, setTotalPortal] = useState(0);
  const [totalBulk, setTotalBulk] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [profileModal, setProfileModal] = useState<any | null>(null);
  const [bulkAction, setBulkAction] = useState<'email' | 'whatsapp' | null>(null);
  
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  // Search & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Pre-filled message templates
  const PROFILE_COMPLETE_SUBJECT = 'Complete Your Profile on GoJobSync – Get Noticed by Top Recruiters!';
  const PROFILE_COMPLETE_EMAIL = `Dear Candidate,

Thank you for registering on GoJobSync!

To help our recruitment team match you with the right job opportunities, we kindly request you to complete your profile on our portal.

Please log in and update the following details:
✅ Upload your latest Resume
✅ Add your Skills
✅ Fill in your Work Experience
✅ Add your Education details
✅ Set your Expected Salary & Preferred Locations

🔗 Complete Your Profile Now: https://www.gojobsync.com/careers/profile

A complete profile significantly increases your chances of getting shortlisted for relevant positions.

For any assistance, feel free to reach out to us.

Warm Regards,
HR Team – The JobSync
Mobile: +91 97895 69391
Email: hr@thejobsync.com
Website: https://www.gojobsync.com`;

  const PROFILE_COMPLETE_WA = `Dear Candidate,

Thank you for registering on *GoJobSync*! 🎉

To help us match you with the best job opportunities, please complete your profile on our portal:

✅ Upload Resume
✅ Add Skills
✅ Work Experience
✅ Education Details
✅ Expected Salary & Preferred Location

🔗 *Complete Profile:* https://www.gojobsync.com/careers/profile

A complete profile gets you shortlisted faster!

For help, contact us:
📞 +91 97895 69391
📧 hr@thejobsync.com

Regards,
HR Team – The JobSync`;

  useEffect(() => {
    fetch('/api/admin/candidate-registrations')
      .then(async res => {
        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(d.message || d.error || 'Failed to fetch stats');
        }
        return d;
      })
      .then(d => {
        setData(d.chartData || []);
        setCandidates(d.candidates || []);
        setTotalPortal(d.totalPortalRegistrations || 0);
        setTotalBulk(d.totalBulkUploaded || 0);
        setLoading(false);
      })
      .catch(e => {
        setError(e.message || 'Failed to fetch stats');
        setLoading(false);
      });
  }, []);

  const calculateProfileScore = (c: any) => {
    let locValid = false;
    try {
      if (c.location && c.location.startsWith('{')) {
        const loc = JSON.parse(c.location);
        if (loc.state && loc.city) locValid = true;
      } else if (c.location && c.location !== 'NA') {
        locValid = true;
      }
    } catch {}

    let eduValid = false;
    let cgpaValid = false;
    try {
      if (c.education && c.education.startsWith('[')) {
        const edu = JSON.parse(c.education);
        if (Array.isArray(edu) && edu.length > 0 && edu[0].degree && edu[0].college) eduValid = true;
        if (Array.isArray(edu) && edu.length > 0 && edu[0].cgpa) cgpaValid = true;
      } else if (c.education && c.education !== 'NA') {
        eduValid = true;
      }
    } catch {}

    let expValid = false;
    try {
      if (c.experience && c.experience.startsWith('[')) {
        const exp = JSON.parse(c.experience);
        if (Array.isArray(exp) && exp.length > 0 && (exp[0].company || exp[0].role)) expValid = true;
      } else if (c.experience && c.experience !== 'NA') {
        expValid = true;
      }
    } catch {}

    let skillsValid = false;
    try {
      if (Array.isArray(c.skills) && c.skills.length > 0) skillsValid = true;
      else if (typeof c.skills === 'string' && c.skills.startsWith('[')) {
        const skills = JSON.parse(c.skills);
        if (Array.isArray(skills) && skills.length > 0) skillsValid = true;
      } else if (c.skills && c.skills !== 'NA') {
        skillsValid = true;
      }
    } catch {}

    const conditions = [
      c.name, c.email, c.phone, c.gender, c.headline, c.summary,
      locValid, eduValid, skillsValid, (expValid || cgpaValid),
      (c.hasResume || c.resumeUrl), c.preferredRoles
    ];
    
    const filled = conditions.filter(Boolean).length;
    return Math.round((filled / conditions.length) * 100);
  };

  const exportToExcel = () => {
    try {
      const dataToExport = filteredCandidates.length > 0 ? filteredCandidates : candidates;
      const exportData = dataToExport.map(c => ({
        Name: c.name || 'Unknown',
        Email: c.email || '',
        Phone: c.phone || '',
        Location: parseLocation(c.location),
        Verified: c.isVerified ? 'Yes' : 'No',
        'Registered On': new Date(c.createdAt).toLocaleDateString()
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Candidates');
      XLSX.writeFile(wb, 'Registered_Candidates.xlsx');
      toast.success(`Exported ${exportData.length} candidates successfully!`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to export Excel.');
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedCandidates(filteredCandidates.map(c => c.id));
    } else {
      setSelectedCandidates([]);
    }
  };

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedCandidates(prev => 
      prev.includes(id) ? prev.filter(candId => candId !== id) : [...prev, id]
    );
  };

  const openProfileModal = async (c: any) => {
    setProfileModal({ ...c, isLoadingDetails: true });
    try {
      const res = await fetch(`/api/admin/candidate-details?id=${c.id}`);
      if (res.ok) {
        const data = await res.json();
        setProfileModal({ ...c, ...data.candidate, isLoadingDetails: false });
      } else {
        setProfileModal({ ...c, isLoadingDetails: false, fetchError: true });
      }
    } catch (e) {
      setProfileModal({ ...c, isLoadingDetails: false, fetchError: true });
    }
  };

  const submitBulkAction = async () => {
    if (!message) return toast.error('Message cannot be empty');
    if (bulkAction === 'email' && !subject) return toast.error('Subject is required');
    
    setSending(true);
    try {
      const selectedData = candidates.filter(c => selectedCandidates.includes(c.id));
      
      if (bulkAction === 'email') {
        const emails = selectedData.map(c => c.email).filter(Boolean);
        setProgress({ current: 0, total: emails.length });
        
        let sentCount = 0;
        const batchSize = 10;
        
        for (let i = 0; i < emails.length; i += batchSize) {
          const batch = emails.slice(i, i + batchSize);
          await fetch('/api/send-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ toEmail: batch, subject, message })
          });
          sentCount += batch.length;
          setProgress({ current: sentCount, total: emails.length });
        }
        
        toast.success(`Emails sent to ${sentCount} candidates`);
      } else if (bulkAction === 'whatsapp') {
        let sentCount = 0;
        setProgress({ current: 0, total: selectedData.length });
        for (const c of selectedData) {
          if (c.phone) {
            const res = await fetch('/api/whatsapp/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ phone: c.phone, message })
            });
            if (res.ok) sentCount++;
          }
          setProgress({ current: sentCount + 1, total: selectedData.length });
        }
        toast.success(`WhatsApp messages sent to ${sentCount} candidates`);
      }
      setBulkAction(null);
      setSubject('');
      setMessage('');
      setSelectedCandidates([]);
      setProgress({ current: 0, total: 0 });
    } catch (error: any) {
      toast.error(error.message || 'Failed to send messages');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center bg-white rounded-xl shadow-sm border border-slate-200">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 items-center justify-center bg-white rounded-xl shadow-sm border border-slate-200">
        <p className="text-red-500">Error loading chart: {error}</p>
      </div>
    );
  }

  const total = data.reduce((sum, d) => sum + d.count, 0);

  const filteredCandidates = candidates.filter(c => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = (c.name || '').toLowerCase().includes(q);
    const emailMatch = (c.email || '').toLowerCase().includes(q);
    const phoneMatch = (c.phone || '').includes(q);
    const locStr = (parseLocation(c.location) || '').toLowerCase();
    const locMatch = locStr.includes(q);
    return nameMatch || emailMatch || phoneMatch || locMatch;
  });

  const totalPages = Math.ceil(filteredCandidates.length / itemsPerPage) || 1;
  const paginatedCandidates = filteredCandidates.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-800">Candidate Registrations (Last 30 Days)</h2>
          <p className="text-sm text-slate-500">Total new candidates: <span className="font-semibold text-blue-600">{total}</span></p>
        </div>
        
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis 
                dataKey="date" 
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
                tickFormatter={(val) => {
                  const date = new Date(val);
                  return `${date.getDate()} ${date.toLocaleString('default', { month: 'short' })}`;
                }}
                minTickGap={20}
              />
              <YAxis 
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
                allowDecimals={false}
              />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                labelFormatter={(val) => new Date(val).toLocaleDateString()}
              />
              <Area 
                type="monotone" 
                dataKey="count" 
                stroke="#3b82f6" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorCount)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-slate-50">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <User size={18} className="text-blue-500" />
              Recent Candidate Details
            </h2>
            <div className="flex gap-2">
              <span className="text-xs font-semibold px-2 py-1 bg-blue-100 text-blue-700 rounded-full border border-blue-200">
                {totalPortal} Portal Registered
              </span>
              <span className="text-xs font-semibold px-2 py-1 bg-green-100 text-green-700 rounded-full border border-green-200">
                {totalBulk} Bulk Uploaded
              </span>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-60 min-w-[200px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search candidates..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-7 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-700 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  onClick={() => { setSearchQuery(''); setCurrentPage(1); }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Per Page Select */}
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-medium cursor-pointer"
              title="Items per page"
            >
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
              <option value={200}>200 / page</option>
            </select>

            {selectedCandidates.length > 0 && (
              <>
                <button 
                  onClick={() => {
                    setBulkAction('email');
                    setSubject(PROFILE_COMPLETE_SUBJECT);
                    setMessage(PROFILE_COMPLETE_EMAIL);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-lg shadow-sm transition-all"
                >
                  <Mail size={16} /> Bulk Email ({selectedCandidates.length})
                </button>
                <button 
                  onClick={() => {
                    setBulkAction('whatsapp');
                    setMessage(PROFILE_COMPLETE_WA);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  <MessageSquare size={16} /> Bulk WhatsApp ({selectedCandidates.length})
                </button>
              </>
            )}
            <button 
              onClick={exportToExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-medium rounded-lg transition-colors"
            >
              <Download size={16} /> Export Excel
            </button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white text-slate-400 text-xs uppercase tracking-wider">
                <th className="p-4 font-semibold border-b border-slate-100 w-10">
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll} 
                    checked={paginatedCandidates.length > 0 && paginatedCandidates.every(c => selectedCandidates.includes(c.id))}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </th>
                <th className="p-4 font-semibold border-b border-slate-100">#</th>
                <th className="p-4 font-semibold border-b border-slate-100">Candidate Info</th>
                <th className="p-4 font-semibold border-b border-slate-100">Profile Score</th>
                <th className="p-4 font-semibold border-b border-slate-100">Location</th>
                <th className="p-4 font-semibold border-b border-slate-100">Registered On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredCandidates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    {searchQuery ? 'No candidates matching search.' : 'No candidates registered in the last 30 days.'}
                  </td>
                </tr>
              ) : (
                paginatedCandidates.map((c, i) => {
                  const rowNumber = (currentPage - 1) * itemsPerPage + i + 1;
                  return (
                    <tr 
                      key={c.id || i} 
                      onClick={() => openProfileModal(c)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="p-4" onClick={(e) => e.stopPropagation()}>
                        <input 
                          type="checkbox" 
                          checked={selectedCandidates.includes(c.id)}
                          onChange={(e) => toggleSelect(c.id, e as any)}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>
                      <td className="p-4 text-slate-400 text-xs font-mono">{rowNumber}</td>
                      <td className="p-4">
                        <div className="font-semibold text-slate-800 flex items-center gap-2">
                          {c.name || 'Unknown'}
                          {c.isVerified && <span className="w-2 h-2 rounded-full bg-green-500" title="Verified"></span>}
                          {(c.isPaid || c.hasResumePackage || c.hasPortfolioPackage) && (
                            <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded-full border border-green-200">
                              Paid
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 text-xs mt-1 flex items-center gap-1">
                          <Mail size={12} /> {c.email}
                        </div>
                        <div className="text-slate-500 text-xs mt-1 flex items-center gap-1">
                          <Phone size={12} /> {c.phone}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-2 shadow-inner">
                            <div className={`h-2 rounded-full ${calculateProfileScore(c) === 100 ? 'bg-green-500' : calculateProfileScore(c) > 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${calculateProfileScore(c)}%` }}></div>
                          </div>
                          <span className="text-xs font-bold text-gray-700">{calculateProfileScore(c)}%</span>
                        </div>
                      </td>
                      <td className="p-4 text-slate-600">
                        <span className="flex items-center gap-1"><MapPin size={14} className="text-slate-400"/> {parseLocation(c.location) || <span className="text-slate-400 italic">Not specified</span>}</span>
                      </td>
                      <td className="p-4 text-slate-600">
                        <div className="flex items-center gap-1">
                          <Calendar size={14} className="text-slate-400" />
                          {new Date(c.createdAt).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          {new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {filteredCandidates.length > 0 && (
          <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-slate-500">
              Showing <span className="font-semibold text-slate-700">{(currentPage - 1) * itemsPerPage + 1}</span>–<span className="font-semibold text-slate-700">{Math.min(currentPage * itemsPerPage, filteredCandidates.length)}</span> of <span className="font-semibold text-slate-700">{filteredCandidates.length}</span> candidates
              {searchQuery && filteredCandidates.length !== candidates.length && (
                <span className="text-xs text-slate-400 ml-1.5">
                  (filtered from {candidates.length} total)
                </span>
              )}
            </p>
            <div className="flex items-center gap-1">
              {totalPages > 7 && (
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-medium text-slate-600"
                  title="First Page"
                >
                  « First
                </button>
              )}
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← Prev
              </button>
              {Array.from({ length: Math.min(totalPages, 7) }, (_, idx) => {
                let pageNum: number;
                if (totalPages <= 7) {
                  pageNum = idx + 1;
                } else if (currentPage <= 4) {
                  pageNum = idx + 1;
                } else if (currentPage >= totalPages - 3) {
                  pageNum = totalPages - 6 + idx;
                } else {
                  pageNum = currentPage - 3 + idx;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      currentPage === pageNum
                        ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-600'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next →
              </button>
              {totalPages > 7 && (
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-medium text-slate-600"
                  title="Last Page"
                >
                  Last »
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Profile Modal */}
      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800">Candidate Profile</h3>
              <button onClick={() => setProfileModal(null)} className="text-slate-500 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex flex-col md:flex-row flex-1 overflow-hidden min-h-[400px]">
              {/* Left Column: Details */}
              <div className="w-full md:w-1/3 p-6 overflow-y-auto border-r border-slate-100 space-y-6">
                <div>
                  <h4 className="text-xl font-bold text-slate-800">{profileModal.name || 'Unknown'}</h4>
                  <p className="text-sm text-slate-500 mt-1">{profileModal.headline || 'No headline provided'}</p>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Mail size={16} className="text-slate-400" />
                    <span className="text-sm">{profileModal.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone size={16} className="text-slate-400" />
                    <span className="text-sm">{profileModal.phone || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                     <MapPin size={16} className="text-slate-400" />
                     <span className="text-sm">
                       {parseLocation(profileModal.location) || 'Not specified'}
                     </span>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-slate-500 font-semibold mb-2">Status</p>
                  {profileModal.isVerified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                      <CheckCircle size={14}/> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-semibold rounded-full">
                      Pending Verification
                    </span>
                  )}
                </div>

                {profileModal.skills && profileModal.skills !== '[]' && (
                  <div>
                    <p className="text-sm text-slate-500 font-semibold mb-2">Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {(() => {
                        try {
                          return JSON.parse(profileModal.skills).map((s: string, idx: number) => (
                            <span key={idx} className="bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded-md font-medium">
                              {s}
                            </span>
                          ));
                        } catch {
                          return <span className="text-sm text-slate-600">{profileModal.skills}</span>;
                        }
                      })()}
                    </div>
                  </div>
                )}
                
                {profileModal.experience && profileModal.experience !== '[]' && (
                  <div>
                    <p className="text-sm text-slate-500 font-semibold mb-2">Experience</p>
                    <div className="space-y-3">
                      {(() => {
                        try {
                          const expList = JSON.parse(profileModal.experience);
                          if (Array.isArray(expList)) {
                            return expList.map((exp, idx) => (
                              <div key={idx} className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <p className="font-semibold text-slate-800 text-sm">{exp.role || 'Role'}</p>
                                <p className="text-slate-600 text-xs">{exp.company || 'Company'}</p>
                                {(exp.from || exp.to) && (
                                  <p className="text-slate-400 text-xs mt-1">
                                    {exp.from || ''} {exp.from && exp.to ? '-' : ''} {exp.to || ''}
                                  </p>
                                )}
                              </div>
                            ));
                          }
                          return <p className="text-sm text-slate-700">{profileModal.experience}</p>;
                        } catch {
                          return <p className="text-sm text-slate-700">{profileModal.experience}</p>;
                        }
                      })()}
                    </div>
                  </div>
                )}
                
                {profileModal.education && profileModal.education !== '[]' && (
                  <div>
                    <p className="text-sm text-slate-500 font-semibold mb-2">Education</p>
                    <div className="space-y-3">
                      {(() => {
                        try {
                          const eduList = JSON.parse(profileModal.education);
                          if (Array.isArray(eduList)) {
                            return eduList.map((edu, idx) => (
                              <div key={idx} className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <p className="font-semibold text-slate-800 text-sm">{edu.degree || 'Degree'}</p>
                                <p className="text-slate-600 text-xs">{edu.college || 'College'}</p>
                                <div className="flex gap-3 text-slate-400 text-xs mt-1">
                                  {edu.year && <span>Class of {edu.year}</span>}
                                  {edu.cgpa && <span>• CGPA: {edu.cgpa}</span>}
                                </div>
                              </div>
                            ));
                          }
                          return <p className="text-sm text-slate-700">{profileModal.education}</p>;
                        } catch {
                          return <p className="text-sm text-slate-700">{profileModal.education}</p>;
                        }
                      })()}
                    </div>
                  </div>
                )}
              </div>
              
              {/* Right Column: Resume Iframe */}
              <div className="w-full md:w-2/3 bg-slate-100 flex flex-col relative h-[500px] md:h-auto">
                {profileModal.isLoadingDetails ? (
                  <div className="flex flex-col items-center justify-center h-full text-blue-500 min-h-[400px]">
                    <Loader2 size={48} className="animate-spin mb-4" />
                    <p className="font-medium text-slate-500">Loading Candidate Details...</p>
                  </div>
                ) : profileModal.resumeUrl ? (
                  <iframe 
                    src={profileModal.resumeUrl} 
                    className="w-full h-full border-0"
                    title={`${profileModal.name}'s Resume`}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400 min-h-[400px]">
                    <User size={48} className="mb-4 text-slate-300" />
                    <p className="font-medium text-slate-500">No Resume Uploaded</p>
                  </div>
                )}
              </div>
            </div>
            
          </div>
        </div>
      )}

      {/* Bulk Action Modal */}
      {bulkAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800">
                Send {bulkAction === 'email' ? 'Bulk Email' : 'Bulk WhatsApp'}
              </h3>
              <button onClick={() => {
                setBulkAction(null);
                setSubject('');
                setMessage('');
              }} className="text-slate-500 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 bg-blue-50 text-blue-800 p-2 rounded">
                Sending to <strong>{selectedCandidates.length}</strong> selected candidate(s).
              </p>
              
              {bulkAction === 'email' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                  <input 
                    type="text" 
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    placeholder="Message subject..."
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Message</label>
                <textarea 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 h-32 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="Type your message here..."
                ></textarea>
              </div>
              
              <button 
                onClick={submitBulkAction}
                disabled={sending}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                {sending ? `Sending... (${progress.current}/${progress.total})` : 'Send Message'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
