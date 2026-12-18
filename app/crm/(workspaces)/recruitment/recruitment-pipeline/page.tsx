import React from 'react';
import RecruitmentPipeline from '@/components/crm/recruitment/RecruitmentPipeline';

export const metadata = {
  title: 'Recruitment Pipeline | GoJobSync CRM',
};

export default function RecruitmentPipelinePage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Recruitment Pipeline</h1>
        <p className="text-sm text-slate-500 mt-1">
          Kanban board view to track candidate progress for specific job requirements.
        </p>
      </div>
      
      <RecruitmentPipeline />
    </div>
  );
}
