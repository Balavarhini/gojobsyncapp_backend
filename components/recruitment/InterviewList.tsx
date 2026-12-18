'use client';

import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Clock, User, Briefcase, Video, Phone, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';

type Interview = {
  id: string;
  candidateId: string;
  requirementId: string;
  interviewerId: string;
  scheduledAt: string;
  duration: number;
  type: string;
  status: string;
  candidateName: string;
  requirementTitle: string;
  interviewerName: string;
};

export default function InterviewList() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      const res = await fetch('/api/interviews');
      if (res.ok) {
        const data = await res.json();
        setInterviews(data);
      }
    } catch (error) {
      toast.error('Failed to fetch interviews');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading Schedule...</div>;
  }

  // Group by date
  const grouped = interviews.reduce((acc, interview) => {
    const date = new Date(interview.scheduledAt).toLocaleDateString();
    if (!acc[date]) acc[date] = [];
    acc[date].push(interview);
    return acc;
  }, {} as Record<string, Interview[]>);

  const dates = Object.keys(grouped).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between border-b border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center">
          <CalendarIcon className="mr-2 h-5 w-5 text-gray-500" />
          Interview Schedule
        </h2>
        <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors">
          Schedule Interview
        </button>
      </div>

      <div className="p-0">
        {dates.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No interviews scheduled.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {dates.map(date => (
              <div key={date} className="p-6">
                <h3 className="mb-4 text-sm font-bold text-gray-900 flex items-center">
                  <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                  {date}
                </h3>
                <div className="space-y-4">
                  {grouped[date].map(interview => {
                    const time = new Date(interview.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    
                    return (
                      <div key={interview.id} className="flex flex-col md:flex-row md:items-center justify-between rounded-lg border border-gray-100 bg-gray-50/50 p-4 hover:border-blue-200 hover:bg-blue-50/20 transition-all">
                        <div className="flex gap-4 md:gap-6">
                          <div className="flex flex-col items-center justify-center w-16 border-r border-gray-200 pr-4">
                            <span className="text-xs font-semibold text-gray-500">TIME</span>
                            <span className="text-sm font-bold text-gray-900">{time}</span>
                          </div>
                          
                          <div>
                            <h4 className="font-semibold text-gray-900">{interview.candidateName}</h4>
                            <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-500">
                              <span className="flex items-center"><Briefcase className="mr-1 h-3.5 w-3.5" /> {interview.requirementTitle}</span>
                              <span className="flex items-center"><User className="mr-1 h-3.5 w-3.5" /> {interview.interviewerName}</span>
                              <span className="flex items-center">
                                {interview.type === 'video' ? <Video className="mr-1 h-3.5 w-3.5" /> : <Phone className="mr-1 h-3.5 w-3.5" />}
                                <span className="capitalize">{interview.type}</span>
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="mt-4 md:mt-0 flex gap-2 justify-end">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize
                            ${interview.status === 'scheduled' ? 'bg-blue-50 text-blue-700' : 
                              interview.status === 'completed' ? 'bg-green-50 text-green-700' : 
                              'bg-gray-100 text-gray-700'}`}
                          >
                            {interview.status.replace('_', ' ')}
                          </span>
                          <button className="text-sm font-medium text-blue-600 hover:text-blue-800 border border-blue-200 bg-white rounded-md px-3 py-1 hover:bg-blue-50">
                            Provide Feedback
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
