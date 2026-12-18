import React from 'react';
import CandidateMessages from '@/components/crm/recruitment/CandidateMessages';

export default function CandidateMessagesDashboardPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-6">Candidate Messages</h1>
      <CandidateMessages />
    </div>
  );
}
