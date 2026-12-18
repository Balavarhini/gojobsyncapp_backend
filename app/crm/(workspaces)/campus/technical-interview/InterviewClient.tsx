"use client";
import { useState } from "react";
import { Search, UserCircle, Building2, BookOpen, MessageSquare, CheckCircle, XCircle } from "lucide-react";
import { submitInterview } from "./actions";

export default function InterviewClient({ students, drives }: { students: any[], drives: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [driveFilter, setDriveFilter] = useState("all");
  const [loading, setLoading] = useState<string | null>(null);
  
  // State for the active interview form
  const [activeForm, setActiveForm] = useState<{ id: string, score: string, feedback: string } | null>(null);

  // Show students who are ready for interview OR have completed it (Selected/Rejected)
  const eligibleStudents = students.filter(s => 
    s.technicalRecord && 
    (s.technicalRecord.status === "Programming Passed" || 
     s.technicalRecord.status === "Selected" || 
     s.technicalRecord.status === "Rejected")
  );

  const filteredStudents = eligibleStudents.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDrive = driveFilter === "all" || student.driveId === driveFilter;
    return matchesSearch && matchesDrive;
  });

  const handleSubmit = async (studentId: string, decision: "Selected" | "Rejected") => {
    if (!activeForm || activeForm.id !== studentId) return;
    
    const score = parseInt(activeForm.score);
    if (isNaN(score)) return alert("Please enter a valid interview score.");
    if (!activeForm.feedback) return alert("Please provide interview feedback.");
    
    setLoading(studentId);
    await submitInterview(studentId, score, activeForm.feedback, decision);
    setActiveForm(null);
    setLoading(null);
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Technical Interview</h1>
          <p className="text-gray-500">Conduct final technical rounds and make hiring decisions.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select 
            value={driveFilter} 
            onChange={(e) => setDriveFilter(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 outline-none"
          >
            <option value="all">All Campus Drives</option>
            {drives.map(d => (
              <option key={d.id} value={d.id}>{d.college.name} ({d.date})</option>
            ))}
          </select>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search candidate..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 outline-none w-full md:w-64"
            />
          </div>
        </div>
      </div>
      
      <div className="space-y-4">
        {filteredStudents.map((student) => {
          const isDone = student.technicalRecord.status === "Selected" || student.technicalRecord.status === "Rejected";
          const isSelected = student.technicalRecord.status === "Selected";
          const isActive = activeForm?.id === student.id;
          
          return (
            <div key={student.id} className={`bg-white rounded-2xl border ${isDone ? (isSelected ? 'border-emerald-200 bg-emerald-50/10' : 'border-red-200 bg-red-50/10') : 'border-slate-200 hover:border-purple-300'} shadow-sm overflow-hidden transition-all`}>
              <div className="p-5 flex flex-col md:flex-row gap-6">
                
                {/* Candidate Info */}
                <div className="md:w-1/3 shrink-0 border-b md:border-b-0 md:border-r border-slate-100 pb-4 md:pb-0 md:pr-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                      <UserCircle size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg leading-tight">{student.name}</h3>
                      <p className="text-sm text-slate-500">{student.department}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <Building2 size={14} className="text-slate-400" />
                      <span className="font-medium truncate">{student.drive.college.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <BookOpen size={14} className="text-slate-400" />
                      <span>CGPA: <strong className="text-slate-700">{student.cgpa}</strong></span>
                    </div>
                  </div>
                  
                  <div className="mt-4 flex gap-2">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 flex-1 text-center">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Screening</div>
                      <div className="font-bold text-slate-700">{student.technicalRecord.screeningScore || '-'}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 flex-1 text-center">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Programming</div>
                      <div className="font-bold text-slate-700">{student.technicalRecord.programmingScore || '-'}</div>
                    </div>
                  </div>
                </div>
                
                {/* Interview Form / Result */}
                <div className="flex-1">
                  {isDone ? (
                    <div className="h-full flex flex-col justify-center">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-bold text-slate-800 flex items-center gap-2">
                          <MessageSquare size={16} className="text-slate-400" /> Interview Feedback
                        </h4>
                        <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 ${isSelected ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                          {isSelected ? <CheckCircle size={14} /> : <XCircle size={14} />} {student.technicalRecord.status}
                        </div>
                      </div>
                      
                      <p className="text-sm text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-100 whitespace-pre-wrap mb-4">
                        {student.technicalRecord.interviewerFeedback}
                      </p>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Final Score:</span>
                        <span className="text-lg font-black text-slate-800">{student.technicalRecord.interviewScore} / 100</span>
                      </div>
                    </div>
                  ) : isActive ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">Interview Feedback</label>
                        <textarea 
                          rows={3} 
                          placeholder="Provide detailed notes on technical skills, communication, etc."
                          value={activeForm?.feedback || ""}
                          onChange={(e) => activeForm && setActiveForm({...activeForm, feedback: e.target.value})}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none resize-none bg-slate-50 focus:bg-white transition-colors"
                        />
                      </div>
                      <div className="flex items-end justify-between gap-4">
                        <div className="w-1/3">
                          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">Final Score (0-100)</label>
                          <input 
                            type="number" 
                            min="0" max="100"
                            value={activeForm?.score || ""}
                            onChange={(e) => activeForm && setActiveForm({...activeForm, score: e.target.value})}
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none bg-slate-50 focus:bg-white transition-colors"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setActiveForm(null)}
                            className="px-4 py-2 bg-slate-100 text-slate-600 text-sm font-bold rounded-xl hover:bg-slate-200 transition"
                          >
                            Cancel
                          </button>
                          <button 
                            onClick={() => handleSubmit(student.id, "Rejected")}
                            disabled={loading === student.id}
                            className="px-4 py-2 bg-white border-2 border-red-200 text-red-600 text-sm font-bold rounded-xl hover:bg-red-50 hover:border-red-300 transition flex items-center gap-2"
                          >
                            <XCircle size={16} /> Reject
                          </button>
                          <button 
                            onClick={() => handleSubmit(student.id, "Selected")}
                            disabled={loading === student.id}
                            className="px-4 py-2 bg-purple-600 text-white text-sm font-bold rounded-xl hover:bg-purple-700 transition flex items-center gap-2 shadow-sm shadow-purple-200"
                          >
                            <CheckCircle size={16} /> Hire Candidate
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col justify-center items-center">
                      <button 
                        onClick={() => setActiveForm({ id: student.id, score: "", feedback: "" })}
                        className="px-6 py-3 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition shadow-sm flex items-center gap-2"
                      >
                        <MessageSquare size={16} /> Start Technical Interview
                      </button>
                    </div>
                  )}
                </div>
                
              </div>
            </div>
          );
        })}
        
        {filteredStudents.length === 0 && (
          <div className="py-16 text-center bg-white rounded-2xl border border-slate-200">
            <UserCircle className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="font-bold text-slate-700 text-lg">No Candidates Ready for Interview</h3>
            <p className="text-slate-500 mt-1">Candidates must pass the Programming Assessment first.</p>
          </div>
        )}
      </div>
    </div>
  );
}
