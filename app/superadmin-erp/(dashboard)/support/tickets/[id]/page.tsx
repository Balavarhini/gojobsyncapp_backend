'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import TicketChat from '@/components/support/TicketChat';

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = params.id as string;
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('crm_user');
      if (stored) setCurrentUser(JSON.parse(stored));
    } catch (e) {}
  }, []);

  if (!currentUser) return null;

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex items-center px-2">
        <button 
          onClick={() => router.back()}
          className="mr-3 flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-gray-900">Ticket Details</h1>
        </div>
      </div>
      
      <div className="flex-1 overflow-hidden p-2 md:p-4">
        <TicketChat ticketId={ticketId} currentUserId={currentUser.id} />
      </div>
    </div>
  );
}
