'use client';

import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Clock, LogIn, LogOut, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

type AttendanceRecord = {
  id: string;
  userId: string;
  date: string;
  loginTime: string;
  logoutTime: string | null;
  status: string;
  totalHours: number | null;
  user: {
    name: string;
    email: string;
    role: string;
    avatar: string | null;
  };
};

export default function AttendanceDashboard() {
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAttendance();
  }, [date]);

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/hr/attendance?date=${date}`);
      if (res.ok) {
        const data = await res.json();
        setRecords(data);
      }
    } catch (error) {
      toast.error('Failed to fetch attendance records');
    } finally {
      setLoading(false);
    }
  };

  const changeDate = (offset: number) => {
    const d = new Date(date);
    d.setDate(d.getDate() + offset);
    setDate(d.toISOString().split('T')[0]);
  };

  const filteredRecords = records.filter(r => 
    r.user.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'present': return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-medium">Present</span>;
      case 'absent': return <span className="bg-red-50 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-full text-xs font-medium">Absent</span>;
      case 'late': return <span className="bg-yellow-50 text-yellow-700 border border-yellow-200 px-2.5 py-0.5 rounded-full text-xs font-medium">Late</span>;
      default: return <span className="bg-gray-50 text-gray-700 border border-gray-200 px-2.5 py-0.5 rounded-full text-xs font-medium">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-3 text-sm placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="Search by name or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center space-x-2 rounded-lg border border-gray-200 bg-white p-1">
          <button onClick={() => changeDate(-1)} className="p-1.5 rounded hover:bg-gray-100 text-gray-600 transition-colors">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center px-4 font-medium text-gray-900 text-sm">
            <CalendarIcon className="mr-2 h-4 w-4 text-blue-600" />
            {new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
          <button onClick={() => changeDate(1)} className="p-1.5 rounded hover:bg-gray-100 text-gray-600 transition-colors">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">Loading Attendance...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No attendance records found for this date.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50/80 text-xs font-semibold uppercase text-gray-500">
                <tr>
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Login Time</th>
                  <th className="px-6 py-4">Logout Time</th>
                  <th className="px-6 py-4">Total Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredRecords.map((record) => {
                  const loginDate = new Date(record.loginTime);
                  const logoutDate = record.logoutTime ? new Date(record.logoutTime) : null;
                  
                  return (
                    <tr key={record.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {record.user?.avatar ? <img src={record.user.avatar} className="rounded-full" alt="avatar" /> : (record.user?.name || 'U').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{record.user?.name || 'Unknown User'}</div>
                            <div className="text-[11px] text-gray-500 capitalize">{(record.user?.role || 'employee').replace(/_/g, ' ')}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(record.status)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <LogIn className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                          <span className="font-medium text-gray-900">
                            {loginDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {logoutDate ? (
                          <div className="flex items-center">
                            <LogOut className="mr-1.5 h-3.5 w-3.5 text-orange-500" />
                            <span className="font-medium text-gray-900">
                              {logoutDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">--:--</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {record.totalHours ? (
                          <div className="flex items-center">
                            <Clock className="mr-1.5 h-3.5 w-3.5 text-gray-400" />
                            {record.totalHours.toFixed(1)} hrs
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
