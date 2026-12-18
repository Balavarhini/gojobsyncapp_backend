import React from 'react';
import KanbanBoard from '@/components/sales/KanbanBoard';

export const metadata = {
  title: 'Sales Leads Pipeline | GoJobSync CRM',
  description: 'Manage sales leads and BD pipeline',
};

export default function SalesLeadsPage() {
  return (
    <div className="flex h-full flex-col">
      <div className="mb-6 flex items-center justify-between px-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Leads Pipeline</h1>
          <p className="text-sm text-gray-500">
            Drag and drop leads to update their status. Click a card to view details and log activities.
          </p>
        </div>
      </div>
      
      <div className="flex-1 overflow-hidden">
        <KanbanBoard />
      </div>
    </div>
  );
}
