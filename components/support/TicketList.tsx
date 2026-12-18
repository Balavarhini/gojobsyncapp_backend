'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Ticket, Clock, CheckCircle2, AlertCircle, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

type TicketData = {
  id: string;
  subject: string;
  status: string;
  assignedRole: string;
  createdAt: string;
  creator: {
    name: string;
    email: string;
    role: string;
  };
  _count: {
    messages: number;
  };
};

export default function TicketList() {
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved' | 'closed'>('all');

  useEffect(() => {
    fetchTickets();
  }, [filter]);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/support/tickets?status=${filter}`);
      if (res.ok) {
        const data = await res.json();
        setTickets(data);
      }
    } catch (error) {
      toast.error('Failed to fetch tickets');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open': return <span className="bg-yellow-50 text-yellow-700 border border-yellow-200 px-2 py-0.5 rounded text-xs font-medium uppercase">Open</span>;
      case 'resolved': return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-xs font-medium uppercase">Resolved</span>;
      case 'closed': return <span className="bg-gray-100 text-gray-700 border border-gray-300 px-2 py-0.5 rounded text-xs font-medium uppercase">Closed</span>;
      default: return null;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'resolved': return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
      case 'closed': return <CheckCircle2 className="h-5 w-5 text-gray-400" />;
      default: return <Ticket className="h-5 w-5 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {(['all', 'open', 'resolved', 'closed'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`
                whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium capitalize transition-colors
                ${filter === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                }
              `}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">Loading Tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No {filter !== 'all' ? filter : ''} tickets found.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {tickets.map((ticket) => (
              <Link key={ticket.id} href={`/superadmin-erp/support/tickets/${ticket.id}`} className="block hover:bg-gray-50 transition-colors">
                <div className="p-5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="mt-1">
                      {getStatusIcon(ticket.status)}
                    </div>
                    <div>
                      <h4 className="text-base font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {ticket.subject}
                      </h4>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-500">
                        <span>Ticket #{ticket.id.slice(-6).toUpperCase()}</span>
                        <span className="hidden sm:inline">•</span>
                        <span>By {ticket.creator.name}</span>
                        <span className="hidden sm:inline">•</span>
                        <span className="flex items-center">
                          <Clock className="mr-1 h-3.5 w-3.5" /> 
                          {new Date(ticket.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2">
                    {getStatusBadge(ticket.status)}
                    <span className="flex items-center text-xs font-medium text-gray-500">
                      <MessageSquare className="mr-1 h-3.5 w-3.5 text-gray-400" />
                      {ticket._count.messages}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
