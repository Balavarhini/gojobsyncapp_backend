"use client";
import { useState } from "react";
import { GraduationCap, Mail, Phone, BookOpen, Search, MapPin, Building2, Calendar } from "lucide-react";

export default function ProfilesClient({ students, drives }: { students: any[], drives: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [driveFilter, setDriveFilter] = useState("all");

  const filteredStudents = students.filter(student => {
    const matchesSearch = 
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.department.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDrive = driveFilter === "all" || student.driveId === driveFilter;
    
    return matchesSearch && matchesDrive;
  });

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Student Profiles</h1>
          <p className="text-gray-500">Comprehensive database of all registered campus students.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select 
            value={driveFilter} 
            onChange={(e) => setDriveFilter(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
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
              placeholder="Search by name, email, dept..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-full md:w-64"
            />
          </div>
        </div>
      </div>
      
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center text-slate-500">
          <GraduationCap className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <p className="font-medium text-slate-700">No student profiles found.</p>
          <p className="text-sm mt-1">Try adjusting your search or filter criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredStudents.map((student) => (
            <div key={student.id} className="group bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-all">
              <div className="h-20 bg-gradient-to-r from-blue-500 to-indigo-600 relative">
                <div className="absolute -bottom-8 left-6 w-16 h-16 rounded-xl bg-white p-1 shadow-sm">
                  <div className="w-full h-full rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <span className="text-xl font-bold uppercase">{student.name.charAt(0)}</span>
                  </div>
                </div>
              </div>
              <div className="pt-10 p-6">
                <div className="mb-4">
                  <h3 className="text-lg font-bold text-slate-800 line-clamp-1">{student.name}</h3>
                  <p className="text-sm text-slate-500 font-medium">{student.department}</p>
                </div>
                
                <div className="space-y-2 mb-5">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Mail size={14} className="text-slate-400 shrink-0" />
                    <span className="truncate">{student.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Phone size={14} className="text-slate-400 shrink-0" />
                    <span>{student.phone}</span>
                  </div>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 mb-4">
                  <div className="flex items-center gap-2 text-xs text-slate-700 font-medium mb-1 line-clamp-1">
                    <Building2 size={12} className="text-slate-400" />
                    {student.drive.college.name}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Calendar size={12} className="text-slate-400" />
                    {student.drive.date}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-0.5">CGPA</span>
                    <span className="text-sm font-bold text-slate-700">{student.cgpa}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-0.5 text-right">Status</span>
                    <span className="text-xs font-bold text-blue-600">{student.status}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
