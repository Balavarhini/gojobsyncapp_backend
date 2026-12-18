import React from 'react';
import InterviewManagement from '@/components/crm/recruitment/InterviewManagement';

export const metadata = {
  title: 'Interview Management | GoJobSync CRM',
};

export default function InterviewManagementPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Interview Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Schedule, track, and review candidate interviews across all job requirements.
        </p>
      </div>
      
      <InterviewManagement />
    </div>
  );
}
