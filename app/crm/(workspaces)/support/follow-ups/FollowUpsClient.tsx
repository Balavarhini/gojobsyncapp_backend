"use client";
import { useState } from "react";
import { Phone, Calendar, Clock, CheckCircle2, Building2, UserCircle } from "lucide-react";
import { updateShareStatus } from "../track-candidate-response/actions";

export default function FollowUpsClient({ shares }: { shares: any[] }) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [showScheduleForm, setShowScheduleForm] = useState<string | null>(null);
  const [remarks, setRemarks] = useState("");
  const [nextDate, setNextDate] = useState("");

  const handleUpdate = async (id: string, status: string) => {
    setLoadingId(id);
    await updateShareStatus(id, status);
    setLoadingId(null);
    window.location.reload();
  };

  const handleSchedule = async (id: string) => {
    if (!nextDate) return alert("Please select a date.");
    
    setLoadingId(id);
    await updateShareStatus(id, "Shared", remarks, new Date(nextDate));
    setLoadingId(null);
    setShowScheduleForm(null);
    window.location.reload();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] overflow-y-auto">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Phone className="text-blue-600" /> Follow-ups Queue
          </h1>
          <p className="text-gray-500 mt-1">Pending candidates that need to be contacted regarding shared jobs.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {shares.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center text-slate-500">
            <CheckCircle2 size={48} className="mx-auto mb-4 text-emerald-400" />
            <h3 className="text-xl font-bold text-slate-800 mb-2">Inbox Zero!</h3>
            <p>You have no pending follow-ups right now.</p>
          </div>
        ) : (
          shares.map(share => (
            <div key={share.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-blue-50 to-white">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <UserCircle size={24} className="text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{share.candidateAccount.name}</h3>
                    <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                      <Phone size={12} /> {share.candidateAccount.phone}
                    </p>
                    <p className="text-sm text-slate-500 mt-0.5">{share.candidateAccount.email}</p>
                  </div>
                </div>
              </div>

              <div className="p-5 flex-1 bg-slate-50">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Shared Job Details</h4>
                <div className="bg-white p-3 rounded-lg border border-slate-200 mb-4">
                  <p className="font-bold text-slate-800 text-sm">{share.portalJob.title}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    <Building2 size={12} /> {share.portalJob.employer.companyName}
                  </p>
                </div>

                {share.remarks && (
                  <div className="mb-4">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Previous Remarks</h4>
                    <p className="text-sm text-slate-700 italic border-l-2 border-blue-300 pl-2">{share.remarks}</p>
                  </div>
                )}
                
                {share.nextFollowUpDate && (
                  <div className="mb-4 flex items-center gap-2 text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg border border-amber-100">
                    <Calendar size={14} /> Scheduled: {new Date(share.nextFollowUpDate).toLocaleDateString()}
                  </div>
                )}
              </div>

              {showScheduleForm === share.id ? (
                <div className="p-5 border-t border-slate-100 bg-white space-y-3">
                  <input 
                    type="date" 
                    value={nextDate}
                    onChange={(e) => setNextDate(e.target.value)}
                    className="w-full border border-slate-200 rounded px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                  <input 
                    type="text" 
                    placeholder="Remarks / Notes..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full border border-slate-200 rounded px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleSchedule(share.id)}
                      disabled={loadingId === share.id}
                      className="flex-1 bg-blue-600 text-white rounded py-2 text-sm font-bold disabled:opacity-50"
                    >
                      Save Follow-up
                    </button>
                    <button 
                      onClick={() => setShowScheduleForm(null)}
                      className="flex-1 bg-slate-100 text-slate-600 rounded py-2 text-sm font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-5 border-t border-slate-100 bg-white grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => handleUpdate(share.id, "Interested")}
                    disabled={loadingId === share.id}
                    className="col-span-1 border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 py-2 rounded-lg text-sm font-bold transition disabled:opacity-50"
                  >
                    Interested
                  </button>
                  <button 
                    onClick={() => handleUpdate(share.id, "Not Interested")}
                    disabled={loadingId === share.id}
                    className="col-span-1 border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 py-2 rounded-lg text-sm font-bold transition disabled:opacity-50"
                  >
                    Not Interested
                  </button>
                  <button 
                    onClick={() => setShowScheduleForm(share.id)}
                    className="col-span-2 flex items-center justify-center gap-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 py-2 rounded-lg text-sm font-bold transition"
                  >
                    <Clock size={16} /> Schedule Call
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
