"use client";
import { useState } from "react";
import { Search, UserCircle, Briefcase, GraduationCap, MapPin, CheckCircle2, XCircle, Link as LinkIcon, FileText } from "lucide-react";
import { verifyCandidateProfile } from "./actions";

export default function ProfileVerificationClient({ candidates }: { candidates: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState<string | null>(null);

  const filteredCandidates = candidates.filter(c => {
    const matchesSearch = 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      c.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.profileVerificationStatus.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const handleVerify = async (id: string, status: "Verified" | "Rejected" | "Pending") => {
    setLoading(id);
    await verifyCandidateProfile(id, status);
    setLoading(null);
  };

  const safeParse = (str: any, fallback: any) => {
    if (!str) return fallback;
    if (typeof str !== 'string') return str;
    try {
      return JSON.parse(str);
    } catch {
      return fallback;
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Candidate Profile Verification</h1>
          <p className="text-gray-500">Review newly registered candidates to ensure data quality.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search by name or email..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none w-full md:w-64"
            />
          </div>
        </div>
      </div>
      
      <div className="space-y-6">
        {filteredCandidates.map((candidate) => {
          const isPending = candidate.profileVerificationStatus === "Pending";
          const isVerified = candidate.profileVerificationStatus === "Verified";
          const skills = safeParse(candidate.skills, []);
          const experiences = safeParse(candidate.experience, []);
          const educations = safeParse(candidate.education, []);
          const loc = safeParse(candidate.location, null);

          return (
            <div key={candidate.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row">
              <div className="p-6 md:w-2/3 border-b md:border-b-0 md:border-r border-slate-100 flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <UserCircle size={32} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-xl leading-tight">{candidate.name}</h3>
                      <p className="text-sm text-slate-500">{candidate.email} • {candidate.phone}</p>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${isPending ? 'bg-amber-100 text-amber-700' : isVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {candidate.profileVerificationStatus}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 mb-6">
                  <div className="flex items-start gap-3">
                    <Briefcase size={18} className="text-slate-400 mt-1 shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Experience</p>
                      {Array.isArray(experiences) && experiences.length > 0 ? (
                        <div className="space-y-3">
                          {experiences.map((exp: any, i: number) => (
                            <div key={i} className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                              <p className="font-bold text-slate-800 text-sm">{exp.role}</p>
                              <p className="text-sm text-slate-600">{exp.company}</p>
                              <p className="text-xs text-slate-400 mt-1">{exp.from} - {exp.current ? 'Present' : exp.to}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-800">{typeof candidate.experience === 'string' && candidate.experience.startsWith('[') ? 'No experience listed' : candidate.experience || 'N/A'}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <GraduationCap size={18} className="text-slate-400 mt-1 shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Education</p>
                      {Array.isArray(educations) && educations.length > 0 ? (
                        <div className="space-y-3">
                          {educations.map((edu: any, i: number) => (
                            <div key={i} className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                              <p className="font-bold text-slate-800 text-sm">{edu.degree}</p>
                              <p className="text-sm text-slate-600">{edu.college}</p>
                              <p className="text-xs text-slate-400 mt-1">Year: {edu.year} • CGPA: {edu.cgpa}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-800">{typeof candidate.education === 'string' && candidate.education.startsWith('[') ? 'No education listed' : candidate.education || 'N/A'}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin size={18} className="text-slate-400 mt-1 shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Location</p>
                      {loc && typeof loc === 'object' ? (
                        <div className="text-sm text-slate-800">
                          {loc.city && <span>{loc.city}, </span>}
                          {loc.district && <span>{loc.district}, </span>}
                          {loc.state && <span>{loc.state}</span>}
                          {loc.address && <p className="text-xs text-slate-500 mt-1">{loc.address}</p>}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-800">{candidate.location || 'N/A'}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-auto">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill: string, i: number) => (
                      <span key={i} className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 md:w-1/3 bg-slate-50 flex flex-col">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Links & Documents</p>
                <div className="space-y-3 mb-6">
                  {candidate.resumeUrl ? (
                    <a href={candidate.resumeUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                      <FileText size={16} /> View Resume
                    </a>
                  ) : (
                    <p className="text-sm text-slate-400 italic">No resume uploaded</p>
                  )}
                  
                  {candidate.linkedinUrl && (
                    <a href={candidate.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 hover:underline">
                      <LinkIcon size={16} /> LinkedIn Profile
                    </a>
                  )}
                  {candidate.githubUrl && (
                    <a href={candidate.githubUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 hover:underline">
                      <LinkIcon size={16} /> GitHub Profile
                    </a>
                  )}
                  {candidate.portfolioUrl && (
                    <a href={candidate.portfolioUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 hover:underline">
                      <LinkIcon size={16} /> Portfolio Website
                    </a>
                  )}
                </div>

                <div className="mt-auto pt-4 border-t border-slate-200 flex gap-2">
                  {isPending && (
                    <>
                      <button 
                        onClick={() => handleVerify(candidate.id, "Rejected")}
                        disabled={loading === candidate.id}
                        className="flex-1 py-2.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 text-sm font-bold rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
                      >
                        <XCircle size={16} /> Reject
                      </button>
                      <button 
                        onClick={() => handleVerify(candidate.id, "Verified")}
                        disabled={loading === candidate.id}
                        className="flex-1 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 text-sm font-bold rounded-lg flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50"
                      >
                        <CheckCircle2 size={16} /> Verify
                      </button>
                    </>
                  )}
                  {!isPending && (
                    <button 
                      onClick={() => handleVerify(candidate.id, "Pending")}
                      disabled={loading === candidate.id}
                      className="w-full py-2.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-bold rounded-lg flex items-center justify-center transition disabled:opacity-50"
                    >
                      Move to Pending
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredCandidates.length === 0 && (
          <div className="py-16 text-center bg-white rounded-2xl border border-slate-200">
            <UserCircle className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="font-bold text-slate-700 text-lg">No Candidates Found</h3>
            <p className="text-slate-500 mt-1">There are no candidates matching your filter criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
