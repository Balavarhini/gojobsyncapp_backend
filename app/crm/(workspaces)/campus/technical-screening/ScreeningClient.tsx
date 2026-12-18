"use client";
import { useState } from "react";
import { Search, Code2, Check, X, Building2 } from "lucide-react";
import { upsertScreeningScore, advanceToProgramming, rejectStudent } from "./actions";

export default function ScreeningClient({ students, drives }: { students: any[], drives: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [driveFilter, setDriveFilter] = useState("all");
  const [loading, setLoading] = useState<string | null>(null);

  // Filter students: only show those who are at least "Shortlisted" or "Selected" in the main pipeline
  // OR if we want to show all, we can show all. Let's just show all for the demo.
  const eligibleStudents = students.filter(s => 
    !s.technicalRecord || (s.technicalRecord.status === "Pending" || s.technicalRecord.status === "Screening Passed")
  );

  const filteredStudents = eligibleStudents.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         student.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDrive = driveFilter === "all" || student.driveId === driveFilter;
    return matchesSearch && matchesDrive;
  });

  const handleScoreChange = async (studentId: string, value: string) => {
    const score = parseInt(value);
    if (!isNaN(score)) {
      await upsertScreeningScore(studentId, score);
    }
  };

  const handleAdvance = async (studentId: string) => {
    setLoading(studentId);
    await advanceToProgramming(studentId);
    setLoading(null);
  };

  const handleReject = async (studentId: string) => {
    if (confirm("Are you sure you want to reject this candidate?")) {
      setLoading(studentId);
      await rejectStudent(studentId);
      setLoading(null);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Technical Screening</h1>
          <p className="text-gray-500">Evaluate basic technical fit and shortlist for programming assessments.</p>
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
              placeholder="Search by name, dept..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-full md:w-64"
            />
          </div>
        </div>
      </div>
      
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                <th className="px-6 py-4 font-semibold">Candidate</th>
                <th className="px-6 py-4 font-semibold">Drive / College</th>
                <th className="px-6 py-4 font-semibold">CGPA</th>
                <th className="px-6 py-4 font-semibold w-40 text-center">Screening Score</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student) => {
                const isPassed = student.technicalRecord?.status === "Screening Passed";
                return (
                  <tr key={student.id} className={`hover:bg-slate-50/80 transition-colors group ${isPassed ? 'bg-indigo-50/30' : ''}`}>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{student.name}</div>
                      <div className="text-xs text-slate-500 mt-1">{student.department}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Building2 size={14} className="text-slate-400 shrink-0" />
                        <span className="font-medium truncate">{student.drive.college.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-slate-700">{student.cgpa}</span>
                    </td>
                    <td className="px-6 py-4">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="0-100"
                        defaultValue={student.technicalRecord?.screeningScore || ""}
                        onBlur={(e) => handleScoreChange(student.id, e.target.value)}
                        disabled={isPassed}
                        className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-center text-sm focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-100 disabled:text-slate-500"
                      />
                    </td>
                    <td className="px-6 py-4 text-right">
                      {isPassed ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-100 text-indigo-700 text-xs font-bold rounded-full">
                          <Check size={14} /> Sent to Programming
                        </span>
                      ) : (
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => handleReject(student.id)} 
                            disabled={loading === student.id}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                            title="Reject"
                          >
                            <X size={18} />
                          </button>
                          <button 
                            onClick={() => handleAdvance(student.id)} 
                            disabled={loading === student.id}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition"
                          >
                            <Code2 size={14} /> Pass
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    No candidates found for screening.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
