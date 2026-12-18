"use client";
import { useState } from "react";
import { Building2, Calendar, MoreVertical, GraduationCap, ArrowRight } from "lucide-react";
import { updateStudentStatus } from "./actions";

const PIPELINE_STAGES = ["Registered", "Attended", "Shortlisted", "Selected"];

export default function PipelineClient({ students, drives }: { students: any[], drives: any[] }) {
  const [driveFilter, setDriveFilter] = useState(drives.length > 0 ? drives[0].id : "all");

  const filteredStudents = students.filter(student => 
    driveFilter === "all" || student.driveId === driveFilter
  );

  const handleStatusChange = async (studentId: string, currentStatus: string) => {
    const currentIndex = PIPELINE_STAGES.indexOf(currentStatus);
    if (currentIndex < PIPELINE_STAGES.length - 1) {
      const nextStatus = PIPELINE_STAGES[currentIndex + 1];
      await updateStudentStatus(studentId, nextStatus);
    }
  };

  return (
    <div className="p-6 h-[calc(100vh-64px)] overflow-hidden flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Recruitment Pipeline</h1>
          <p className="text-gray-500">Track and advance candidates through the campus hiring stages.</p>
        </div>
        <select 
          value={driveFilter} 
          onChange={(e) => setDriveFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-full md:w-auto"
        >
          <option value="all">All Campus Drives</option>
          {drives.map(d => (
            <option key={d.id} value={d.id}>{d.college.name} ({d.date})</option>
          ))}
        </select>
      </div>
      
      <div className="flex-1 overflow-x-auto pb-4">
        <div className="flex gap-6 h-full min-w-max">
          {PIPELINE_STAGES.map(stage => {
            const stageStudents = filteredStudents.filter(s => s.status === stage);
            
            return (
              <div key={stage} className="w-80 flex flex-col h-full bg-slate-50/50 rounded-2xl border border-slate-200/60 overflow-hidden shrink-0">
                <div className="px-4 py-3 border-b border-slate-200/60 bg-slate-100/50 flex items-center justify-between shrink-0">
                  <h3 className="font-bold text-slate-700">{stage}</h3>
                  <span className="bg-white px-2 py-0.5 rounded-md text-xs font-semibold text-slate-600 shadow-sm border border-slate-200">
                    {stageStudents.length}
                  </span>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {stageStudents.map(student => (
                    <div key={student.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow relative group">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <h4 className="font-semibold text-slate-800 text-sm leading-tight">{student.name}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">{student.department}</p>
                        </div>
                        {stage !== "Selected" && (
                          <button 
                            onClick={() => handleStatusChange(student.id, student.status)}
                            className="bg-indigo-50 text-indigo-600 p-1.5 rounded-md hover:bg-indigo-100 transition shrink-0 opacity-0 group-hover:opacity-100"
                            title="Move to Next Stage"
                          >
                            <ArrowRight size={14} />
                          </button>
                        )}
                      </div>
                      
                      <div className="text-[11px] text-slate-500 mb-3">
                        <span className="font-medium text-slate-600">CGPA:</span> {student.cgpa}
                      </div>
                      
                      {driveFilter === "all" && (
                        <div className="flex items-center gap-1.5 text-[10px] bg-slate-50 px-2 py-1 rounded text-slate-500 mt-2">
                          <Building2 size={10} className="text-slate-400 shrink-0" />
                          <span className="truncate">{student.drive.college.name}</span>
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {stageStudents.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2 py-8">
                      <GraduationCap size={24} className="opacity-20" />
                      <p className="text-xs text-center">No students in this stage.</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
