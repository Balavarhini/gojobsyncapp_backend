"use client";
import { useState } from "react";
import { Search, Code, CheckCircle, XCircle, Building2, User } from "lucide-react";
import { updateProgrammingScore, advanceToInterview, rejectFromProgramming } from "./actions";

export default function ProgrammingClient({ students, drives }: { students: any[], drives: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [driveFilter, setDriveFilter] = useState("all");
  const [loading, setLoading] = useState<string | null>(null);

  // Filter students: only show those who have passed Technical Screening
  const eligibleStudents = students.filter(s => 
    s.technicalRecord && (s.technicalRecord.status === "Screening Passed" || s.technicalRecord.status === "Programming Passed")
  );

  const filteredStudents = eligibleStudents.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDrive = driveFilter === "all" || student.driveId === driveFilter;
    return matchesSearch && matchesDrive;
  });

  const handleScoreChange = async (studentId: string, value: string) => {
    const score = parseInt(value);
    if (!isNaN(score)) {
      await updateProgrammingScore(studentId, score);
    }
  };

  const handleAdvance = async (studentId: string) => {
    setLoading(studentId);
    await advanceToInterview(studentId);
    setLoading(null);
  };

  const handleReject = async (studentId: string) => {
    if (confirm("Are you sure you want to reject this candidate?")) {
      setLoading(studentId);
      await rejectFromProgramming(studentId);
      setLoading(null);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Programming Assessments</h1>
          <p className="text-gray-500">Grade coding tests and advance candidates to the Technical Interview.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select 
            value={driveFilter} 
            onChange={(e) => setDriveFilter(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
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
              placeholder="Search by name..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-full md:w-64"
            />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredStudents.map((student) => {
          const isPassed = student.technicalRecord?.status === "Programming Passed";
          
          return (
            <div key={student.id} className={`bg-white rounded-2xl border ${isPassed ? 'border-emerald-200 shadow-emerald-100/50' : 'border-slate-200 shadow-sm'} p-5 relative transition-all`}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                    <User size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">{student.name}</h3>
                    <p className="text-xs text-slate-500">{student.department}</p>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-4 bg-slate-50 p-2 rounded-lg border border-slate-100">
                <Building2 size={12} className="text-slate-400 shrink-0" />
                <span className="truncate">{student.drive.college.name}</span>
              </div>
              
              <div className="mb-5">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Programming Score</label>
                <div className="flex items-center gap-2">
                  <Code size={16} className="text-indigo-500" />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="0-100"
                    defaultValue={student.technicalRecord?.programmingScore || ""}
                    onBlur={(e) => handleScoreChange(student.id, e.target.value)}
                    disabled={isPassed}
                    className="w-24 border border-slate-200 rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50"
                  />
                  <span className="text-xs text-slate-400">/ 100</span>
                </div>
              </div>
              
              {isPassed ? (
                <div className="w-full py-2 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5">
                  <CheckCircle size={14} /> Ready for Interview
                </div>
              ) : (
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleReject(student.id)}
                    disabled={loading === student.id}
                    className="flex-1 py-2 bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition"
                  >
                    <XCircle size={14} /> Reject
                  </button>
                  <button 
                    onClick={() => handleAdvance(student.id)}
                    disabled={loading === student.id}
                    className="flex-1 py-2 bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition"
                  >
                    <CheckCircle size={14} /> Pass
                  </button>
                </div>
              )}
            </div>
          );
        })}
        
        {filteredStudents.length === 0 && (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-200">
            <Code className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="text-slate-500">No candidates available for programming assessment.</p>
          </div>
        )}
      </div>
    </div>
  );
}
