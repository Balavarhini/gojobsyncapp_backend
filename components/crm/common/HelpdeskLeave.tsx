'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Ticket, CalendarClock, Plus, CheckCircle2, Clock, XCircle, AlertCircle, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';

type LeaveRequest = {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  status: string;
  reason: string;
  createdAt: string;
};

type HelpdeskTicket = {
  id: string;
  title: string;
  category: string;
  status: string;
  priority: string;
  createdAt: string;
};

export default function HelpdeskLeave() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'leaves' | 'tickets'>('leaves');
  
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [loading, setLoading] = useState(true);

  // Leave Form
  const [leaveType, setLeaveType] = useState('sick');
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);
  const [dateWarning, setDateWarning] = useState('');

  // Get local YYYY-MM-DD for today
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const todayStr = getTodayString();

  const handleStartDateChange = (val: string) => {
    setLeaveStart(val);
    if (val && val < todayStr) {
      setDateWarning('Start Date cannot be in the past. Please select today or a future date.');
    } else if (leaveEnd && val && leaveEnd < val) {
      setDateWarning('End Date cannot be earlier than Start Date.');
    } else {
      setDateWarning('');
    }
  };

  const handleEndDateChange = (val: string) => {
    setLeaveEnd(val);
    if (val && val < todayStr) {
      setDateWarning('End Date cannot be in the past. Please select today or a future date.');
    } else if (leaveStart && val && val < leaveStart) {
      setDateWarning('End Date cannot be earlier than Start Date.');
    } else {
      setDateWarning('');
    }
  };

  // Ticket Form
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketCategory, setTicketCategory] = useState('it_support');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketPriority, setTicketPriority] = useState('low');
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [leavesRes, ticketsRes] = await Promise.all([
        fetch(`/api/user/leaves?userId=${user?.id}`),
        fetch(`/api/user/tickets?userId=${user?.id}`)
      ]);
      
      if (leavesRes.ok) setLeaves(await leavesRes.json());
      if (ticketsRes.ok) setTickets(await ticketsRes.json());
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const submitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveStart || !leaveEnd) {
      toast.error('Please select both start and end dates');
      return;
    }

    if (leaveStart < todayStr) {
      const msg = 'Start Date cannot be in the past. Please select today or a future date.';
      toast.error(msg);
      setDateWarning(msg);
      return;
    }

    if (leaveEnd < todayStr) {
      const msg = 'End Date cannot be in the past. Please select today or a future date.';
      toast.error(msg);
      setDateWarning(msg);
      return;
    }

    if (leaveEnd < leaveStart) {
      const msg = 'End Date cannot be earlier than Start Date.';
      toast.error(msg);
      setDateWarning(msg);
      return;
    }

    setDateWarning('');
    setIsSubmittingLeave(true);
    try {
      const res = await fetch('/api/user/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          type: leaveType,
          startDate: leaveStart,
          endDate: leaveEnd,
          reason: leaveReason
        })
      });

      if (res.ok) {
        toast.success('Leave request submitted successfully');
        setLeaveStart(''); setLeaveEnd(''); setLeaveReason('');
        setDateWarning('');
        fetchData();
      } else {
        const err = await res.json().catch(() => ({}));
        const errorMsg = err.error || 'Failed to submit leave request';
        toast.error(errorMsg);
        setDateWarning(errorMsg);
      }
    } catch (error) {
      toast.error('Failed to submit request');
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTitle) return;

    setIsSubmittingTicket(true);
    try {
      const res = await fetch('/api/user/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          title: ticketTitle,
          category: ticketCategory,
          description: ticketDesc,
          priority: ticketPriority
        })
      });

      if (res.ok) {
        toast.success('Support ticket submitted');
        setTicketTitle(''); setTicketDesc('');
        fetchData();
      }
    } catch (error) {
      toast.error('Failed to submit ticket');
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch(status.toLowerCase()) {
      case 'approved':
      case 'resolved':
      case 'closed':
        return <span className="px-2 py-1 bg-green-50 text-green-700 rounded text-xs font-semibold uppercase flex items-center gap-1"><CheckCircle2 size={12} /> {status}</span>;
      case 'rejected':
        return <span className="px-2 py-1 bg-red-50 text-red-700 rounded text-xs font-semibold uppercase flex items-center gap-1"><XCircle size={12} /> {status}</span>;
      case 'open':
      case 'pending':
        return <span className="px-2 py-1 bg-yellow-50 text-yellow-700 rounded text-xs font-semibold uppercase flex items-center gap-1"><Clock size={12} /> {status}</span>;
      default:
        return <span className="px-2 py-1 bg-gray-50 text-gray-700 rounded text-xs font-semibold uppercase">{status}</span>;
    }
  };

  if (loading) return <div className="flex h-64 items-center justify-center">Loading Data...</div>;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col md:flex-row h-[700px]">
      
      {/* Sidebar Tabs */}
      <div className="w-full md:w-64 bg-gray-50 border-r border-gray-200 shrink-0 flex flex-col">
        <button 
          onClick={() => setActiveTab('leaves')}
          className={`flex items-center gap-3 p-4 text-left transition-colors border-b border-gray-200 ${activeTab === 'leaves' ? 'bg-white border-l-4 border-l-blue-600 text-blue-700 font-medium' : 'hover:bg-gray-100 text-slate-600'}`}
        >
          <CalendarClock size={20} className={activeTab === 'leaves' ? 'text-blue-600' : 'text-slate-400'} />
          My Leave Requests
        </button>
        <button 
          onClick={() => setActiveTab('tickets')}
          className={`flex items-center gap-3 p-4 text-left transition-colors border-b border-gray-200 ${activeTab === 'tickets' ? 'bg-white border-l-4 border-l-blue-600 text-blue-700 font-medium' : 'hover:bg-gray-100 text-slate-600'}`}
        >
          <Ticket size={20} className={activeTab === 'tickets' ? 'text-blue-600' : 'text-slate-400'} />
          Helpdesk Tickets
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto bg-white p-6">
        
        {activeTab === 'leaves' ? (
          <div className="space-y-8 animate-in fade-in">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
              <h3 className="font-semibold text-blue-900 flex items-center gap-2 mb-4">
                <Plus size={18} /> Request Time Off
              </h3>
              <form onSubmit={submitLeave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Leave Type</label>
                  <select value={leaveType} onChange={e => setLeaveType(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                    <option value="sick">Sick Leave</option>
                    <option value="casual">Casual Leave</option>
                    <option value="earned">Earned Leave</option>
                    <option value="unpaid">Unpaid Leave</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Start Date <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="date" 
                      min={todayStr}
                      value={leaveStart} 
                      onChange={e => handleStartDateChange(e.target.value)} 
                      required 
                      className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white ${dateWarning && leaveStart && leaveStart < todayStr ? 'border-red-500 bg-red-50/40' : 'border-blue-200'}`} 
                    />
                    <span className="text-[11px] text-slate-400 mt-0.5 block">Cannot be in the past</span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      End Date <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="date" 
                      min={leaveStart || todayStr}
                      value={leaveEnd} 
                      onChange={e => handleEndDateChange(e.target.value)} 
                      required 
                      className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white ${dateWarning && leaveEnd && (leaveEnd < todayStr || (leaveStart && leaveEnd < leaveStart)) ? 'border-red-500 bg-red-50/40' : 'border-blue-200'}`} 
                    />
                    <span className="text-[11px] text-slate-400 mt-0.5 block">Same as or after start date</span>
                  </div>
                </div>

                {dateWarning && (
                  <div className="md:col-span-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle size={16} className="text-red-600 shrink-0" />
                    <span>{dateWarning}</span>
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Reason (Optional)</label>
                  <input type="text" value={leaveReason} onChange={e => setLeaveReason(e.target.value)} placeholder="Why do you need this leave?" className="w-full p-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white" />
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <button type="submit" disabled={isSubmittingLeave || Boolean(dateWarning)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                    Submit Request
                  </button>
                </div>
              </form>
            </div>

            <div>
              <h3 className="font-semibold text-slate-800 mb-4 border-b border-gray-100 pb-2">Leave History</h3>
              {leaves.length === 0 ? (
                <p className="text-sm text-slate-500">No leave requests found.</p>
              ) : (
                <div className="space-y-3">
                  {leaves.map(leave => (
                    <div key={leave.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 border border-gray-100 rounded-lg bg-gray-50/50 hover:bg-white hover:border-gray-200 transition-colors">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-slate-800 capitalize">{(leave.type || 'General').replace('_', ' ')} Leave</span>
                          {getStatusBadge(leave.status)}
                        </div>
                        <p className="text-sm text-slate-600">
                          {new Date(leave.startDate).toLocaleDateString()} to {new Date(leave.endDate).toLocaleDateString()}
                        </p>
                        {leave.reason && <p className="text-xs text-slate-500 mt-1 italic">"{leave.reason}"</p>}
                      </div>
                      <div className="text-xs font-medium text-slate-400 mt-2 sm:mt-0">
                        Applied {new Date(leave.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in">
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-5">
              <h3 className="font-semibold text-indigo-900 flex items-center gap-2 mb-4">
                <Plus size={18} /> Raise a Ticket
              </h3>
              <form onSubmit={submitTicket} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Issue Title</label>
                  <input type="text" value={ticketTitle} onChange={e => setTicketTitle(e.target.value)} required placeholder="Brief summary of the issue" className="w-full p-2 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select value={ticketCategory} onChange={e => setTicketCategory(e.target.value)} className="w-full p-2 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
                    <option value="it_support">IT / Tech Support</option>
                    <option value="hr_issue">HR Issue</option>
                    <option value="access_request">Access Request</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
                  <select value={ticketPriority} onChange={e => setTicketPriority(e.target.value)} className="w-full p-2 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical (System Down)</option>
                  </select>
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <button type="submit" disabled={isSubmittingTicket} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
                    Submit Ticket
                  </button>
                </div>
              </form>
            </div>

            <div>
              <h3 className="font-semibold text-slate-800 mb-4 border-b border-gray-100 pb-2">My Tickets</h3>
              {tickets.length === 0 ? (
                <p className="text-sm text-slate-500">No support tickets found.</p>
              ) : (
                <div className="space-y-3">
                  {tickets.map(ticket => (
                    <div key={ticket.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 border border-gray-100 rounded-lg bg-gray-50/50 hover:bg-white hover:border-gray-200 transition-colors">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-slate-800">{ticket.title}</span>
                          {getStatusBadge(ticket.status)}
                        </div>
                        <div className="flex gap-3 text-xs text-slate-500">
                          <span className="capitalize text-indigo-600 font-medium">{(ticket.category || 'General').replace('_', ' ')}</span>
                          <span className="capitalize text-rose-500 font-medium">{ticket.priority} priority</span>
                        </div>
                      </div>
                      <div className="text-xs font-medium text-slate-400 mt-2 sm:mt-0">
                        {new Date(ticket.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
