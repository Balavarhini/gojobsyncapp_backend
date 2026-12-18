import React from 'react';
import CandidatePipeline from '@/components/recruitment/CandidatePipeline';

export const metadata = {
  title: 'ATS Pipeline | GoJobSync CRM',
  description: 'Manage candidates across the recruitment lifecycle',
};

export default function RecruitmentCandidatesPage() {
  return (
    <div className="flex h-full flex-col">
      <div className="mb-6 flex items-center justify-between px-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">ATS Pipeline</h1>
          <p className="text-sm text-gray-500">
            Drag and drop candidates to update their status.
          </p>
        </div>
      </div>
      
      <div className="flex-1 overflow-hidden">
        <CandidatePipeline />
      </div>
    </div>
  );
}
