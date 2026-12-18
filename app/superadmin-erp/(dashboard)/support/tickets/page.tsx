import React from 'react';
import TicketList from '@/components/support/TicketList';

export const metadata = {
  title: 'Support Tickets | GoJobSync CRM',
  description: 'Manage helpdesk and support tickets',
};

export default function SupportTicketsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Support Tickets</h1>
        <p className="text-sm text-gray-500 mt-1">
          Review and resolve issues raised by candidates, employers, or internal staff.
        </p>
      </div>
      
      <TicketList />
    </div>
  );
}
