'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, User, CheckCircle2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

type Message = {
  id: string;
  senderId: string;
  message: string;
  createdAt: string;
  sender: {
    name: string;
    role: string;
    avatar: string | null;
  };
};

type TicketDetail = {
  id: string;
  subject: string;
  status: string;
  createdAt: string;
  creator: {
    name: string;
    email: string;
    role: string;
    avatar: string | null;
  };
  messages: Message[];
};

export default function TicketChat({ ticketId, currentUserId }: { ticketId: string, currentUserId: string }) {
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchTicket();
  }, [ticketId]);

  useEffect(() => {
    scrollToBottom();
  }, [ticket?.messages]);

  const fetchTicket = async () => {
    try {
      const res = await fetch(`/api/support/tickets/${ticketId}`);
      if (res.ok) {
        const data = await res.json();
        setTicket(data);
      }
    } catch (error) {
      toast.error('Failed to load ticket details');
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !ticket) return;

    setSending(true);
    try {
      const res = await fetch(`/api/support/tickets/${ticketId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId: currentUserId, message: newMessage }),
      });

      if (res.ok) {
        const msg = await res.json();
        setTicket({
          ...ticket,
          messages: [...ticket.messages, msg]
        });
        setNewMessage('');
      } else {
        toast.error('Failed to send message');
      }
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const updateStatus = async (newStatus: string) => {
    try {
      const res = await fetch(`/api/support/tickets/${ticketId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setTicket(prev => prev ? { ...prev, status: newStatus } : null);
        toast.success(`Ticket marked as ${newStatus}`);
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  if (loading) return <div className="flex h-64 items-center justify-center">Loading Ticket...</div>;
  if (!ticket) return <div className="p-8 text-center text-red-500">Ticket not found.</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/80 p-4 sm:px-6">
        <div>
          <h2 className="text-lg font-bold text-gray-900">{ticket.subject}</h2>
          <div className="mt-1 flex items-center text-sm text-gray-500">
            <span>Ticket #{ticket.id.slice(-6).toUpperCase()}</span>
            <span className="mx-2">•</span>
            <span>Created by {ticket.creator.name}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {ticket.status === 'open' ? (
            <button 
              onClick={() => updateStatus('resolved')}
              className="flex items-center rounded-md bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100 transition-colors border border-emerald-200"
            >
              <CheckCircle2 className="mr-1.5 h-4 w-4" /> Mark Resolved
            </button>
          ) : (
            <button 
              onClick={() => updateStatus('open')}
              className="flex items-center rounded-md bg-yellow-50 px-3 py-1.5 text-sm font-medium text-yellow-700 hover:bg-yellow-100 transition-colors border border-yellow-200"
            >
              <AlertCircle className="mr-1.5 h-4 w-4" /> Reopen Ticket
            </button>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gray-50/30">
        <div className="space-y-6">
          {ticket.messages.length === 0 ? (
            <div className="text-center text-sm text-gray-500 py-8">No messages yet.</div>
          ) : (
            ticket.messages.map((msg, idx) => {
              const isMe = msg.senderId === currentUserId;
              
              return (
                <div key={msg.id || idx} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                  <div className="flex-shrink-0 mt-1">
                    {msg.sender.avatar ? (
                      <img src={msg.sender.avatar} alt="" className="h-8 w-8 rounded-full" />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 text-xs">
                        {msg.sender.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className={`flex flex-col max-w-[75%] ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-900">{isMe ? 'You' : msg.sender.name}</span>
                      <span className="text-[10px] text-gray-500 capitalize px-1.5 bg-gray-100 rounded-sm">{msg.sender.role.replace('_', ' ')}</span>
                      <span className="text-[10px] text-gray-400">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className={`rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                      isMe 
                        ? 'bg-blue-600 text-white rounded-tr-sm' 
                        : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm'
                    }`}>
                      {msg.message}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-200 bg-white p-4">
        {ticket.status === 'closed' ? (
          <div className="text-center text-sm text-gray-500">This ticket is closed and cannot receive new messages.</div>
        ) : (
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 rounded-lg border border-gray-300 bg-gray-50 px-4 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !newMessage.trim()}
              className="flex items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">{sending ? 'Sending...' : 'Send'}</span>
            </button>
          </form>
        )}
      </div>
      
    </div>
  );
}
