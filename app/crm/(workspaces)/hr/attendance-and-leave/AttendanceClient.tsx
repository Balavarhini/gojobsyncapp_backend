"use client";
import { useState } from "react";
import { Calendar, UserCircle, CheckCircle2, XCircle, Clock, CalendarDays } from "lucide-react";
import { markAttendance, processLeave } from "./actions";

export default function AttendanceClient({ employees, todayAttendance, pendingLeaves }: { employees: any[], todayAttendance: any[], pendingLeaves: any[] }) {
  const [activeTab, setActiveTab] = useState<"attendance" | "leaves">("attendance");
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const todayStr = new Date().toISOString().split("T")[0];

  const handleMarkAttendance = async (userId: string, status: string) => {
    setLoadingId(userId);
    await markAttendance(userId, todayStr, status);
    setLoadingId(null);
    window.location.reload();
  };

  const handleProcessLeave = async (leaveId: string, status: string) => {
    setLoadingId(leaveId);
    await processLeave(leaveId, status);
    setLoadingId(null);
    window.location.reload();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CalendarDays className="text-blue-600" /> Attendance & Leave
          </h1>
          <p className="text-gray-500 mt-1">Manage daily attendance logs and process employee leave requests.</p>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button 
            onClick={() => setActiveTab("attendance")}
            className={`px-4 py-2 text-sm font-bold rounded-md transition ${activeTab === 'attendance' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Today's Attendance
          </button>
          <button 
            onClick={() => setActiveTab("leaves")}
            className={`px-4 py-2 text-sm font-bold rounded-md transition flex items-center gap-2 ${activeTab === 'leaves' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Leave Requests
            {pendingLeaves.length > 0 && (
              <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{pendingLeaves.length}</span>
            )}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex-1 overflow-hidden flex flex-col">
        {activeTab === "attendance" ? (
          <div className="overflow-x-auto">
            <div className="p-4 bg-slate-50 border-b border-slate-100 text-sm font-bold text-slate-700 flex justify-between">
              <span>Date: {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">{employees.length} Employees</span>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-white border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-bold">Employee</th>
                  <th className="px-6 py-4 font-bold">Current Status</th>
                  <th className="px-6 py-4 font-bold text-right">Mark Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map(emp => {
                  const record = todayAttendance.find(a => a.userId === emp.id);
                  const status = record?.status || "unmarked";

                  return (
                    <tr key={emp.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                            <UserCircle size={16} className="text-slate-500" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{emp.name}</p>
                            <p className="text-xs text-slate-500">{emp.designation || emp.role}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {status === "unmarked" && <span className="text-xs font-bold text-slate-400 uppercase">Unmarked</span>}
                        {status === "present" && <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-emerald-100 text-emerald-700"><CheckCircle2 size={12} className="inline mr-1" /> Present</span>}
                        {status === "absent" && <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-red-100 text-red-700"><XCircle size={12} className="inline mr-1" /> Absent</span>}
                        {status === "leave" && <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-amber-100 text-amber-700"><Clock size={12} className="inline mr-1" /> On Leave</span>}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleMarkAttendance(emp.id, "present")}
                            disabled={loadingId === emp.id || status === "present"}
                            className="text-xs font-bold px-3 py-1.5 rounded border border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition disabled:opacity-50 disabled:bg-emerald-50 disabled:text-emerald-700 disabled:border-emerald-200"
                          >
                            Present
                          </button>
                          <button 
                            onClick={() => handleMarkAttendance(emp.id, "absent")}
                            disabled={loadingId === emp.id || status === "absent"}
                            className="text-xs font-bold px-3 py-1.5 rounded border border-slate-200 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition disabled:opacity-50 disabled:bg-red-50 disabled:text-red-700 disabled:border-red-200"
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-bold">Employee</th>
                  <th className="px-6 py-4 font-bold">Dates</th>
                  <th className="px-6 py-4 font-bold">Reason</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingLeaves.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                      No pending leave requests.
                    </td>
                  </tr>
                ) : (
                  pendingLeaves.map(leave => (
                    <tr key={leave.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-800">{leave.user.name}</p>
                        <p className="text-xs text-slate-500">{leave.user.designation}</p>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-600">
                        {leave.startDate} to {leave.endDate}
                      </td>
                      <td className="px-6 py-4 text-slate-700 max-w-xs truncate">
                        {leave.reason}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-amber-100 text-amber-700">
                          {leave.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleProcessLeave(leave.id, "approved")}
                            disabled={loadingId === leave.id}
                            className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 px-3 py-1.5 rounded text-xs font-bold transition disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button 
                            onClick={() => handleProcessLeave(leave.id, "rejected")}
                            disabled={loadingId === leave.id}
                            className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded text-xs font-bold transition disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
