"use client";

import React, { useState } from 'react';
import { Plus, Video } from 'lucide-react';
import MeetingsList from '@/components/sales/MeetingsList';
import AddMeetingModal from '@/components/sales/AddMeetingModal';

export default function MeetingsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleMeetingAdded = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-2 border-b border-slate-200 bg-white">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Video className="text-blue-600" size={24} />
              Video Meetings
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Schedule, track, and host video calls with your clients directly from the CRM.
            </p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus size={16} />
            Schedule Meeting
          </button>
        </div>
      </div>
      
      <div className="flex-1 p-4 md:p-6 overflow-y-auto">
        <MeetingsList refreshTrigger={refreshTrigger} />
      </div>

      <AddMeetingModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={handleMeetingAdded}
      />
    </div>
  );
}
