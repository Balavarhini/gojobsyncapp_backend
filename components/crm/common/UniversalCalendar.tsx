'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { 
  ChevronLeft, ChevronRight, CheckCircle2, CalendarClock, Briefcase, Plus, X, 
  Calendar as CalendarIcon, Trash2, Video, Users, Clock, Link as LinkIcon, 
  Send, Mail, Search, AlertCircle, Loader2 
} from 'lucide-react';
import toast from 'react-hot-toast';

type CalendarEvent = {
  id: string;
  dbId: string;
  type: 'task' | 'leave' | 'interview' | 'meeting';
  title: string;
  date: string;
  status: string;
  priority?: string;
  details?: any;
};

export default function UniversalCalendar() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Filters
  const [showTasks, setShowTasks] = useState(true);
  const [showLeaves, setShowLeaves] = useState(true);
  const [showMeetings, setShowMeetings] = useState(true);

  // Modals
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [addEventType, setAddEventType] = useState<'task' | 'leave' | 'meeting'>('task');

  // Meeting schedule attendee & details state
  const [employees, setEmployees] = useState<{ id: string; name: string; email: string; role?: string; designation?: string; department?: string }[]>([]);
  const [taggedEmployees, setTaggedEmployees] = useState<{ id: string; name: string; email: string; role?: string; designation?: string }[]>([]);
  const [externalGuests, setExternalGuests] = useState<string[]>([]);
  const [guestInput, setGuestInput] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [isEmployeeDropdownOpen, setIsEmployeeDropdownOpen] = useState(false);
  const [meetingTime, setMeetingTime] = useState('10:00');
  const [meetingDuration, setMeetingDuration] = useState('60');
  const [notifyAttendees, setNotifyAttendees] = useState(true);
  const [submittingEvent, setSubmittingEvent] = useState(false);

  useEffect(() => {
    fetch('/api/hr/employees')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setEmployees(data);
      })
      .catch(console.error);
  }, []);

  const handleTagEmployee = (emp: { id: string; name: string; email: string; role?: string; designation?: string }) => {
    if (taggedEmployees.some(e => e.id === emp.id)) {
      toast('Employee already tagged', { icon: 'ℹ️' });
      return;
    }
    setTaggedEmployees(prev => [...prev, emp]);
    setEmployeeSearch('');
    setIsEmployeeDropdownOpen(false);
  };

  const handleRemoveEmployee = (id: string) => {
    setTaggedEmployees(prev => prev.filter(e => e.id !== id));
  };

  const handleAddGuest = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    const email = guestInput.trim();
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid guest email');
      return;
    }
    if (externalGuests.includes(email) || taggedEmployees.some(emp => emp.email.toLowerCase() === email.toLowerCase())) {
      toast('Email already added', { icon: 'ℹ️' });
      return;
    }
    setExternalGuests(prev => [...prev, email]);
    setGuestInput('');
  };

  const handleRemoveGuest = (email: string) => {
    setExternalGuests(prev => prev.filter(g => g !== email));
  };

  const handleCloseAddModal = () => {
    setSelectedDay(null);
    setTaggedEmployees([]);
    setExternalGuests([]);
    setGuestInput('');
    setEmployeeSearch('');
    setIsEmployeeDropdownOpen(false);
    setSubmittingEvent(false);
  };

  const filteredEmployees = employees.filter(emp => {
    const q = employeeSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      emp.name?.toLowerCase().includes(q) ||
      emp.email?.toLowerCase().includes(q) ||
      emp.designation?.toLowerCase().includes(q) ||
      emp.role?.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    if (user) {
      fetchEvents();
    }
  }, [user]);

  const fetchEvents = async () => {
    try {
      const res = await fetch(`/api/user/calendar?userId=${user?.id}`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data);
      }
    } catch (error) {
      toast.error('Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const daysInMonth = getDaysInMonth(currentDate.getFullYear(), currentDate.getMonth());
  const firstDay = getFirstDayOfMonth(currentDate.getFullYear(), currentDate.getMonth());
  
  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // Filter events
  const filteredEvents = events.filter(e => {
    if (e.type === 'task' && !showTasks) return false;
    if (e.type === 'leave' && !showLeaves) return false;
    if ((e.type === 'interview' || e.type === 'meeting') && !showMeetings) return false;
    return true;
  });

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDay || !user) return;

    const formData = new FormData(e.target as HTMLFormElement);
    const type = addEventType;

    try {
      if (type === 'task') {
        setSubmittingEvent(true);
        const res = await fetch('/api/user/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            text: formData.get('title'),
            priority: formData.get('priority')
          })
        });
        if (res.ok) {
          toast.success('Task added');
          fetchEvents();
          handleCloseAddModal();
        } else toast.error('Failed to add task');
      } else if (type === 'leave') {
        setSubmittingEvent(true);
        const res = await fetch('/api/user/leaves', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            type: 'leave',
            startDate: selectedDay.toISOString().split('T')[0],
            endDate: selectedDay.toISOString().split('T')[0],
            reason: formData.get('title')
          })
        });
        if (res.ok) {
          toast.success('Leave requested');
          fetchEvents();
          handleCloseAddModal();
        } else toast.error('Failed to request leave');
      } else if (type === 'meeting') {
        const title = (formData.get('title') as string || '').trim();
        if (!title) {
          toast.error('Please enter a meeting title / agenda');
          return;
        }

        const participantUserIds = taggedEmployees.map(e => e.id);
        const participantNames = [
          ...taggedEmployees.map(e => `${e.name}${e.designation || e.role ? ` (${e.designation || e.role})` : ''}`),
          ...externalGuests
        ];
        const participantEmails = [
          ...taggedEmployees.map(e => e.email),
          ...externalGuests
        ];

        if (participantEmails.length === 0) {
          toast.error('Please tag at least one attendee or enter guest email');
          return;
        }

        const timeVal = (formData.get('time') as string) || meetingTime;
        const durationVal = Number(formData.get('duration') || meetingDuration || 60);
        const meetingLink = (formData.get('meetingLink') as string || '').trim();
        const notes = (formData.get('notes') as string || '').trim();

        setSubmittingEvent(true);
        const res = await fetch('/api/crm/meetings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            description: notes,
            meetingDate: selectedDay.toISOString(),
            time: timeVal,
            duration: durationVal,
            meetingLink,
            clientId: user.id,
            organizerName: user.name || 'Team Lead',
            organizerEmail: user.email,
            participantUserIds,
            participantNames,
            participantEmails,
            notifyAttendees
          })
        });

        if (res.ok) {
          toast.success(
            notifyAttendees 
              ? `Meeting scheduled! In-app notifications & emails sent to ${participantEmails.length} attendee(s).`
              : 'Meeting scheduled successfully'
          );
          fetchEvents();
          handleCloseAddModal();
        } else {
          toast.error('Failed to schedule meeting');
        }
      }
    } catch {
      toast.error('Error adding event');
    } finally {
      setSubmittingEvent(false);
    }
  };

  const markTaskComplete = async (taskId: string) => {
    try {
      const res = await fetch('/api/user/tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, completed: true })
      });
      if (res.ok) {
        toast.success('Task completed');
        fetchEvents();
        setSelectedEvent(null);
      }
    } catch {
      toast.error('Failed to complete task');
    }
  };

  const handleDeleteEvent = async (eventId: string, type: string) => {
    if (!confirm('Are you sure you want to delete this event?')) return;
    
    try {
      let res;
      if (type === 'task') {
        res = await fetch(`/api/user/tasks?id=${eventId}`, { method: 'DELETE' });
      } else if (type === 'leave') {
        res = await fetch(`/api/user/leaves?id=${eventId}`, { method: 'DELETE' });
      } else if (type === 'meeting') {
        res = await fetch(`/api/crm/meetings/${eventId}`, { method: 'DELETE' });
      }
      
      if (res && res.ok) {
        toast.success(`${type === 'meeting' ? 'Meeting' : type} deleted successfully`);
        fetchEvents();
        setSelectedEvent(null);
      } else if (res) {
        toast.error(`Failed to delete ${type}`);
      }
    } catch {
      toast.error('Error deleting event');
    }
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><div className="spinner" style={{width: 30, height: 30}} /></div>;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="p-4 border-b border-gray-100 flex flex-wrap gap-4 items-center justify-between bg-slate-50">
        <div className="flex items-center gap-4">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-200 rounded-full text-slate-600 transition-colors">
            <ChevronLeft size={20} />
          </button>
          <h2 className="text-xl font-bold text-slate-800 w-48 text-center">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h2>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-200 rounded-full text-slate-600 transition-colors">
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setShowTasks(!showTasks)} className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${showTasks ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}><CheckCircle2 size={14} /> Tasks</button>
          <button onClick={() => setShowLeaves(!showLeaves)} className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${showLeaves ? 'bg-rose-100 text-rose-700' : 'bg-gray-100 text-gray-500'}`}><CalendarClock size={14} /> Leaves</button>
          <button onClick={() => setShowMeetings(!showMeetings)} className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${showMeetings ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'}`}><Video size={14} /> Meeting Schedule</button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 border-b border-gray-100 bg-slate-50">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">{day}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 bg-gray-100 gap-[1px]">
        {blanks.map(blank => <div key={`blank-${blank}`} className="min-h-[140px] bg-slate-50/50 p-2"></div>)}
        
        {days.map(day => {
          const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
          const isToday = new Date().toDateString() === date.toDateString();
          
          const dayEvents = filteredEvents.filter(e => new Date(e.date).toDateString() === date.toDateString());

          return (
            <div 
              key={day} 
              onClick={() => setSelectedDay(date)}
              className={`min-h-[140px] bg-white p-2 transition-colors hover:bg-blue-50/30 cursor-pointer group relative ${isToday ? 'bg-blue-50/10' : ''}`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className={`w-7 h-7 flex items-center justify-center rounded-full text-sm font-semibold ${isToday ? 'bg-blue-600 text-white shadow-md' : 'text-slate-700 group-hover:bg-gray-100'}`}>
                  {day}
                </span>
                <button className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-blue-600 transition-opacity"><Plus size={14} /></button>
              </div>
              
              <div className="space-y-1.5 mt-1">
                {dayEvents.slice(0, 4).map(evt => (
                  <div 
                    key={evt.id} 
                    onClick={(e) => { e.stopPropagation(); setSelectedEvent(evt); }}
                    className={`text-[11px] p-1.5 rounded-md truncate font-medium cursor-pointer transition-colors ${
                      evt.type === 'task' ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-100' :
                      evt.type === 'leave' ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-100' :
                      'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-100'
                    }`}
                  >
                    {evt.title}
                  </div>
                ))}
                {dayEvents.length > 4 && (
                  <div className="text-[10px] text-slate-500 font-medium pl-1">+{dayEvents.length - 4} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Event Modal */}
      {selectedDay && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in" onClick={handleCloseAddModal}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg sm:max-w-xl max-h-[92vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/80 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  {addEventType === 'meeting' ? <Video size={20} /> : <CalendarIcon size={20} />}
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">
                    {addEventType === 'meeting' ? 'Schedule a Meeting' : 'Add Calendar Event'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    For <span className="font-bold text-slate-700 dark:text-slate-200">{selectedDay.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </p>
                </div>
              </div>
              <button onClick={handleCloseAddModal} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddEvent} className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
              {/* Event Type Switcher */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Event Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'task', label: 'Task', icon: CheckCircle2 },
                    { id: 'leave', label: 'Leave', icon: CalendarClock },
                    { id: 'meeting', label: 'Meeting Schedule', icon: Video }
                  ].map(t => {
                    const Icon = t.icon;
                    const active = addEventType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAddEventType(t.id as any)}
                        className={`py-2 px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          active 
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        <Icon size={14} />
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title / Reason */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {addEventType === 'meeting' ? 'Meeting Title / Agenda *' : 'Title / Reason *'}
                </label>
                <input
                  required
                  type="text"
                  name="title"
                  placeholder={addEventType === 'meeting' ? "e.g. Client Demo & Roadmap Discussion" : "What's happening?"}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* TASK SPECIFIC */}
              {addEventType === 'task' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Priority
                  </label>
                  <select name="priority" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>
                </div>
              )}

              {/* MEETING SPECIFIC FIELDS */}
              {addEventType === 'meeting' && (
                <>
                  {/* Time & Duration */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                        <Clock size={13} className="text-indigo-600" />
                        <span>Meeting Time *</span>
                      </label>
                      <input
                        type="time"
                        name="time"
                        value={meetingTime}
                        onChange={(e) => setMeetingTime(e.target.value)}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Duration
                      </label>
                      <select
                        name="duration"
                        value={meetingDuration}
                        onChange={(e) => setMeetingDuration(e.target.value)}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="15">15 minutes</option>
                        <option value="30">30 minutes</option>
                        <option value="45">45 minutes</option>
                        <option value="60">1 hour (60 mins)</option>
                        <option value="90">1.5 hours (90 mins)</option>
                        <option value="120">2 hours (120 mins)</option>
                      </select>
                    </div>
                  </div>

                  {/* Meeting Link / Location */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <LinkIcon size={13} className="text-indigo-600" />
                      <span>Meeting Link or Room (Optional)</span>
                    </label>
                    <input
                      type="text"
                      name="meetingLink"
                      placeholder="e.g. https://meet.google.com/abc-defg-hij or Board Room 1"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Tag Participants Section */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                        <Users size={14} className="text-indigo-600 dark:text-indigo-400" />
                        <span>Tag Attendees & Team Members *</span>
                      </label>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tagged users receive immediate in-app notifications and email invitations.
                      </p>
                    </div>

                    {/* Tagged Chips Container */}
                    {(taggedEmployees.length > 0 || externalGuests.length > 0) ? (
                      <div className="flex flex-wrap gap-1.5 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl min-h-[38px]">
                        {taggedEmployees.map(emp => (
                          <span
                            key={emp.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-semibold"
                          >
                            <span className="w-4 h-4 rounded-full bg-indigo-200 dark:bg-indigo-800 text-[10px] flex items-center justify-center font-bold">
                              {emp.name.charAt(0)}
                            </span>
                            <span>{emp.name}</span>
                            <span className="opacity-70 text-[10px]">({emp.designation || emp.role || 'Staff'})</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveEmployee(emp.id)}
                              className="text-indigo-400 hover:text-indigo-700 dark:hover:text-white cursor-pointer ml-0.5"
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                        {externalGuests.map(guest => (
                          <span
                            key={guest}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs font-semibold"
                          >
                            <Mail size={12} />
                            <span>{guest}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveGuest(guest)}
                              className="text-emerald-500 hover:text-emerald-800 dark:hover:text-white cursor-pointer ml-0.5"
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="p-2.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 rounded-xl text-amber-800 dark:text-amber-300 text-xs font-medium flex items-center gap-2">
                        <AlertCircle size={14} className="shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>No participants tagged yet. Select CRM members or enter guest email below.</span>
                      </div>
                    )}

                    {/* Employee Picker Search & Dropdown */}
                    <div className="relative">
                      <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search employee by name, role or email..."
                          value={employeeSearch}
                          onFocus={() => setIsEmployeeDropdownOpen(true)}
                          onChange={(e) => {
                            setEmployeeSearch(e.target.value);
                            setIsEmployeeDropdownOpen(true);
                          }}
                          className="w-full pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 shadow-2xs"
                        />
                      </div>

                      {isEmployeeDropdownOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-h-48 overflow-y-auto z-30 p-1 divide-y divide-slate-100 dark:divide-slate-800">
                          {filteredEmployees.length === 0 ? (
                            <div className="p-3 text-center text-xs text-slate-400">
                              No employees found matching &quot;{employeeSearch}&quot;
                            </div>
                          ) : (
                            filteredEmployees.slice(0, 10).map(emp => {
                              const isTagged = taggedEmployees.some(e => e.id === emp.id);
                              return (
                                <button
                                  key={emp.id}
                                  type="button"
                                  onClick={() => {
                                    if (isTagged) handleRemoveEmployee(emp.id);
                                    else handleTagEmployee(emp);
                                  }}
                                  className={`w-full text-left p-2 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer ${
                                    isTagged 
                                      ? 'bg-indigo-50 dark:bg-indigo-950/60 font-bold text-indigo-700 dark:text-indigo-300' 
                                      : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  <div>
                                    <div className="font-semibold">{emp.name}</div>
                                    <div className="text-[10px] text-slate-400 dark:text-slate-500">{emp.email} • {emp.designation || emp.role || 'Staff'}</div>
                                  </div>
                                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${isTagged ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                                    {isTagged ? '✓ Tagged' : '+ Tag'}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>

                    {/* Guest Email Adder */}
                    <div className="flex gap-2 items-center pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                      <input
                        type="email"
                        placeholder="Add client or external guest email..."
                        value={guestInput}
                        onChange={(e) => setGuestInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddGuest();
                          }
                        }}
                        className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddGuest}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors shrink-0 cursor-pointer"
                      >
                        + Add Email
                      </button>
                    </div>
                  </div>

                  {/* Detailed Agenda / Notes */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Meeting Notes & Agenda Details
                    </label>
                    <textarea
                      name="notes"
                      rows={3}
                      placeholder="Outline topics to discuss, documents to review, or special instructions..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Notification Toggle Banner */}
                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 text-xs text-indigo-950 dark:text-indigo-200 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyAttendees}
                      onChange={(e) => setNotifyAttendees(e.target.checked)}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span>
                      🔔 Send instant email invitations & in-app alerts with schedule details to all tagged participants
                    </span>
                  </label>
                </>
              )}

              {/* Form Action Buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseAddModal}
                  disabled={submittingEvent}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex-1 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEvent}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold transition-all shadow-md flex items-center justify-center gap-2 flex-1 cursor-pointer disabled:opacity-50"
                >
                  {submittingEvent ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Scheduling...</span>
                    </>
                  ) : addEventType === 'meeting' ? (
                    <>
                      <Send size={15} />
                      <span>Schedule & Notify</span>
                    </>
                  ) : (
                    <span>Add Event</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Event Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in" onClick={() => setSelectedEvent(null)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className={`p-4 flex justify-between items-start ${
              selectedEvent.type === 'task' ? 'bg-blue-600 text-white' :
              selectedEvent.type === 'leave' ? 'bg-rose-500 text-white' :
              'bg-amber-500 text-white'
            }`}>
              <div>
                <span className="uppercase text-[10px] font-bold opacity-80 tracking-wider">
                  {selectedEvent.type === 'meeting' || selectedEvent.type === 'interview' ? 'Meeting Schedule' : selectedEvent.type}
                </span>
                <h3 className="font-bold text-lg mt-0.5">{selectedEvent.title}</h3>
              </div>
              <button onClick={() => setSelectedEvent(null)} className="p-1 opacity-70 hover:opacity-100"><X size={20} /></button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-sm text-slate-600"><strong>Date:</strong> {new Date(selectedEvent.date).toDateString()}</p>
              <p className="text-sm text-slate-600"><strong>Status:</strong> <span className="capitalize">{selectedEvent.status}</span></p>
              
              {selectedEvent.type === 'task' && (
                <p className="text-sm text-slate-600"><strong>Priority:</strong> <span className="capitalize">{selectedEvent.priority}</span></p>
              )}
              
              {selectedEvent.type === 'leave' && selectedEvent.details && (
                <>
                  <p className="text-sm text-slate-600"><strong>Start:</strong> {selectedEvent.details.startDate}</p>
                  <p className="text-sm text-slate-600"><strong>End:</strong> {selectedEvent.details.endDate}</p>
                </>
              )}

              {(selectedEvent.type === 'meeting' || selectedEvent.type === 'interview') && selectedEvent.details && (
                <>
                  {selectedEvent.details.participants && (
                    <p className="text-sm text-slate-600"><strong>Participants:</strong> {selectedEvent.details.participants}</p>
                  )}
                  {selectedEvent.details.candidateName && (
                    <p className="text-sm text-slate-600"><strong>Candidate:</strong> {selectedEvent.details.candidateName}</p>
                  )}
                  {selectedEvent.details.jobTitle && (
                    <p className="text-sm text-slate-600"><strong>Job / Role:</strong> {selectedEvent.details.jobTitle}</p>
                  )}
                  {selectedEvent.details.duration && (
                    <p className="text-sm text-slate-600"><strong>Duration:</strong> {selectedEvent.details.duration} mins</p>
                  )}
                  {selectedEvent.details.notes && (
                    <p className="text-sm text-slate-600"><strong>Notes:</strong> {selectedEvent.details.notes}</p>
                  )}
                </>
              )}

              <div className="pt-4 mt-4 border-t border-gray-100 flex gap-3">
                {selectedEvent.type === 'task' && selectedEvent.status !== 'completed' && (
                  <button onClick={() => markTaskComplete(selectedEvent.dbId)} className="btn-primary flex-1 bg-emerald-600 hover:bg-emerald-700 text-xs py-2">
                    <CheckCircle2 size={16} /> Mark Completed
                  </button>
                )}
                {(selectedEvent.type === 'task' || selectedEvent.type === 'leave' || selectedEvent.type === 'meeting' || selectedEvent.type === 'interview') && (
                  <button onClick={() => handleDeleteEvent(selectedEvent.dbId, selectedEvent.type)} className="btn-secondary flex-1 text-red-600 hover:bg-red-50 hover:border-red-200 text-xs py-2">
                    <Trash2 size={16} /> Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
