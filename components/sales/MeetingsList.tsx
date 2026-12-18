"use client";

import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Clock, Video, User, CheckCircle, Loader2, Trash2 } from 'lucide-react';
import { format, isToday, isTomorrow, isPast } from 'date-fns';
import Link from 'next/link';

interface Meeting {
  id: string;
  title: string;
  description: string;
  meetingDate: string;
  duration: number;
  meetingLink: string;
  status: string;
  client?: {
    companyName: string;
    contactPerson: string;
  };
}

interface MeetingsListProps {
  refreshTrigger: number;
}

export default function MeetingsList({ refreshTrigger }: MeetingsListProps) {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [filter, setFilter] = useState<'upcoming' | 'completed'>('upcoming');

  useEffect(() => {
    fetchMeetings();
  }, [refreshTrigger, filter]);

  const fetchMeetings = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/crm/meetings?filter=${filter}`);
      if (res.ok) {
        const data = await res.json();
        setMeetings(data);
      }
    } catch (error) {
      console.error("Failed to fetch meetings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this meeting?')) return;
    
    try {
      setIsDeleting(id);
      const res = await fetch(`/api/crm/meetings/${id}`, {
        method: 'DELETE',
      });
      
      if (res.ok) {
        setMeetings(meetings.filter(m => m.id !== id));
      }
    } catch (error) {
      console.error("Error deleting meeting:", error);
    } finally {
      setIsDeleting(null);
    }
  };

  const getDayLabel = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) return <span className="text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded text-xs">Today</span>;
    if (isTomorrow(date)) return <span className="text-orange-600 font-semibold bg-orange-50 px-2 py-0.5 rounded text-xs">Tomorrow</span>;
    return <span className="text-slate-500 font-medium text-xs">{format(date, 'MMM d, yyyy')}</span>;
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin mb-4" />
        <p>Loading meetings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-px">
        <button
          onClick={() => setFilter('upcoming')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            filter === 'upcoming' 
              ? 'border-blue-600 text-blue-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          Upcoming Meetings
        </button>
        <button
          onClick={() => setFilter('completed')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            filter === 'completed' 
              ? 'border-blue-600 text-blue-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          Past / Completed
        </button>
      </div>

      {meetings.length === 0 ? (
        <div className="text-center py-16 bg-white border border-slate-200 border-dashed rounded-xl">
          <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
            <CalendarIcon size={24} />
          </div>
          <h3 className="text-sm font-medium text-slate-900">No {filter} meetings found</h3>
          <p className="text-sm text-slate-500 mt-1">
            {filter === 'upcoming' ? 'Schedule a new meeting to get started.' : 'You have no completed meetings yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {meetings.map((meeting) => {
            const date = new Date(meeting.meetingDate);
            const endTime = new Date(date.getTime() + meeting.duration * 60000);
            
            return (
              <div key={meeting.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {getDayLabel(meeting.meetingDate)}
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 truncate pr-2">{meeting.title}</h3>
                  </div>
                  
                  {meeting.status === 'scheduled' ? (
                    <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
                      <Video size={20} />
                    </div>
                  ) : (
                    <div className="bg-emerald-50 p-2 rounded-lg text-emerald-600">
                      <CheckCircle size={20} />
                    </div>
                  )}
                </div>

                <div className="space-y-2 mb-5">
                  <div className="flex items-center text-sm text-slate-600">
                    <Clock size={16} className="mr-2 text-slate-400" />
                    <span>
                      {format(date, 'h:mm a')} - {format(endTime, 'h:mm a')} ({meeting.duration}m)
                    </span>
                  </div>
                  
                  {meeting.client && (
                    <div className="flex items-center text-sm text-slate-600">
                      <User size={16} className="mr-2 text-slate-400" />
                      <span className="truncate">
                        {meeting.client.contactPerson} ({meeting.client.companyName})
                      </span>
                    </div>
                  )}
                </div>

                {meeting.description && (
                  <p className="text-sm text-slate-500 line-clamp-2 mb-5">
                    {meeting.description}
                  </p>
                )}

                <div className="pt-4 border-t border-slate-100 flex gap-2 mt-4">
                  {meeting.status === 'scheduled' && (
                    <Link
                      href={`/crm/sales/meetings/${meeting.meetingLink}`}
                      className="flex-1 text-center bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Video size={16} />
                      Start Video Call
                    </Link>
                  )}
                  <button
                    onClick={() => handleDelete(meeting.id)}
                    disabled={isDeleting === meeting.id}
                    className="px-3 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex items-center justify-center flex-1 md:flex-none"
                    title="Delete Meeting"
                  >
                    {isDeleting === meeting.id ? <Loader2 size={16} className="animate-spin" /> : (
                      <span className="flex items-center gap-2">
                        <Trash2 size={16} />
                        {meeting.status === 'completed' && "Delete Meeting"}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
