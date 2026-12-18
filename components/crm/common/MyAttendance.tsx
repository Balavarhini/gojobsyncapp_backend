'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Clock, Calendar, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

type Attendance = {
  id: string;
  date: string;
  status: string;
  loginTime: string | null;
  logoutTime: string | null;
  totalHours: number | null;
  effectiveHours: number | null;
};

export default function MyAttendance() {
  const { user } = useAuth();
  const [records, setRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchAttendance();
    }
  }, [user]);

  const fetchAttendance = async () => {
    try {
      const res = await fetch(`/api/attendance/${user?.id}`);
      if (res.ok) {
        const data = await res.json();
        setRecords(data);
      }
    } catch (error) {
      toast.error('Failed to load attendance records');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'present') return <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-full text-xs font-semibold uppercase flex items-center gap-1 w-fit"><CheckCircle size={12} /> Present</span>;
    if (s === 'absent') return <span className="px-2.5 py-1 bg-red-50 text-red-700 rounded-full text-xs font-semibold uppercase flex items-center gap-1 w-fit"><AlertCircle size={12} /> Absent</span>;
    if (s === 'half-day' || s === 'half_day') return <span className="px-2.5 py-1 bg-yellow-50 text-yellow-700 rounded-full text-xs font-semibold uppercase flex items-center gap-1 w-fit"><Clock size={12} /> Half Day</span>;
    if (s === 'leave') return <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold uppercase flex items-center gap-1 w-fit"><Calendar size={12} /> On Leave</span>;
    return <span className="px-2.5 py-1 bg-gray-50 text-gray-700 rounded-full text-xs font-semibold uppercase">{status}</span>;
  };

  const calculateTotalHours = () => {
    let total = 0;
    records.forEach(r => {
      if (typeof r.totalHours === 'number') {
        total += r.totalHours;
      }
    });
    return total.toFixed(1);
  };

  if (loading) return <div className="flex h-64 items-center justify-center">Loading Attendance...</div>;

  return (
    <div className="space-y-6">
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-50 text-green-600 flex items-center justify-center">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Days Present</p>
            <h3 className="text-2xl font-bold text-slate-900">{records.filter(r => r.status.toLowerCase() === 'present').length}</h3>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Hours Logged</p>
            <h3 className="text-2xl font-bold text-slate-900">{calculateTotalHours()}h</h3>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <AlertCircle size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Days Absent</p>
            <h3 className="text-2xl font-bold text-slate-900">{records.filter(r => r.status.toLowerCase() === 'absent').length}</h3>
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <h2 className="font-semibold text-gray-800">Recent Attendance History</h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Check In</th>
                <th className="px-6 py-4 font-semibold">Check Out</th>
                <th className="px-6 py-4 font-semibold text-right">Total Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    No attendance records found for your account.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {new Date(record.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(record.status)}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {record.loginTime ? new Date(record.loginTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {record.logoutTime ? new Date(record.logoutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-slate-700">
                      {typeof record.totalHours === 'number' ? record.totalHours.toFixed(1) : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
