import React from 'react';
import RelationshipDashboard from '@/components/sales/RelationshipDashboard';

export const metadata = {
  title: 'Relationship Tracking | GoJobSync CRM',
};

export default function RelationshipTrackingPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-2 border-b border-slate-200 bg-white">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Relationship Tracking</h1>
        <p className="text-sm text-slate-500 mt-1">
          Monitor relationship health, log interactions, and never let a client fall out of touch.
        </p>
      </div>
      
      <div className="flex-1 p-4 md:p-6 overflow-y-auto">
        <RelationshipDashboard />
      </div>
    </div>
  );
}
