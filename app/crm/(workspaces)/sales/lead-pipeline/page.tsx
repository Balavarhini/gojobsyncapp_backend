import React from 'react';
import KanbanBoard from '@/components/sales/KanbanBoard';

export const metadata = {
  title: 'Lead Pipeline | GoJobSync CRM',
};

export default function LeadPipelinePage() {
  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden">
      <div className="p-4 md:p-6 pb-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Lead Pipeline</h1>
        <p className="text-sm text-slate-500 mt-1">
          Visual board to move your leads through the sales pipeline stages.
        </p>
      </div>
      
      <div className="flex-1 overflow-hidden">
        <KanbanBoard />
      </div>
    </div>
  );
}
