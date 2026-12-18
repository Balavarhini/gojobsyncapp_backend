'use client';

import React, { useState, useEffect } from 'react';
import { MessageSquare, AlertTriangle, CheckCircle, Search, Send, Clock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

type TicketMessage = {
  id: string;
  message: string;
  createdAt: string;
  sender: { name: string };
};

type Ticket = {
  id: string;
  subject: string;
  status: string; // 'open' | 'resolved' | 'closed'
  createdAt: string;
  creator: { id: string; name: string; email: string; department: string | null };
  messages: TicketMessage[];
};

type Props = {
  defaultTab?: 'all' | 'open' | 'escalated';
};

export default function HRSupportDesk({ defaultTab = 'all' }: Props) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'all' | 'open' | 'escalated'>(defaultTab);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const res = await fetch('/api/hr/support/tickets');
      if (res.ok) {
        setTickets(await res.json());
      }
    } catch (error) {
      toast.error('Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  };

  const selectedTicket = tickets.find(t => t.id === selectedTicketId);

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch('/api/hr/support/tickets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId: id, status: newStatus })
      });

      if (res.ok) {
        toast.success(`Ticket marked as ${newStatus}`);
        setTickets(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t));
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicketId || !user) return;

    setIsReplying(true);
    try {
      const res = await fetch(`/api/hr/support/tickets/${selectedTicketId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: replyText, senderId: user.id })
      });

      if (res.ok) {
        const newMessage = await res.json();
        setTickets(prev => prev.map(t => {
          if (t.id === selectedTicketId) {
            return { ...t, messages: [...t.messages, newMessage] };
          }
          return t;
        }));
        setReplyText('');
      } else {
        toast.error('Failed to send reply');
      }
    } catch (error) {
      toast.error('Error sending reply');
    } finally {
      setIsReplying(false);
    }
  };

  // Filter logic
  let filteredTickets = tickets.filter(t => 
    t.subject.toLowerCase().includes(search.toLowerCase()) || 
    t.creator.name.toLowerCase().includes(search.toLowerCase())
  );

  if (activeTab === 'open') {
    filteredTickets = filteredTickets.filter(t => t.status === 'open');
  } else if (activeTab === 'escalated') {
    // Treat 'open' tickets older than 2 days as escalated, or a specific status if you had one.
    // Here we'll just mock it by selecting tickets with a specific condition, e.g., 'open' and subject contains 'urgent'
    filteredTickets = filteredTickets.filter(t => t.status === 'open' && t.subject.toLowerCase().includes('urgent'));
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col md:flex-row h-[750px]">
      
      {/* Sidebar List */}
      <div className="w-full md:w-1/3 bg-gray-50 border-r border-gray-200 flex flex-col shrink-0">
        
        {/* Tabs */}
        <div className="flex border-b border-gray-200 bg-white">
          <button 
            onClick={() => setActiveTab('all')}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'all' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            All Requests
          </button>
          <button 
            onClick={() => setActiveTab('open')}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'open' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            Open
          </button>
          <button 
            onClick={() => setActiveTab('escalated')}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-1 ${activeTab === 'escalated' ? 'border-amber-500 text-amber-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <AlertTriangle size={14} /> Escalated
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-100 bg-white">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input 
              type="text" 
              placeholder="Search tickets..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        {/* Ticket List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm">Loading tickets...</div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">No tickets found.</div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {filteredTickets.map(ticket => (
                <li key={ticket.id}>
                  <button 
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={`w-full text-left p-4 transition-colors hover:bg-slate-100 ${selectedTicketId === ticket.id ? 'bg-blue-50 border-l-4 border-blue-500' : 'border-l-4 border-transparent'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-slate-800 text-sm truncate pr-2">{ticket.creator.name}</span>
                      <span className="text-xs text-slate-400 shrink-0">{new Date(ticket.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-slate-600 font-medium truncate mb-2">{ticket.subject}</p>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        ticket.status === 'open' ? 'bg-blue-100 text-blue-700' :
                        ticket.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'
                      }`}>
                        {ticket.status}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <MessageSquare size={12} /> {ticket.messages.length}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Main Ticket Detail Area */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedTicket ? (
          <>
            {/* Header */}
            <div className="p-6 border-b border-gray-100 flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">{selectedTicket.subject}</h2>
                <div className="flex items-center gap-4 text-sm text-slate-500">
                  <span>Reported by: <strong className="text-slate-700">{selectedTicket.creator.name}</strong></span>
                  <span>•</span>
                  <span>{new Date(selectedTicket.createdAt).toLocaleString()}</span>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-2">
                {selectedTicket.status === 'open' ? (
                  <button 
                    onClick={() => handleStatusChange(selectedTicket.id, 'resolved')}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg text-sm font-medium transition-colors border border-green-200"
                  >
                    <CheckCircle size={16} /> Mark Resolved
                  </button>
                ) : (
                  <button 
                    onClick={() => handleStatusChange(selectedTicket.id, 'open')}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-sm font-medium transition-colors border border-blue-200"
                  >
                    <Clock size={16} /> Reopen Ticket
                  </button>
                )}
              </div>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
              {selectedTicket.messages.length === 0 ? (
                <div className="text-center text-slate-400 py-8">No messages in this ticket yet.</div>
              ) : (
                selectedTicket.messages.map(msg => {
                  const isHR = msg.sender.name === user?.name;
                  return (
                    <div key={msg.id} className={`flex gap-4 max-w-[85%] ${isHR ? 'ml-auto flex-row-reverse' : ''}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm font-bold mt-1 ${isHR ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                        {msg.sender.name.charAt(0)}
                      </div>
                      <div className={`flex flex-col ${isHR ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-baseline gap-2 mb-1">
                          <span className="text-xs font-semibold text-slate-600">{msg.sender.name}</span>
                          <span className="text-[10px] text-slate-400">{new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                        <div className={`p-4 rounded-2xl text-sm ${isHR ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-white border border-gray-200 text-slate-800 rounded-tl-sm shadow-sm'}`}>
                          {msg.message}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Reply Box */}
            {selectedTicket.status === 'open' && (
              <div className="p-4 border-t border-gray-200 bg-white">
                <form onSubmit={handleReply} className="relative">
                  <textarea 
                    value={replyText}
                    onChange={e => setReplyText(e.target.value)}
                    placeholder="Type your reply to the employee..."
                    className="w-full border border-gray-300 rounded-xl pl-4 pr-12 py-3 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                    rows={3}
                  />
                  <button 
                    type="submit"
                    disabled={isReplying || !replyText.trim()}
                    className="absolute bottom-4 right-4 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    <Send size={18} />
                  </button>
                </form>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 bg-slate-50/50">
            <MessageSquare size={48} className="mb-4 text-slate-200" />
            <p>Select a ticket to view details</p>
          </div>
        )}
      </div>
      
    </div>
  );
}
