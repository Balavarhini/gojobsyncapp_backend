"use client";
import { BarChart, Activity, CheckCircle2, AlertTriangle, MessageSquare, Clock } from "lucide-react";

export default function SupportReportsClient({ metrics }: { metrics: any }) {
  const {
    totalTickets,
    openTickets,
    resolvedTickets,
    closedTickets,
    escalatedTickets,
    totalMessages
  } = metrics;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart className="text-blue-600" /> Support Reports
          </h1>
          <p className="text-gray-500 mt-1">Analytics and performance metrics for the support team.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-lg flex items-center justify-center">
              <Activity size={20} />
            </div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Tickets</p>
          </div>
          <h2 className="text-4xl font-extrabold text-slate-800">{totalTickets}</h2>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-lg flex items-center justify-center">
              <Clock size={20} />
            </div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Open</p>
          </div>
          <h2 className="text-4xl font-extrabold text-slate-800">{openTickets}</h2>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center">
              <CheckCircle2 size={20} />
            </div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Resolved</p>
          </div>
          <h2 className="text-4xl font-extrabold text-slate-800">{resolvedTickets}</h2>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-red-100 text-red-600 rounded-lg flex items-center justify-center">
              <AlertTriangle size={20} />
            </div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Escalated</p>
          </div>
          <h2 className="text-4xl font-extrabold text-slate-800">{escalatedTickets}</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
            <MessageSquare size={18} className="text-blue-500" /> Communication Activity
          </h3>
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 mb-4">
            <div>
              <p className="text-sm font-bold text-slate-600">Total Messages Sent/Received</p>
              <p className="text-xs text-slate-400">Across all support tickets</p>
            </div>
            <div className="text-2xl font-black text-blue-600">{totalMessages}</div>
          </div>
          <div className="space-y-4 mt-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Resolution Rate</h4>
            <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden flex">
              <div 
                className="bg-emerald-500 h-full" 
                style={{ width: `${totalTickets > 0 ? (resolvedTickets / totalTickets) * 100 : 0}%` }}
              ></div>
              <div 
                className="bg-amber-500 h-full" 
                style={{ width: `${totalTickets > 0 ? (openTickets / totalTickets) * 100 : 0}%` }}
              ></div>
            </div>
            <div className="flex gap-4 text-xs font-bold text-slate-500">
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-500"></span> Resolved</div>
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-500"></span> Open</div>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
            <BarChart size={32} className="text-slate-300" />
          </div>
          <h3 className="font-bold text-slate-800 text-lg">More charts coming soon</h3>
          <p className="text-slate-500 text-sm mt-2 max-w-sm">We are working on integrating detailed team performance charts and average resolution times in the next update.</p>
        </div>
      </div>
    </div>
  );
}
