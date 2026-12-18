'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Send, User, MessageSquare, Clock, ArrowLeft, Check, CheckCheck } from 'lucide-react';

function timeAgo(dateInput: string | Date) {
  const date = new Date(dateInput);
  const now = new Date();
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export default function CandidateMessages() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (selectedCandidate) {
      fetchMessages(selectedCandidate.candidateAccountId);
      interval = setInterval(() => {
        fetchMessages(selectedCandidate.candidateAccountId, false);
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [selectedCandidate]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/admin/candidate-messages');
      const data = await res.json();
      setConversations(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (candidateId: string, showLoading = true) => {
    if (showLoading) setLoadingMessages(true);
    try {
      const res = await fetch(`/api/admin/candidate-messages/${candidateId}`);
      const data = await res.json();
      setMessages(data.messages || []);
      
      // Update unread count in conversations list to 0 locally
      setConversations(prev => prev.map(c => 
        c.candidateAccountId === candidateId ? { ...c, unreadCount: 0 } : c
      ));
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMessages(false);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedCandidate) return;

    setSending(true);
    try {
      const res = await fetch(`/api/admin/candidate-messages/${selectedCandidate.candidateAccountId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: inputText })
      });
      const newMessage = await res.json();
      
      setMessages(prev => [...prev, newMessage]);
      setInputText('');
      
      // Update latest message in conversations list locally
      setConversations(prev => prev.map(c => 
        c.candidateAccountId === selectedCandidate.candidateAccountId 
          ? { ...c, latestMessage: { message: newMessage.message, sentAt: newMessage.sentAt, sender: 'hr' } } 
          : c
      ));
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm" style={{ height: 'calc(100vh - 120px)' }}>
      
      {/* LEFT SIDEBAR - Conversations */}
      <div 
        className={`border-r border-slate-200 flex-col transition-all duration-200 ${
          selectedCandidate ? 'hidden md:flex md:w-[35%]' : 'flex w-full md:w-[35%]'
        }`}
        style={{ minWidth: 300 }}
      >
        <div className="p-6 border-b border-slate-200 bg-slate-50">
          <h2 className="text-xl font-bold text-slate-900 m-0 flex items-center gap-2">
            <MessageSquare size={20} className="text-sky-500" /> Candidate Messages
          </h2>
          <p className="m-0 mt-1 text-sm text-slate-500">Chat directly with portal candidates</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading conversations...</div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No messages found.</div>
          ) : (
            <div className="flex flex-col">
              {conversations.map((conv) => (
                <div 
                  key={conv.candidateAccountId} 
                  onClick={() => setSelectedCandidate(conv)}
                  className={`p-4 border-b border-slate-100 cursor-pointer flex items-start gap-3 transition-all duration-200 hover:bg-slate-50 ${
                    selectedCandidate?.candidateAccountId === conv.candidateAccountId ? 'bg-sky-50' : 'bg-white'
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                    {conv.candidatePhoto ? (
                      <img src={conv.candidatePhoto} alt={conv.candidateName} className="w-full h-full object-cover" />
                    ) : (
                      <User size={20} className="text-slate-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <h4 className="m-0 text-[0.95rem] font-semibold text-slate-900 truncate">
                        {conv.candidateName}
                      </h4>
                      {conv.latestMessage && (
                        <span className="text-xs text-slate-400 whitespace-nowrap">
                          {timeAgo(conv.latestMessage.sentAt)}
                        </span>
                      )}
                    </div>
                    <div className="flex justify-between items-center">
                      <p className={`m-0 text-sm truncate pr-2 ${conv.unreadCount > 0 ? 'text-slate-700 font-semibold' : 'text-slate-500'}`}>
                        {conv.latestMessage?.sender === 'hr' ? 'You: ' : ''}
                        {conv.latestMessage?.message || 'No messages yet'}
                      </p>
                      {conv.unreadCount > 0 && (
                        <div className="bg-red-500 text-white text-[0.7rem] font-bold px-1.5 py-0.5 rounded-full">
                          {conv.unreadCount}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT SIDEBAR - Chat View */}
      {selectedCandidate ? (
        <div className="flex-1 flex flex-col bg-slate-50 w-full md:w-auto">
          {/* Chat Header */}
          <div className="p-4 bg-white border-b border-slate-200 flex items-center gap-3">
            <button 
              onClick={() => setSelectedCandidate(null)}
              className="md:hidden flex bg-transparent border-none text-slate-500 cursor-pointer"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden">
              {selectedCandidate.candidatePhoto ? (
                <img src={selectedCandidate.candidatePhoto} alt={selectedCandidate.candidateName} className="w-full h-full object-cover" />
              ) : (
                <User size={20} className="text-slate-500" />
              )}
            </div>
            <div>
              <h3 className="m-0 text-[1.05rem] font-semibold text-slate-900">{selectedCandidate.candidateName}</h3>
              <p className="m-0 text-xs text-slate-500">{selectedCandidate.candidateEmail}</p>
            </div>
          </div>

          {/* Chat Messages List */}
          <div className="flex-1 overflow-y-auto p-6">
            {loadingMessages ? (
              <div className="text-center text-slate-500 p-8">Loading messages...</div>
            ) : messages.length === 0 ? (
              <div className="text-center text-slate-500 p-8">No messages in this conversation yet.</div>
            ) : (
              <div className="flex flex-col gap-4">
                {messages.map((msg, i) => {
                  const isHr = msg.sender === 'hr';
                  return (
                    <div key={msg.id || i} className={`flex ${isHr ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] p-3 rounded-2xl shadow-sm ${
                        isHr ? 'bg-sky-500 text-white rounded-tr-sm' : 'bg-white text-slate-800 rounded-tl-sm border border-slate-200'
                      }`}>
                        <div className="text-[0.95rem] leading-snug">
                          {msg.message}
                        </div>
                        <div className={`text-[0.65rem] mt-1.5 flex items-center gap-1 ${isHr ? 'justify-end text-sky-100' : 'justify-start text-slate-400'}`}>
                          <Clock size={10} />
                          {new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {isHr && (
                            msg.isRead ? <CheckCheck size={14} className="text-sky-200" /> : <Check size={14} className="text-sky-200" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Chat Input */}
          <div className="p-4 bg-white border-t border-slate-200">
            <form onSubmit={sendMessage} className="flex gap-3">
              <input 
                type="text" 
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                placeholder={`Reply to ${selectedCandidate.candidateName}...`}
                className="flex-1 px-4 py-3 rounded-full border border-slate-300 text-[0.95rem] outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
              <button 
                type="submit" 
                disabled={!inputText.trim() || sending}
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors border-none ${
                  inputText.trim() && !sending ? 'bg-sky-500 text-white cursor-pointer hover:bg-sky-600' : 'bg-slate-300 text-white cursor-default'
                }`}
              >
                <Send size={18} className="ml-[-2px] mt-[2px]" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex-col items-center justify-center bg-slate-50 text-slate-400 hidden md:flex">
          <MessageSquare size={48} className="mb-4 opacity-50" />
          <h3 className="text-xl font-semibold text-slate-500 m-0">Select a Conversation</h3>
          <p className="mt-2 text-sm text-slate-500">Choose a candidate from the left to start messaging</p>
        </div>
      )}
    </div>
  );
}
