'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Clock, 
  CalendarX2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  LogIn, 
  LogOut, 
  Users, 
  Sparkles,
  Filter,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { detectShift, calculateEffectiveHours, getOfficialShiftCutoffDate } from '@/lib/shiftConfig';

type LeaveRequest = {
  id: string;
  userId: string;
  type: string;
  startDate: string;
  endDate: string;
  status: string;
  reason: string;
  createdAt: string;
  user: { name: string; email: string };
};

type Attendance = {
  id: string;
  userId: string;
  date: string;
  status: string;
  loginTime: string | null;
  logoutTime: string | null;
  totalHours: number | null;
  activeHours?: number | null;
  shortfallHours?: number | null;
  isActiveNow?: boolean;
  sessionState?: string;
  shiftName?: string;
  shiftInfo?: any;
  sessions?: { loginTime: string; logoutTime: string | null }[];
  user: { 
    id?: string;
    name: string; 
    email: string;
    role?: string;
    designation?: string | null;
    avatar?: string | null;
    shiftStartTime?: string | null;
    shiftEndTime?: string | null;
  };
};

export default function AttendanceLeaveManager() {
  const [activeTab, setActiveTab] = useState<'attendance' | 'leaves'>('attendance');
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Date and Month States
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const currentMonthStr = useMemo(() => new Date().toISOString().slice(0, 7), []);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);
  const [selectedDate, setSelectedDate] = useState<string | null>(todayStr);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'late' | 'active'>('all');

  const scrollRef = useRef<HTMLDivElement>(null);

  // Fetch initial leaves
  useEffect(() => {
    fetchLeaves();
  }, []);

  // Fetch attendance when selectedMonth changes
  useEffect(() => {
    fetchAttendanceForMonth(selectedMonth);
  }, [selectedMonth]);

  // Auto-refresh attendance every 20s in background so newly checked-in employees appear live
  useEffect(() => {
    const timer = setInterval(() => {
      fetchAttendanceForMonth(selectedMonth, true);
    }, 20000);
    return () => clearInterval(timer);
  }, [selectedMonth]);

  const fetchLeaves = async (silent: boolean = false) => {
    try {
      const res = await fetch('/api/hr/leaves');
      if (res.ok) setLeaves(await res.json());
    } catch {
      if (!silent) toast.error('Failed to load leave requests');
    }
  };

  const fetchAttendanceForMonth = async (month: string, silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/hr/attendance?month=${month}`);
      if (res.ok) {
        const data: Attendance[] = await res.json();
        setAttendance(data);

        // If currently selected date is not in the new month, default to today or first day
        if (selectedDate && !selectedDate.startsWith(month)) {
          if (month === currentMonthStr) {
            setSelectedDate(todayStr);
          } else {
            // Find most recent day with data or day 1
            const datesWithData = [...new Set(data.map(d => d.date))].sort();
            setSelectedDate(datesWithData.length > 0 ? datesWithData[datesWithData.length - 1] : `${month}-01`);
          }
        }
      }
    } catch {
      if (!silent) toast.error('Failed to load attendance logs');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchAttendanceForMonth(selectedMonth, true),
        fetchLeaves(true)
      ]);
      toast.success('Attendance records refreshed');
    } catch {
      toast.error('Failed to refresh attendance');
    } finally {
      setRefreshing(false);
    }
  };

  const handleLeaveAction = async (id: string, status: 'approved' | 'rejected') => {
    if (!window.confirm(`Are you sure you want to ${status.slice(0,-1)} this request?`)) return;

    try {
      const res = await fetch('/api/hr/leaves', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leaveId: id, status })
      });

      if (res.ok) {
        toast.success(`Leave request ${status}`);
        setLeaves(prev => prev.map(l => l.id === id ? { ...l, status } : l));
      } else {
        toast.error('Action failed');
      }
    } catch {
      toast.error('Action failed');
    }
  };

  const [clockingOutId, setClockingOutId] = useState<string | null>(null);

  const handleManualClockOut = async (userId?: string, userName?: string) => {
    if (!userId) return;
    if (!window.confirm(`Are you sure you want to clock out ${userName || 'this employee'}? This will record their checkout time now.`)) {
      return;
    }
    setClockingOutId(userId);
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, isManual: true })
      });
      if (res.ok) {
        toast.success(`Clocked out ${userName || 'employee'} successfully!`);
        fetchAttendanceForMonth(selectedMonth);
      } else {
        toast.error('Failed to clock out employee');
      }
    } catch {
      toast.error('Network error clocking out employee');
    } finally {
      setClockingOutId(null);
    }
  };

  // Month navigation: previous / next
  const changeMonth = (offset: number) => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(year, month - 1 + offset, 1);
    const newMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    setSelectedMonth(newMonth);
  };

  // Generate all days for the currently selected month
  const daysInMonth = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const count = new Date(year, month, 0).getDate();
    return Array.from({ length: count }, (_, i) => {
      const dayNum = i + 1;
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const dayName = new Date(year, month - 1, dayNum).toLocaleDateString('en-US', { weekday: 'short' });
      return { dayNum, dateStr, dayName };
    });
  }, [selectedMonth]);

  // Aggregate attendance counts by date
  const countsByDate = useMemo(() => {
    const map: Record<string, { total: number; present: number; late: number; active: number }> = {};
    attendance.forEach(rec => {
      if (!map[rec.date]) {
        map[rec.date] = { total: 0, present: 0, late: 0, active: 0 };
      }
      map[rec.date].total += 1;
      if (rec.status === 'present') map[rec.date].present += 1;
      if (rec.status === 'late') map[rec.date].late += 1;
      const isTodayRec = rec.date === todayStr;
      if (isTodayRec && !rec.logoutTime) map[rec.date].active += 1;
    });
    return map;
  }, [attendance, todayStr]);

  // Filter attendance records by selectedDate, searchTerm, and statusFilter
  const filteredRecords = useMemo(() => {
    let list = attendance;
    if (selectedDate) {
      list = list.filter(r => r.date === selectedDate);
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(r => 
        r.user?.name?.toLowerCase().includes(q) ||
        r.user?.email?.toLowerCase().includes(q) ||
        r.user?.designation?.toLowerCase().includes(q) ||
        r.user?.role?.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') {
      if (statusFilter === 'active') {
        list = list.filter(r => r.date === todayStr && !r.logoutTime);
      } else {
        list = list.filter(r => r.status === statusFilter);
      }
    }
    return list;
  }, [attendance, selectedDate, searchTerm, statusFilter, todayStr]);

  // Stats for the active view
  const currentViewStats = useMemo(() => {
    const list = selectedDate ? attendance.filter(r => r.date === selectedDate) : attendance;
    const total = list.length;
    const present = list.filter(r => r.status === 'present').length;
    const late = list.filter(r => r.status === 'late').length;
    const activeNow = list.filter(r => r.date === todayStr && !r.logoutTime).length;
    const totalHours = list.reduce((sum, r) => {
      if (typeof r.totalHours === 'number') return sum + r.totalHours;
      if (r.date !== todayStr && r.loginTime) {
        const login = new Date(r.loginTime);
        const shift = detectShift(login, r.user?.shiftStartTime, r.user?.shiftEndTime);
        const cutoff = getOfficialShiftCutoffDate(shift, r.date);
        const calc = calculateEffectiveHours(shift, login, cutoff);
        return sum + calc.effectiveHours;
      }
      return sum;
    }, 0);

    return { total, present, late, activeNow, totalHours };
  }, [attendance, selectedDate, todayStr]);

  const pendingLeavesCount = leaves.filter(l => l.status === 'pending').length;

  const formatMonthTitle = (monthStr: string) => {
    const [year, month] = monthStr.split('-').map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const formatDateTitle = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString('en-US', { 
      weekday: 'long', 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
  };

  const scrollDates = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -280 : 280;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row transition-colors">
      
      {/* Left Sidebar Navigation */}
      <div className="w-full md:w-64 bg-slate-50/60 dark:bg-slate-950/60 border-r border-slate-200/80 dark:border-slate-800 shrink-0 flex flex-col">
        <button 
          onClick={() => setActiveTab('attendance')}
          className={`flex items-center gap-3 p-4 text-left transition-all border-b border-slate-200/80 dark:border-slate-800 ${
            activeTab === 'attendance' 
              ? 'bg-white dark:bg-slate-900 border-l-4 border-l-blue-600 text-blue-700 dark:text-blue-400 font-semibold shadow-sm' 
              : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-400'
          }`}
        >
          <Clock size={19} className={activeTab === 'attendance' ? 'text-blue-600' : 'text-slate-400'} />
          <span className="text-sm">Attendance Logs</span>
        </button>

        <button 
          onClick={() => setActiveTab('leaves')}
          className={`flex justify-between items-center p-4 text-left transition-all border-b border-slate-200/80 dark:border-slate-800 ${
            activeTab === 'leaves' 
              ? 'bg-white dark:bg-slate-900 border-l-4 border-l-blue-600 text-blue-700 dark:text-blue-400 font-semibold shadow-sm' 
              : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-400'
          }`}
        >
          <div className="flex items-center gap-3">
            <CalendarX2 size={19} className={activeTab === 'leaves' ? 'text-blue-600' : 'text-slate-400'} />
            <span className="text-sm">Leave Requests</span>
          </div>
          {pendingLeavesCount > 0 && (
            <span className="bg-rose-100 text-rose-700 text-xs font-bold px-2 py-0.5 rounded-full ring-1 ring-rose-200">
              {pendingLeavesCount}
            </span>
          )}
        </button>

        <div className="p-4 mt-auto border-t border-slate-200/60 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500 space-y-1">
          <p className="font-semibold text-slate-600 dark:text-slate-300">Attendance Monitoring</p>
          <p>Select any month and click a date to view full employee login, logout & duration logs.</p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {activeTab === 'leaves' ? (
          /* LEAVES QUEUE */
          <div className="w-full">
            <div className="p-5 border-b border-slate-100 bg-white sticky top-0 z-10 flex justify-between items-center">
              <div>
                <h2 className="font-bold text-slate-800 text-lg">Leave Requests Queue</h2>
                <p className="text-xs text-slate-500 mt-0.5">Review and take action on employee time-off applications.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRefresh}
                  disabled={refreshing || loading}
                  title="Refresh leave requests"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw size={13} className={refreshing ? 'animate-spin text-blue-600' : ''} />
                  <span>Refresh</span>
                </button>
                <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full">
                  {leaves.length} Total Requests
                </span>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center items-center h-64 text-slate-400">Loading leave requests...</div>
            ) : leaves.length === 0 ? (
              <div className="p-16 text-center text-slate-400 flex flex-col items-center">
                <CalendarX2 size={40} className="text-slate-300 mb-3" />
                <p className="font-medium text-slate-600">No leave requests found.</p>
                <p className="text-xs text-slate-400 mt-1">Pending employee time-off requests will appear here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {leaves.map(leave => (
                  <li key={leave.id} className="p-5 hover:bg-slate-50/70 transition-colors">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <span className="font-bold text-slate-800">{leave.user.name}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                            leave.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            leave.status === 'rejected' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                            'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {leave.status}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 capitalize">
                          <span className="font-medium text-slate-700">Time Off</span> • {new Date(leave.startDate).toLocaleDateString()} to {new Date(leave.endDate).toLocaleDateString()}
                        </p>
                        {leave.reason && (
                          <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 italic">
                            "{leave.reason}"
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400 mt-2">Requested on {new Date(leave.createdAt).toLocaleString()}</p>
                      </div>
                      
                      {leave.status === 'pending' && (
                        <div className="flex gap-2 shrink-0">
                          <button 
                            onClick={() => handleLeaveAction(leave.id, 'approved')}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg font-semibold transition-colors text-xs border border-emerald-200"
                          >
                            <CheckCircle2 size={15} /> Approve
                          </button>
                          <button 
                            onClick={() => handleLeaveAction(leave.id, 'rejected')}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-semibold transition-colors text-xs border border-rose-200"
                          >
                            <XCircle size={15} /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          /* ATTENDANCE WITH MONTH & DATE PICKER */
          <div className="flex-1 flex flex-col min-w-0">
            
            {/* Top Month Header Bar */}
            <div className="p-4 md:p-5 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                
                {/* Month Navigator */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-slate-100/90 dark:bg-slate-800 rounded-xl p-1 border border-slate-200/80 dark:border-slate-700 shadow-xs">
                    <button 
                      onClick={() => changeMonth(-1)}
                      title="Previous Month"
                      className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all shadow-none hover:shadow-xs cursor-pointer"
                    >
                      <ChevronLeft size={18} />
                    </button>

                    <div className="flex items-center gap-2 px-3">
                      <CalendarIcon size={16} className="text-blue-600 dark:text-blue-400" />
                      <span className="font-bold text-slate-800 dark:text-slate-100 text-sm whitespace-nowrap">
                        {formatMonthTitle(selectedMonth)}
                      </span>
                    </div>

                    <button 
                      onClick={() => changeMonth(1)}
                      title="Next Month"
                      className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all shadow-none hover:shadow-xs cursor-pointer"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>

                  {/* Jump to Today Button */}
                  {selectedMonth !== currentMonthStr && (
                    <button
                      onClick={() => {
                        setSelectedMonth(currentMonthStr);
                        setSelectedDate(todayStr);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg transition-colors border border-blue-200 dark:border-blue-800/60 cursor-pointer"
                    >
                      Current Month
                    </button>
                  )}
                </div>

                {/* View Mode Toggle: Single Date vs Full Month & Refresh */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRefresh}
                    disabled={refreshing || loading}
                    title="Refresh attendance records"
                    className="p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-lg border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    <RefreshCw size={15} className={refreshing ? 'animate-spin text-blue-600 dark:text-blue-400' : ''} />
                  </button>

                  {selectedDate && (
                    <button
                      onClick={() => setSelectedDate(null)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      View All Days in Month
                    </button>
                  )}

                  {selectedDate !== todayStr && selectedMonth === currentMonthStr && (
                    <button
                      onClick={() => setSelectedDate(todayStr)}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-xs cursor-pointer"
                    >
                      Jump to Today
                    </button>
                  )}
                </div>
              </div>

              {/* Month's Interactive Date Strip */}
              <div className="mt-4 relative group">
                {/* Scroll buttons for long months */}
                <button 
                  onClick={() => scrollDates('left')}
                  className="absolute -left-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all opacity-80 group-hover:opacity-100 cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>

                <div 
                  ref={scrollRef}
                  className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 px-3 custom-scrollbar scroll-smooth"
                >
                  {daysInMonth.map(({ dayNum, dateStr, dayName }) => {
                    const countInfo = countsByDate[dateStr] || { total: 0, present: 0, late: 0, active: 0 };
                    const isSelected = selectedDate === dateStr;
                    const isToday = dateStr === todayStr;
                    const isWeekend = dayName === 'Sun' || dayName === 'Sat';

                    return (
                      <button
                        key={dateStr}
                        onClick={() => setSelectedDate(dateStr)}
                        className={`flex flex-col items-center justify-center min-w-[54px] h-[66px] rounded-xl transition-all duration-150 shrink-0 text-center relative border cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/25 ring-2 ring-blue-400/40 scale-105 z-1'
                            : countInfo.total > 0
                            ? 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 shadow-xs'
                            : isWeekend
                            ? 'bg-slate-50/70 dark:bg-slate-900/60 text-slate-400 dark:text-slate-500 border-slate-200/60 dark:border-slate-800'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200/60 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        {/* Day Name */}
                        <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                          isSelected ? 'text-blue-100' : isWeekend ? 'text-rose-400' : 'text-slate-400 dark:text-slate-500'
                        }`}>
                          {dayName}
                        </span>

                        {/* Day Number */}
                        <span className={`text-base font-extrabold leading-tight mt-0.5 ${
                          isSelected ? 'text-white' : 'text-slate-800 dark:text-slate-100'
                        }`}>
                          {dayNum}
                        </span>

                        {/* Attendance Count Badge or Dot */}
                        {countInfo.total > 0 ? (
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full mt-1 ${
                            isSelected 
                              ? 'bg-white/20 text-white' 
                              : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60'
                          }`}>
                            {countInfo.total} logs
                          </span>
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-1.5"></span>
                        )}

                        {/* Today dot indicator */}
                        {isToday && (
                          <span className={`absolute -top-1 -right-1 text-[8px] font-extrabold px-1.5 py-0.2 rounded-full shadow-xs ${
                            isSelected ? 'bg-amber-400 text-slate-900' : 'bg-blue-600 text-white'
                          }`}>
                            Today
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <button 
                  onClick={() => scrollDates('right')}
                  className="absolute -right-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all opacity-80 group-hover:opacity-100 cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Filter Bar & KPI Summary */}
            <div className="p-4 bg-slate-50/70 dark:bg-slate-950/70 border-b border-slate-200/70 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0 transition-colors">
              
              {/* Selected Date Indicator & Quick Stats */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm md:text-base">
                    {selectedDate ? formatDateTitle(selectedDate) : `All Entries for ${formatMonthTitle(selectedMonth)}`}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <span className="bg-white dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 shadow-xs">
                    {currentViewStats.total} Logged In
                  </span>
                  <span className="bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/60 font-bold text-emerald-700 dark:text-emerald-300">
                    {currentViewStats.present} On Time
                  </span>
                  <span className="bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800/60 font-bold text-amber-700 dark:text-amber-300">
                    {currentViewStats.late} Late
                  </span>
                  <span className="bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded-md border border-blue-200 dark:border-blue-800/60 font-bold text-blue-700 dark:text-blue-300">
                    {currentViewStats.totalHours.toFixed(1)} hrs total
                  </span>
                </div>
              </div>

              {/* Search and Status Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search employee..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-44 md:w-56"
                  />
                </div>

                <div className="flex items-center bg-white dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700 text-xs">
                  <button
                    onClick={() => setStatusFilter('all')}
                    className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      statusFilter === 'all' ? 'bg-blue-600 text-white font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setStatusFilter('present')}
                    className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      statusFilter === 'present' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Present
                  </button>
                  <button
                    onClick={() => setStatusFilter('late')}
                    className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      statusFilter === 'late' ? 'bg-amber-500 text-white font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Late
                  </button>
                  <button
                    onClick={() => setStatusFilter('active')}
                    className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      statusFilter === 'active' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    In Session
                  </button>
                </div>

                {/* Direct Refresh Action Button */}
                <button
                  onClick={handleRefresh}
                  disabled={refreshing || loading}
                  title="Refresh attendance records"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw size={13} className={refreshing ? 'animate-spin text-blue-600 dark:text-blue-400' : 'text-slate-500'} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {/* Attendance Table Area */}
            <div className="w-full">
              {loading ? (
                <div className="flex flex-col justify-center items-center h-64 text-slate-400 gap-2">
                  <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm font-medium">Loading attendance records...</span>
                </div>
              ) : filteredRecords.length === 0 ? (
                <div className="p-16 text-center text-slate-400 flex flex-col items-center">
                  <CalendarIcon size={44} className="text-slate-300 mb-3" />
                  <p className="font-bold text-slate-700 text-base">No attendance records found</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    {selectedDate 
                      ? `No employees logged in on ${formatDateTitle(selectedDate)}. Click another date on the calendar bar above.`
                      : 'No records matching the filter in this month.'}
                  </p>
                  {selectedDate && selectedDate !== todayStr && (
                    <button
                      onClick={() => setSelectedDate(todayStr)}
                      className="mt-4 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm"
                    >
                      View Today ({todayStr})
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-[11px] text-slate-500 dark:text-slate-400 uppercase bg-slate-50/90 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 tracking-wider sticky top-0 z-1">
                      <tr>
                        <th className="px-6 py-3.5 font-bold text-slate-700 dark:text-slate-300">Employee</th>
                        {!selectedDate && <th className="px-6 py-3.5 font-bold text-slate-700 dark:text-slate-300">Date</th>}
                        <th className="px-6 py-3.5 font-bold text-slate-700 dark:text-slate-300">Status</th>
                        <th className="px-6 py-3.5 font-bold text-slate-700 dark:text-slate-300">Login Time</th>
                        <th className="px-6 py-3.5 font-bold text-slate-700 dark:text-slate-300">Logout Time</th>
                        <th className="px-6 py-3.5 font-bold text-slate-700 dark:text-slate-300 text-right">Active Hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredRecords.map(record => {
                        const isToday = record.date === todayStr;
                        const loginDate = record.loginTime ? new Date(record.loginTime) : null;
                        const isActiveNow = Boolean(record.isActiveNow ?? (isToday && !record.logoutTime));
                        const logoutDate = (!isActiveNow && record.logoutTime) ? new Date(record.logoutTime) : null;
                        const activeHours = typeof record.activeHours === 'number' ? record.activeHours : record.totalHours;
                        const shiftInfo = record.shiftInfo || (loginDate ? detectShift(loginDate, record.user?.shiftStartTime, record.user?.shiftEndTime) : null);
                        const targetHrs = shiftInfo?.targetWorkHours || 7.0;
                        const shortfallHours = typeof record.shortfallHours === 'number' 
                          ? record.shortfallHours 
                          : (typeof activeHours === 'number' && activeHours < targetHrs ? targetHrs - activeHours : 0);

                        return (
                          <tr key={record.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors">
                            {/* Employee Column */}
                            <td className="px-6 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-blue-100/80 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-blue-200/60 dark:ring-blue-700/40">
                                  {record.user?.avatar ? (
                                    <img src={record.user.avatar} alt="avatar" className="w-full h-full rounded-full object-cover" />
                                  ) : (
                                    record.user?.name?.charAt(0).toUpperCase() || 'U'
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 dark:text-slate-100 truncate">{record.user?.name || 'Unknown'}</p>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                                      {record.user?.designation || record.user?.role || record.user?.email}
                                    </p>
                                    {shiftInfo && (
                                      <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 rounded px-1.5 py-0.2">
                                        {shiftInfo.name}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Date Column (Only when viewing multi-day / full month) */}
                            {!selectedDate && (
                              <td className="px-6 py-3.5 font-medium text-slate-600 text-xs">
                                {record.date}
                              </td>
                            )}

                            {/* Status */}
                            <td className="px-6 py-3.5">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1 ${
                                record.status === 'present'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : record.status === 'late'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  record.status === 'present' ? 'bg-emerald-500' : record.status === 'late' ? 'bg-amber-500' : 'bg-rose-500'
                                }`}></span>
                                {record.status}
                              </span>
                            </td>

                            {/* Login Time */}
                            <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">
                              {loginDate ? (
                                <div className="flex items-center gap-1.5 font-medium">
                                  <LogIn size={14} className="text-emerald-500 shrink-0" />
                                  <span>{loginDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                                </div>
                              ) : (
                                <span className="text-slate-400 dark:text-slate-500">-</span>
                              )}
                            </td>

                            {/* Logout Time */}
                            <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">
                              {isActiveNow ? (
                                <div className="inline-flex items-center gap-2">
                                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold text-xs border border-emerald-200 dark:border-emerald-800/60">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                                    <span>Active Now</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleManualClockOut(record.userId || record.user?.id, record.user?.name)}
                                    disabled={clockingOutId === (record.userId || record.user?.id)}
                                    title="Click to clock out this employee if they forgot to log out"
                                    className="px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-800 rounded-md transition-colors cursor-pointer"
                                  >
                                    {clockingOutId === (record.userId || record.user?.id) ? '...' : 'Clock Out'}
                                  </button>
                                </div>
                              ) : logoutDate ? (
                                <div className="flex items-center gap-1.5 font-medium">
                                  <LogOut size={14} className="text-orange-500 shrink-0" />
                                  <span>{logoutDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                                </div>
                              ) : (
                                <span className="text-slate-400 dark:text-slate-500">-</span>
                              )}
                            </td>

                            {/* Active Hours */}
                            <td className="px-6 py-3.5 text-right font-bold text-slate-800 dark:text-slate-100">
                              {isActiveNow ? (
                                <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60 inline-flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                                  In Session...
                                </span>
                              ) : typeof activeHours === 'number' && activeHours > 0 ? (
                                <div className="inline-flex flex-col items-end">
                                  <div className={`inline-flex items-center gap-1 font-extrabold px-2 py-0.5 rounded-md border text-xs ${
                                    activeHours >= targetHrs - 0.05
                                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200' 
                                      : 'text-amber-700 bg-amber-50 border-amber-200'
                                  }`}>
                                    <Clock size={12} className={activeHours >= targetHrs - 0.05 ? 'text-emerald-500' : 'text-amber-500'} />
                                    <span>{activeHours.toFixed(1)} / {targetHrs.toFixed(1)} hrs</span>
                                  </div>
                                  {shortfallHours > 0 && (
                                    <span className="text-[10px] text-amber-600 font-semibold mt-0.5">
                                      -{shortfallHours.toFixed(1)}h shortfall
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400 text-xs">0.0 hrs</span>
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
        )}
      </div>
    </div>
  );
}
