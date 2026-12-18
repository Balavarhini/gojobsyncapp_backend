import React from 'react';
import CandidateMessages from '@/components/crm/recruitment/CandidateMessages';

export const metadata = {
  title: 'Candidate Support | GoJobSync CRM',
};

export default function SupportTicketsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Candidate Support</h1>
        <p className="text-sm text-slate-500 mt-1">
          Chat directly with candidates and resolve their inquiries.
        </p>
      </div>
      
      <CandidateMessages />
    </div>
  );
}
