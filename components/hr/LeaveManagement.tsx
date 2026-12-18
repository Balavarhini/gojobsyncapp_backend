'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, CheckCircle, XCircle, Clock, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

type LeaveRequest = {
  id: string;
  userId: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  createdAt: string;
  user: {
    name: string;
    email: string;
    role: string;
    avatar: string | null;
  };
};

export default function LeaveManagement() {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  useEffect(() => {
    fetchLeaves();
  }, []);

  const fetchLeaves = async () => {
    try {
      const res = await fetch('/api/hr/leaves');
      if (res.ok) {
        const data = await res.json();
        setLeaves(data);
      }
    } catch (error) {
      toast.error('Failed to fetch leave requests');
    } finally {
      setLoading(false);
    }
  };

  const updateLeaveStatus = async (id: string, newStatus: string) => {
    // Optimistic update
    setLeaves(prev => prev.map(l => l.id === id ? { ...l, status: newStatus } : l));
    
    try {
      const res = await fetch(`/api/hr/leaves/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (!res.ok) throw new Error();
      toast.success(`Leave request ${newStatus}`);
    } catch (error) {
      toast.error('Failed to update leave request');
      // Revert on failure
      fetchLeaves();
    }
  };

  const filteredLeaves = leaves.filter(l => filter === 'all' || l.status === filter);

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading Leave Requests...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`
                whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium capitalize transition-colors
                ${filter === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                }
              `}
            >
              {tab} ({leaves.filter(l => tab === 'all' || l.status === tab).length})
            </button>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLeaves.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-300">
            No {filter !== 'all' ? filter : ''} leave requests found.
          </div>
        ) : (
          filteredLeaves.map((leave) => {
            const start = new Date(leave.startDate);
            const end = new Date(leave.endDate);
            // Calculate days inclusive
            const days = Math.round((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;
            
            return (
              <div key={leave.id} className="flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden transition-all hover:shadow-md hover:border-blue-200">
                <div className="p-5 flex-1">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
                        {leave.user?.avatar ? <img src={leave.user.avatar} className="rounded-full" alt="avatar" /> : (leave.user?.name || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900 line-clamp-1">{leave.user?.name || 'Unknown Employee'}</div>
                        <div className="text-xs text-gray-500 capitalize">{(leave.user?.role || 'employee').replace(/_/g, ' ')}</div>
                      </div>
                    </div>
                    {leave.status === 'pending' && <span className="bg-yellow-50 text-yellow-700 border border-yellow-200 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Pending</span>}
                    {leave.status === 'approved' && <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Approved</span>}
                    {leave.status === 'rejected' && <span className="bg-red-50 text-red-700 border border-red-200 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Rejected</span>}
                  </div>
                  
                  <div className="mb-4 bg-gray-50/80 rounded-lg p-3 border border-gray-100">
                    <div className="flex items-center text-sm font-medium text-gray-900 mb-1">
                      <Calendar className="mr-2 h-4 w-4 text-blue-500" />
                      {start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} 
                      {days > 1 && ` - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric'})}`}
                    </div>
                    <div className="text-xs text-gray-500 ml-6">
                      {days} {days === 1 ? 'Day' : 'Days'} Total
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 flex items-center">
                      <FileText className="h-3 w-3 mr-1" /> Reason
                    </h4>
                    <p className="text-sm text-gray-700 line-clamp-3 bg-gray-50/50 p-2 rounded-md border border-gray-100/50">
                      {leave.reason}
                    </p>
                  </div>
                  
                  <div className="mt-4 flex items-center text-[10px] text-gray-400">
                    <Clock className="mr-1 h-3 w-3" /> 
                    Applied on {new Date(leave.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {leave.status === 'pending' && (
                  <div className="flex border-t border-gray-100 bg-gray-50 divide-x divide-gray-100">
                    <button 
                      onClick={() => updateLeaveStatus(leave.id, 'rejected')}
                      className="flex-1 flex items-center justify-center py-3 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                    >
                      <XCircle className="mr-1.5 h-4 w-4" /> Reject
                    </button>
                    <button 
                      onClick={() => updateLeaveStatus(leave.id, 'approved')}
                      className="flex-1 flex items-center justify-center py-3 text-sm font-medium text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                    >
                      <CheckCircle className="mr-1.5 h-4 w-4" /> Approve
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
