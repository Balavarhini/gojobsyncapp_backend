'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  Video,
  Phone,
  MapPin,
  Plus,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  Building2,
  Sparkles,
  Send,
  CalendarCheck2,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';

export interface InterviewItem {
  id: string;
  scheduledAt: string;
  applicationId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string;
  jobTitle: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:30 AM"
  type: 'video' | 'phone' | 'in_person';
  meetingUrl?: string;
  location?: string;
  interviewerName: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
  candidateResponse?: string;
  notes?: string;
}

export interface HiringEvent {
  id: string;
  title: string;
  type: 'Walk-in Drive' | 'Campus Hiring' | 'Virtual Screening Day';
  date: string;
  time: string;
  location: string;
  expectedHires: number;
  registeredCount: number;
  status: 'Upcoming' | 'Live Today' | 'Completed';
}

const DEFAULT_EVENTS: HiringEvent[] = [
  {
    id: 'ev-1',
    title: 'Super-Saturday Walk-in Tech Drive',
    type: 'Walk-in Drive',
    date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    time: '09:00 AM - 04:00 PM',
    location: 'Corporate HQ, OMR IT Corridor, Chennai',
    expectedHires: 12,
    registeredCount: 48,
    status: 'Upcoming'
  },
  {
    id: 'ev-2',
    title: 'Top Tier Engineering Campus Drive',
    type: 'Campus Hiring',
    date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    time: '10:00 AM - 05:00 PM',
    location: 'Virtual / Google Meet',
    expectedHires: 20,
    registeredCount: 110,
    status: 'Upcoming'
  }
];

function getTodayLocalDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const ALLOWED_INPUT_CONTROL_KEYS = new Set([
  'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'F5',
]);

export default function EmployerInterviewsView() {
  const [activeTab, setActiveTab] = useState<'calendar' | 'list' | 'events'>('calendar');
  const [interviews, setInterviews] = useState<InterviewItem[]>([]);
  const [interviewsLoading, setInterviewsLoading] = useState(true);
  const [editingInterview, setEditingInterview] = useState<InterviewItem | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduleMode, setRescheduleMode] = useState<'video' | 'phone' | 'in_person'>('video');
  const [reschedulePlace, setReschedulePlace] = useState('');
  const [rescheduleInterviewer, setRescheduleInterviewer] = useState('');
  const [rescheduleNotes, setRescheduleNotes] = useState('');
  const [savingReschedule, setSavingReschedule] = useState(false);

  const [events, setEvents] = useState<HiringEvent[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('gjs_employer_events');
      if (saved) {
        try { return JSON.parse(saved); } catch {}
      }
    }
    return DEFAULT_EVENTS;
  });

  // Schedule Modal
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [candName, setCandName] = useState('');
  const [nameError, setNameError] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candPhone, setCandPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [jobTitle, setJobTitle] = useState('Frontend Developer');
  const [intDate, setIntDate] = useState(() => getTodayLocalDate());
  const [dateError, setDateError] = useState('');
  const [intTime, setIntTime] = useState('11:00 AM');
  const [intType, setIntType] = useState<'video' | 'phone' | 'in_person'>('video');
  const [meetingUrl, setMeetingUrl] = useState('https://meet.google.com/new');
  const [interviewer, setInterviewer] = useState('Hiring Manager');
  const [notes, setNotes] = useState('');

  // Selected date for calendar view
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    let active = true;
    fetch('/api/employer/interviews')
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error || 'Could not load interviews.');
        return data;
      })
      .then((data) => {
        if (!active) return;
        const mapped = (Array.isArray(data) ? data : []).map((item: any): InterviewItem => {
          const date = new Date(item.scheduledAt);
          return {
            id: item.id,
            scheduledAt: item.scheduledAt,
            applicationId: item.candidateApplication?.id || '',
            candidateName: item.candidateApplication?.candidateAccount?.name || 'Candidate',
            candidateEmail: item.candidateApplication?.candidateAccount?.email || '',
            candidatePhone: item.candidateApplication?.candidateAccount?.phone || '',
            jobTitle: item.requirement?.title || 'Job',
            date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
            time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: item.mode || item.type || 'video',
            meetingUrl: item.meetingLink || undefined,
            location: item.address || undefined,
            interviewerName: item.interviewerName || 'Interviewer',
            status: item.status,
            candidateResponse: item.candidateResponse,
            notes: item.notes || undefined,
          };
        });
        setInterviews(mapped);
      })
      .catch((error) => {
        console.error('[EmployerInterviews] Failed to load interviews.', error);
        toast.error(error instanceof Error ? error.message : 'Could not load interviews.');
      })
      .finally(() => {
        if (active) setInterviewsLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('gjs_employer_events', JSON.stringify(events));
    }
  }, [events]);

  const handleCreateInterview = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = candName.trim().replace(/\s+/g, ' ');
    if (!cleanedName || !candEmail.trim()) {
      if (!cleanedName) {
        setNameError('Candidate Name is required.');
      }
      toast.error('Please enter candidate name and email');
      return;
    }

    if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(cleanedName)) {
      setNameError('Candidate Name must contain alphabetic characters and spaces only.');
      toast.error('Candidate Name must contain alphabetic characters only');
      return;
    }

    const todayLocal = getTodayLocalDate();
    if (!intDate || intDate < todayLocal) {
      setDateError('Past dates cannot be selected. Please choose today or a future date.');
      setIntDate(todayLocal);
      toast.error('Past dates cannot be selected. Please choose today or a future interview date.');
      return;
    }

    const cleanedPhone = candPhone.trim();
    if (cleanedPhone && !/^\d+$/.test(cleanedPhone)) {
      setPhoneError('Candidate Phone must contain numeric digits (0-9) only.');
      toast.error('Candidate Phone must contain numeric digits only');
      return;
    }

    const newInt: InterviewItem = {
      id: `int-${Date.now()}`,
      scheduledAt: new Date(`${intDate}T11:00:00`).toISOString(),
      applicationId: '',
      candidateName: cleanedName,
      candidateEmail: candEmail.trim(),
      candidatePhone: cleanedPhone,
      jobTitle: jobTitle.trim(),
      date: intDate,
      time: intTime,
      type: intType,
      meetingUrl: intType === 'video' ? meetingUrl : undefined,
      interviewerName: interviewer.trim(),
      status: 'scheduled',
      notes: notes.trim()
    };

    setInterviews(prev => [newInt, ...prev]);
    toast.success(`Interview scheduled for ${cleanedName}!`);
    setShowScheduleModal(false);

    // Reset fields
    setCandName('');
    setNameError('');
    setCandEmail('');
    setCandPhone('');
    setPhoneError('');
    setDateError('');
    setNotes('');
  };

  const cancelInterview = async (item: InterviewItem) => {
    if (!window.confirm(`Cancel the interview with ${item.candidateName}?`)) return;
    try {
      const response = await fetch(`/api/employer/interviews/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || 'Could not cancel interview.');
      setInterviews((current) => current.map((interview) =>
        interview.id === item.id ? { ...interview, status: 'cancelled' } : interview
      ));
      toast.success(data.notificationSent
        ? 'Interview cancelled and candidate notified.'
        : 'Interview cancelled. Notification delivery could not be confirmed.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not cancel interview.');
    }
  };

  const openReschedule = (item: InterviewItem) => {
    const date = new Date(item.scheduledAt);
    setRescheduleDate(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`);
    setRescheduleTime(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`);
    setRescheduleMode(item.type);
    setReschedulePlace(item.type === 'in_person' ? item.location || '' : item.meetingUrl || '');
    setRescheduleInterviewer(item.interviewerName);
    setRescheduleNotes(item.notes || '');
    setEditingInterview(item);
  };

  const submitReschedule = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingInterview) return;
    const scheduledAt = new Date(`${rescheduleDate}T${rescheduleTime}:00`);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
      toast.error('Choose a future interview date and time.');
      return;
    }
    if (!rescheduleInterviewer.trim()) {
      toast.error('Interviewer name is required.');
      return;
    }
    if (rescheduleMode === 'video' && !reschedulePlace.trim()) {
      toast.error('A meeting link is required for video interviews.');
      return;
    }
    if (rescheduleMode === 'in_person' && !reschedulePlace.trim()) {
      toast.error('An address is required for in-person interviews.');
      return;
    }
    setSavingReschedule(true);
    try {
      const response = await fetch(`/api/employer/interviews/${editingInterview.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reschedule',
          scheduledAt: scheduledAt.toISOString(),
          mode: rescheduleMode,
          meetingLink: rescheduleMode === 'video' ? reschedulePlace : undefined,
          address: rescheduleMode === 'in_person' ? reschedulePlace : undefined,
          interviewerName: rescheduleInterviewer,
          notes: rescheduleNotes,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || 'Could not reschedule interview.');
      const updatedAt = data.interview.scheduledAt;
      const date = new Date(updatedAt);
      setInterviews((current) => current.map((interview) => interview.id === editingInterview.id ? {
        ...interview,
        scheduledAt: updatedAt,
        date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
        time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: rescheduleMode,
        meetingUrl: rescheduleMode === 'video' ? reschedulePlace : undefined,
        location: rescheduleMode === 'in_person' ? reschedulePlace : undefined,
        interviewerName: rescheduleInterviewer,
        notes: rescheduleNotes || undefined,
        candidateResponse: 'pending',
      } : interview));
      setEditingInterview(null);
      toast.success(data.notificationSent
        ? 'Interview rescheduled and candidate notified.'
        : 'Interview rescheduled. Notification delivery could not be confirmed.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not reschedule interview.');
    } finally {
      setSavingReschedule(false);
    }
  };

  // Metrics
  const todayStr = getTodayLocalDate();
  const todayInterviews = interviews.filter(i => i.date === todayStr && i.status === 'scheduled');
  const totalUpcoming = interviews.filter(i => i.status === 'scheduled').length;
  const totalCompleted = interviews.filter(i => i.status === 'completed').length;

  // Calendar Days calculation
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days: Array<{ dayNum: number; dateStr: string; isCurrentMonth: boolean }> = [];

    // Prev month padding
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const mm = String(month).padStart(2, '0');
      days.push({ dayNum: d, dateStr: `${year}-${mm}-${String(d).padStart(2, '0')}`, isCurrentMonth: false });
    }

    // Current month days
    for (let i = 1; i <= totalDays; i++) {
      const mm = String(month + 1).padStart(2, '0');
      days.push({ dayNum: i, dateStr: `${year}-${mm}-${String(i).padStart(2, '0')}`, isCurrentMonth: true });
    }

    return days;
  }, [currentDate]);

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold">
              <CalendarCheck2 size={20} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Interview Availability & Hiring Events
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage candidate interviews, video meeting links, and recruitment drives.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => toast('Schedule an interview from the relevant applicant in Applications.')}
            className="px-4 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Plus size={16} /> Schedule from applicant
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Today&apos;s Interviews</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900">{todayInterviews.length}</span>
            <span className="text-xs font-bold text-emerald-600">Active Slots</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Scheduled</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-indigo-600">{totalUpcoming}</span>
            <span className="text-xs font-bold text-slate-500">Upcoming</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Completed Rounds</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-emerald-600">{totalCompleted}</span>
            <span className="text-xs font-bold text-slate-500">Evaluated</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Hiring Drives</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-amber-600">{events.length}</span>
            <span className="text-xs font-bold text-amber-700">Events Active</span>
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('calendar')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'calendar'
              ? 'bg-[#EEF2FF] text-[#4F46E5] shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          📅 Calendar Grid View
        </button>
        <button
          onClick={() => setActiveTab('list')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'list'
              ? 'bg-[#EEF2FF] text-[#4F46E5] shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          📋 Upcoming Interviews List ({interviews.length})
        </button>
        <button
          onClick={() => setActiveTab('events')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'events'
              ? 'bg-[#EEF2FF] text-[#4F46E5] shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          🏢 Hiring Drives & Events ({events.length})
        </button>
      </div>

      {/* TAB 1: CALENDAR VIEW */}
      {activeTab === 'calendar' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900">
                {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setCurrentDate(new Date())}
                className="px-3 py-1 text-xs font-bold text-slate-700 rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                Today
              </button>
              <button
                onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Days Header */}
          <div className="grid grid-cols-7 text-center text-xs font-bold text-slate-400 uppercase py-2 border-b border-slate-100">
            <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((d, idx) => {
              const dayInterviews = interviews.filter(i => i.date === d.dateStr);
              const isToday = d.dateStr === todayStr;

              return (
                <div
                  key={idx}
                  className={`min-h-[100px] p-2 rounded-2xl border transition-all ${
                    !d.isCurrentMonth
                      ? 'bg-slate-50/50 border-slate-100 text-slate-300'
                      : isToday
                      ? 'bg-indigo-50/40 border-indigo-200 text-slate-800'
                      : 'bg-white border-slate-200/80 text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-bold ${isToday ? 'w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center' : ''}`}>
                      {d.dayNum}
                    </span>
                    {dayInterviews.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                    )}
                  </div>

                  <div className="space-y-1 mt-1">
                    {dayInterviews.map((intItem) => (
                      <div
                        key={intItem.id}
                        className={`p-1.5 rounded-lg text-[10px] leading-tight font-semibold border ${
                          intItem.status === 'completed'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : intItem.status === 'cancelled'
                            ? 'bg-rose-50 border-rose-200 text-rose-800 line-through opacity-70'
                            : 'bg-indigo-50 border-indigo-200 text-indigo-900'
                        }`}
                        title={`${intItem.time} - ${intItem.candidateName} (${intItem.jobTitle})`}
                      >
                        <div className="flex items-center gap-1 font-bold">
                          {intItem.type === 'video' ? <Video size={10} className="text-indigo-600" /> : <Phone size={10} className="text-blue-600" />}
                          <span>{intItem.time}</span>
                        </div>
                        <div className="truncate font-normal">{intItem.candidateName}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: LIST VIEW */}
      {activeTab === 'list' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Scheduled Candidates</span>
            <span className="text-xs text-slate-400">{interviews.length} Total</span>
          </div>

          <div className="divide-y divide-slate-100">
            {interviewsLoading ? (
              <div className="p-12 text-center text-slate-400 text-sm">Loading interviews...</div>
            ) : interviews.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-sm">
                No interviews scheduled yet. Schedule from the relevant applicant in Applications.
              </div>
            ) : (
              interviews.map((item) => (
                <div key={item.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold shrink-0 mt-0.5">
                      {item.type === 'video' ? <Video size={18} /> : item.type === 'phone' ? <Phone size={18} /> : <MapPin size={18} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900">{item.candidateName}</h4>
                        <span className="text-[11px] font-semibold text-slate-500">• {item.jobTitle}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : item.status === 'cancelled'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        }`}>
                          {item.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-500 mt-1 flex-wrap">
                        <span className="flex items-center gap-1 font-semibold text-slate-700">
                          <CalendarIcon size={12} className="text-indigo-600" /> {item.date} at {item.time}
                        </span>
                        <span>Interviewer: {item.interviewerName}</span>
                        {item.candidateResponse && item.candidateResponse !== 'pending' && (
                          <span className="font-semibold text-indigo-600">
                            Candidate: {item.candidateResponse === 'accepted' ? 'Accepted' : 'Requested reschedule'}
                          </span>
                        )}
                        {item.meetingUrl && (
                          <a
                            href={item.meetingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-600 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <ExternalLink size={12} /> Join Google Meet
                          </a>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-xs text-slate-400 mt-1 italic">&ldquo;{item.notes}&rdquo;</p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {item.status === 'scheduled' && (
                      <>
                        <button
                          onClick={() => openReschedule(item)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
                        >
                          Reschedule
                        </button>
                        <button
                          onClick={() => cancelInterview(item)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {editingInterview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setEditingInterview(null)}
        >
          <form
            onSubmit={submitReschedule}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Reschedule interview</h3>
                <p className="text-xs text-slate-500 mt-1">{editingInterview.candidateName} · {editingInterview.jobTitle}</p>
              </div>
              <button type="button" onClick={() => setEditingInterview(null)} aria-label="Close reschedule form">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-bold text-slate-700">
                Date
                <input
                  type="date"
                  required
                  min={getTodayLocalDate()}
                  value={rescheduleDate}
                  onChange={(event) => setRescheduleDate(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-normal"
                />
              </label>
              <label className="text-xs font-bold text-slate-700">
                Time
                <input
                  type="time"
                  required
                  value={rescheduleTime}
                  onChange={(event) => setRescheduleTime(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-normal"
                />
              </label>
            </div>
            <label className="block text-xs font-bold text-slate-700">
              Mode
              <select
                value={rescheduleMode}
                onChange={(event) => setRescheduleMode(event.target.value as 'video' | 'phone' | 'in_person')}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-normal"
              >
                <option value="video">Video call</option>
                <option value="phone">Phone</option>
                <option value="in_person">In-person</option>
              </select>
            </label>
            {rescheduleMode !== 'phone' && (
              <label className="block text-xs font-bold text-slate-700">
                {rescheduleMode === 'video' ? 'Meeting link' : 'Address'}
                <input
                  type={rescheduleMode === 'video' ? 'url' : 'text'}
                  required
                  value={reschedulePlace}
                  onChange={(event) => setReschedulePlace(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-normal"
                />
              </label>
            )}
            <label className="block text-xs font-bold text-slate-700">
              Interviewer name
              <input
                required
                value={rescheduleInterviewer}
                onChange={(event) => setRescheduleInterviewer(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-normal"
              />
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Notes
              <textarea
                rows={3}
                value={rescheduleNotes}
                onChange={(event) => setRescheduleNotes(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-normal"
              />
            </label>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setEditingInterview(null)} className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600">
                Cancel
              </button>
              <button type="submit" disabled={savingReschedule} className="rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
                {savingReschedule ? 'Saving...' : 'Save and notify candidate'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: HIRING DRIVES / EVENTS */}
      {activeTab === 'events' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <div key={ev.id} className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-3">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  {ev.type}
                </span>
                <span className="text-xs font-bold text-emerald-600">{ev.status}</span>
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{ev.title}</h3>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <MapPin size={13} className="text-indigo-600" /> {ev.location}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Date & Time</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">{ev.date}</span>
                  <span className="text-[11px] text-slate-500">{ev.time}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Candidates</span>
                  <span className="font-bold text-indigo-600 text-sm mt-0.5 block">{ev.registeredCount} Registered</span>
                  <span className="text-[11px] text-slate-500">Target: {ev.expectedHires} hires</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SCHEDULE INTERVIEW MODAL */}
      {showScheduleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
          onClick={() => setShowScheduleModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <CalendarIcon size={16} />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">Schedule Interview Slot</h3>
              </div>
              <button onClick={() => setShowScheduleModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateInterview} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Candidate Name *</label>
                  <input
                    type="text"
                    required
                    pattern="[A-Za-z ]+"
                    title="Only alphabetic characters and spaces are allowed"
                    maxLength={100}
                    placeholder="e.g. Anand Kumar"
                    value={candName}
                    onKeyDown={(e) => {
                      if (
                        ALLOWED_INPUT_CONTROL_KEYS.has(e.key) ||
                        e.ctrlKey ||
                        e.metaKey ||
                        e.altKey
                      ) {
                        return;
                      }
                      if (!/^[A-Za-z ]$/.test(e.key)) {
                        e.preventDefault();
                        setNameError('Only alphabetic characters and spaces are allowed.');
                      } else {
                        setNameError('');
                      }
                    }}
                    onBeforeInput={(e) => {
                      const data = (e.nativeEvent as InputEvent | undefined)?.data;
                      if (data && /[^A-Za-z ]/.test(data)) {
                        e.preventDefault();
                        setNameError('Only alphabetic characters and spaces are allowed.');
                      }
                    }}
                    onPaste={(e) => {
                      const pasted = e.clipboardData.getData('text');
                      if (/[^A-Za-z ]/.test(pasted)) {
                        e.preventDefault();
                        setNameError('Invalid input rejected: only alphabetic characters and spaces are allowed.');
                      } else {
                        setNameError('');
                      }
                    }}
                    onDrop={(e) => {
                      const dropped = e.dataTransfer?.getData('text') || '';
                      if (/[^A-Za-z ]/.test(dropped)) {
                        e.preventDefault();
                        setNameError('Invalid input rejected: only alphabetic characters and spaces are allowed.');
                      }
                    }}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const sanitized = raw.replace(/[^A-Za-z ]/g, '');
                      if (raw !== sanitized) {
                        setNameError('Only alphabetic characters and spaces are allowed.');
                      } else {
                        setNameError('');
                      }
                      setCandName(sanitized);
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs focus:outline-none focus:ring-2 ${
                      nameError
                        ? 'border-rose-400 focus:ring-rose-500'
                        : 'border-slate-200 focus:ring-indigo-500'
                    }`}
                  />
                  {nameError && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">{nameError}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Candidate Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="candidate@gmail.com"
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Candidate Phone (Numeric Only)</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    title="Only numeric digits (0-9) are allowed"
                    maxLength={15}
                    placeholder="e.g. 9876543210"
                    value={candPhone}
                    onKeyDown={(e) => {
                      if (
                        ALLOWED_INPUT_CONTROL_KEYS.has(e.key) ||
                        e.ctrlKey ||
                        e.metaKey ||
                        e.altKey
                      ) {
                        return;
                      }
                      if (!/^[0-9]$/.test(e.key)) {
                        e.preventDefault();
                        setPhoneError('Only numeric digits (0-9) are allowed.');
                      } else {
                        setPhoneError('');
                      }
                    }}
                    onBeforeInput={(e) => {
                      const data = (e.nativeEvent as InputEvent | undefined)?.data;
                      if (data && /[^0-9]/.test(data)) {
                        e.preventDefault();
                        setPhoneError('Only numeric digits (0-9) are allowed.');
                      }
                    }}
                    onPaste={(e) => {
                      const pasted = e.clipboardData.getData('text');
                      if (/[^0-9]/.test(pasted)) {
                        e.preventDefault();
                        setPhoneError('Invalid input rejected: only numeric digits (0-9) are allowed.');
                      } else {
                        setPhoneError('');
                      }
                    }}
                    onDrop={(e) => {
                      const dropped = e.dataTransfer?.getData('text') || '';
                      if (/[^0-9]/.test(dropped)) {
                        e.preventDefault();
                        setPhoneError('Invalid input rejected: only numeric digits (0-9) are allowed.');
                      }
                    }}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const numericVal = raw.replace(/\D/g, '').slice(0, 15);
                      if (raw !== numericVal) {
                        setPhoneError('Only numeric digits (0-9) are allowed.');
                      } else {
                        setPhoneError('');
                      }
                      setCandPhone(numericVal);
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs focus:outline-none focus:ring-2 ${
                      phoneError
                        ? 'border-rose-400 focus:ring-rose-500'
                        : 'border-slate-200 focus:ring-indigo-500'
                    }`}
                  />
                  {phoneError && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">{phoneError}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Job Role *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. React Developer"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Interview Date *</label>
                  <input
                    type="date"
                    required
                    min={getTodayLocalDate()}
                    title="Select today or a future date"
                    value={intDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      const todayLocal = getTodayLocalDate();
                      if (!val) {
                        setDateError('');
                        setIntDate('');
                        return;
                      }
                      const parsedYear = Number(val.slice(0, 4));
                      if (parsedYear >= 1900 && val < todayLocal) {
                        setDateError('Past dates cannot be selected. Choose today or a future date.');
                        toast.error('Past dates cannot be selected');
                        e.currentTarget.value = todayLocal;
                        setIntDate(todayLocal);
                        return;
                      }
                      setDateError('');
                      setIntDate(val);
                    }}
                    onBlur={(e) => {
                      const val = e.currentTarget.value;
                      const todayLocal = getTodayLocalDate();
                      if (val && val < todayLocal) {
                        setDateError('Past dates cannot be selected. Choose today or a future date.');
                        e.currentTarget.value = todayLocal;
                        setIntDate(todayLocal);
                      }
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs focus:outline-none focus:ring-2 ${
                      dateError
                        ? 'border-rose-400 focus:ring-rose-500'
                        : 'border-slate-200 focus:ring-indigo-500'
                    }`}
                  />
                  {dateError && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">{dateError}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Time Slot *</label>
                  <input
                    type="text"
                    required
                    placeholder="11:00 AM"
                    value={intTime}
                    onChange={(e) => setIntTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mode *</label>
                  <select
                    value={intType}
                    onChange={(e) => setIntType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="video">Google Meet / Video</option>
                    <option value="phone">Phone Call</option>
                    <option value="in_person">In Person (Office)</option>
                  </select>
                </div>
              </div>

              {intType === 'video' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Google Meet / Meeting Link</label>
                  <input
                    type="url"
                    placeholder="https://meet.google.com/..."
                    value={meetingUrl}
                    onChange={(e) => setMeetingUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Interviewer Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Lead Engineer"
                    value={interviewer}
                    onChange={(e) => setInterviewer(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Evaluation Focus / Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. System design, live coding"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                >
                  <Send size={13} /> Confirm Slot & Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
