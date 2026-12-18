"use client";
import { useState, useEffect } from "react";
import { Search, Download, Eye } from "lucide-react";
import { openResumeSafe, downloadResumeSafe } from "@/lib/resume";

export default function ResumesPage() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 24;

  useEffect(() => {
    fetch("/api/admin/resumes").then(r => r.json()).then(d => { setCandidates(Array.isArray(d) ? d : []); setLoading(false); });
  }, []);

  const handleView = async (candidateId: string) => {
    try {
      await fetch('/api/admin/resumes/track-view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateAccountId: candidateId })
      });
    } catch (error) {
      console.error('Failed to track resume view', error);
    }
  };

  const parseSkills = (skillsStr: string) => {
    try {
      if (!skillsStr) return 'Not specified';
      const parsed = JSON.parse(skillsStr);
      if (Array.isArray(parsed)) {
        if (parsed.length === 0) return 'Not specified';
        return parsed.join(", ");
      }
      return skillsStr;
    } catch {
      return skillsStr;
    }
  };

  const parseLocation = (locStr: string) => {
    if (!locStr) return 'Not specified';
    try {
      const parsed = JSON.parse(locStr);
      if (typeof parsed === 'object' && parsed !== null) {
        const parts = [parsed.city, parsed.state, parsed.country].filter(Boolean);
        return parts.length > 0 ? parts.join(", ") : 'Not specified';
      }
      return locStr;
    } catch {
      return locStr;
    }
  };

  const parseExperience = (expStr: string) => {
    if (!expStr || expStr === "NA") return 'Not specified';
    try {
      const parsed = JSON.parse(expStr);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const latest = parsed[0];
        if (latest.role || latest.company) {
          return `${latest.role || 'Unknown'} at ${latest.company || 'Unknown'}`;
        }
        return 'Not specified';
      }
      return expStr;
    } catch {
      return expStr;
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const filtered = candidates.filter(c => c.name?.toLowerCase().includes(search.toLowerCase()) || c.skills?.toLowerCase().includes(search.toLowerCase()));
  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedCandidates = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Resumes</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search by name or skill..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {paginatedCandidates.length === 0 ? (
          <p className="col-span-full text-center text-gray-400 py-8">No resumes found</p>
        ) : paginatedCandidates.map(c => (
          <div key={c.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-gray-800">{c.name}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{c.email}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${c.status === 'new' ? 'bg-blue-100 text-blue-700' : c.status === 'selected' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                {c.status || 'Active'}
              </span>
            </div>
            <div className="mt-3 space-y-1">
              <p className="text-xs text-gray-500"><span className="font-medium text-gray-700">Experience:</span> {parseExperience(c.experience)}</p>
              <p className="text-xs text-gray-500"><span className="font-medium text-gray-700">Location:</span> {parseLocation(c.location)}</p>
              <p className="text-xs text-gray-500 line-clamp-2"><span className="font-medium text-gray-700">Skills:</span> {parseSkills(c.skills)}</p>
            </div>
            {c.resumeUrl && (
              <div className="mt-3 flex items-center gap-3 pt-2 border-t border-gray-100">
                <button onClick={(e) => { handleView(c.id); openResumeSafe(c.resumeUrl, e); }} className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
                  <Eye size={13} /> Open
                </button>
                <button onClick={(e) => { handleView(c.id); downloadResumeSafe(c.resumeUrl, `${c.name || 'Candidate'}_Resume.pdf`, e); }} className="flex items-center gap-1 text-xs font-semibold text-slate-700 hover:underline">
                  <Download size={13} /> Download
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {totalPages > 1 && (
        <div className="mt-8 flex justify-center items-center gap-4">
          <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition">
            Previous
          </button>
          <span className="text-sm font-semibold text-gray-700">
            Page {currentPage} of {totalPages}
          </span>
          <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition">
            Next
          </button>
        </div>
      )}
    </div>
  );
}
