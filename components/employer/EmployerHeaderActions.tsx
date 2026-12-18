'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Bell,
  MessageSquare,
  X,
  Send,
  Check,
  CheckCheck,
  Briefcase,
  Calendar,
  CreditCard,
  ShieldCheck,
  Users,
  Search,
  Headphones,
  Loader2,
  FileText,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';

type SidebarTab =
  | 'dashboard'
  | 'jobs'
  | 'applications'
  | 'interviews'
  | 'profile'
  | 'settings'
  | 'plans'
  | 'support';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'application' | 'interview' | 'draft' | 'plan' | 'account';
  level: 'info' | 'success' | 'warning';
  targetTab: SidebarTab;
  createdAt: string;
  isRead: boolean;
}

interface ChatMessage {
  id: string;
  sender: 'employer' | 'candidate' | 'support';
  senderName: string;
  text: string;
  sentAt: string;
}

interface ConversationThread {
  threadId: string;
  kind: 'support' | 'candidate';
  title: string;
  subtitle: string;
  candidateAccountId?: string;
  candidateEmail?: string;
  unreadCount: number;
  lastMessageAt: string;
  lastMessageText: string;
  messages: ChatMessage[];
}

interface EmployerHeaderActionsProps {
  onNavigateTab: (tab: SidebarTab) => void;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function EmployerHeaderActions({ onNavigateTab }: EmployerHeaderActionsProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');

  const [conversations, setConversations] = useState<ConversationThread[]>([]);
  const [totalUnreadMessages, setTotalUnreadMessages] = useState(0);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<string>('support');
  const [threadSearch, setThreadSearch] = useState('');
  const [composerText, setComposerText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/employer/notifications', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
        setUnreadNotifications(data.unreadCount ?? 0);
      }
    } catch {
      // ignore transient network issues
    }
  }, []);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch('/api/employer/messages', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.conversations)) {
        setConversations(data.conversations);
        setTotalUnreadMessages(data.totalUnread ?? 0);
      }
    } catch {
      // ignore transient network issues
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    fetchMessages();
    const timer = setInterval(() => {
      fetchNotifications();
      fetchMessages();
    }, 30000);
    return () => clearInterval(timer);
  }, [fetchNotifications, fetchMessages]);

  // Close notification dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  // Auto-scroll chat when opening or sending
  useEffect(() => {
    if (messagesOpen) {
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [messagesOpen, activeThreadId, conversations]);

  const markNotificationRead = async (notif: NotificationItem) => {
    if (!notif.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
      );
      setUnreadNotifications((c) => Math.max(0, c - 1));
      fetch('/api/employer/notifications', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_read', notificationId: notif.id }),
      }).catch(() => {});
    }
    setNotifOpen(false);
    onNavigateTab(notif.targetTab);
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotifications(0);
    await fetch('/api/employer/notifications', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_all_read' }),
    }).catch(() => {});
  };

  const selectThread = async (thread: ConversationThread) => {
    setActiveThreadId(thread.threadId);
    if (thread.unreadCount > 0) {
      setConversations((prev) =>
        prev.map((t) => (t.threadId === thread.threadId ? { ...t, unreadCount: 0 } : t))
      );
      setTotalUnreadMessages((prev) => Math.max(0, prev - thread.unreadCount));
      fetch('/api/employer/messages', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_read', threadId: thread.threadId }),
      }).catch(() => {});
    }
  };

  const activeThread =
    conversations.find((c) => c.threadId === activeThreadId) || conversations[0] || null;

  const filteredThreads = conversations.filter(
    (c) =>
      c.title.toLowerCase().includes(threadSearch.toLowerCase()) ||
      c.subtitle.toLowerCase().includes(threadSearch.toLowerCase())
  );

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeThread || !composerText.trim() || sendingMsg) return;

    const textToSend = composerText.trim();
    setSendingMsg(true);
    try {
      const res = await fetch('/api/employer/messages', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send',
          threadId: activeThread.threadId,
          candidateAccountId: activeThread.candidateAccountId,
          candidateEmail: activeThread.candidateEmail,
          candidateName: activeThread.title,
          message: textToSend,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to send message');
        return;
      }

      setComposerText('');
      if (data.sentMessage) {
        setConversations((prev) =>
          prev.map((t) =>
            t.threadId === activeThread.threadId
              ? {
                  ...t,
                  lastMessageAt: data.sentMessage.sentAt,
                  lastMessageText: data.sentMessage.text,
                  messages: [...t.messages, data.sentMessage],
                }
              : t
          )
        );
      }
      toast.success(
        activeThread.kind === 'candidate'
          ? 'Message sent & emailed to candidate!'
          : 'Message sent to GoJobSync Support!'
      );
    } catch {
      toast.error('Network error while sending message');
    } finally {
      setSendingMsg(false);
    }
  };

  const getNotifIcon = (cat: NotificationItem['category']) => {
    switch (cat) {
      case 'application':
        return <Users size={15} className="text-blue-600" />;
      case 'interview':
        return <Calendar size={15} className="text-violet-600" />;
      case 'draft':
        return <FileText size={15} className="text-amber-600" />;
      case 'plan':
        return <CreditCard size={15} className="text-indigo-600" />;
      case 'account':
        return <ShieldCheck size={15} className="text-emerald-600" />;
      default:
        return <Bell size={15} className="text-blue-600" />;
    }
  };

  const visibleNotifications =
    notifFilter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <>
      {/* Messages Button */}
      <button
        type="button"
        onClick={() => {
          setMessagesOpen(true);
          setNotifOpen(false);
          fetchMessages();
        }}
        className="relative p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
        title="Messages & Candidate Inbox"
      >
        <MessageSquare size={19} />
        <span
          className={`absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center ${
            totalUnreadMessages > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
          }`}
        >
          {totalUnreadMessages > 9 ? '9+' : totalUnreadMessages}
        </span>
      </button>

      {/* Notifications Dropdown Anchor */}
      <div className="relative" ref={notifRef}>
        <button
          type="button"
          onClick={() => {
            setNotifOpen((prev) => !prev);
            setMessagesOpen(false);
            if (!notifOpen) fetchNotifications();
          }}
          className="relative p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          title="Notifications"
        >
          <Bell size={19} />
          {unreadNotifications > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
              {unreadNotifications > 9 ? '9+' : unreadNotifications}
            </span>
          )}
        </button>

        {/* Notifications Popover */}
        <AnimatePresence>
          {notifOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto top-16 sm:top-full sm:mt-2 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50"
            >
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-900">Notifications</h4>
                  {unreadNotifications > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-700">
                      {unreadNotifications} new
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {unreadNotifications > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-bold text-[#4F46E5] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck size={13} /> Mark all read
                    </button>
                  )}
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="px-4 py-2 border-b border-slate-100 flex gap-2 bg-white">
                {(['all', 'unread'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setNotifFilter(tab)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition-colors cursor-pointer ${
                      notifFilter === tab
                        ? 'bg-indigo-50 text-[#4F46E5]'
                        : 'text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Notifications List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {visibleNotifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell size={28} className="mx-auto text-slate-300 mb-2" />
                    <p className="text-xs font-bold text-slate-600">
                      {notifFilter === 'unread' ? 'All caught up!' : 'No notifications yet'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Applications, interview alerts &amp; plan updates will appear here.
                    </p>
                  </div>
                ) : (
                  visibleNotifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => markNotificationRead(item)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 cursor-pointer ${
                        !item.isRead ? 'bg-indigo-50/35' : 'bg-white'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                        {getNotifIcon(item.category)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                          <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-slate-600 mt-0.5 line-clamp-2 leading-snug">
                          {item.message}
                        </p>
                      </div>
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-[#4F46E5] shrink-0 mt-2" />
                      )}
                    </button>
                  ))
                )}
              </div>

              <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigateTab('support');
                  }}
                  className="text-[11px] font-bold text-slate-600 hover:text-[#4F46E5] cursor-pointer"
                >
                  Need help? Open Support &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Messages Inbox Modal / Drawer */}
      <AnimatePresence>
        {messagesOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setMessagesOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative bg-white rounded-3xl w-full max-w-4xl h-[82vh] max-h-[680px] shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
                    <MessageSquare size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 leading-tight">
                      Employer Messages Inbox
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Chat directly with job applicants (notified via Portal &amp; Email) or GoJobSync Support
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMessagesOpen(false)}
                  className="p-2 hover:bg-slate-200/70 rounded-full text-slate-500 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* 2-Pane Inbox Body */}
              <div className="flex-1 flex flex-col sm:flex-row min-h-0">
                {/* Left Pane: Thread List */}
                <div className="w-full sm:w-72 md:w-80 border-b sm:border-b-0 sm:border-r border-slate-200 flex flex-col bg-slate-50/40 max-h-48 sm:max-h-none shrink-0">
                  <div className="p-3 border-b border-slate-200/70">
                    <div className="relative">
                      <Search
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={threadSearch}
                        onChange={(e) => setThreadSearch(e.target.value)}
                        placeholder="Search candidates or support..."
                        className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#4F46E5] text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                    {filteredThreads.map((thread) => {
                      const isActive = activeThread?.threadId === thread.threadId;
                      return (
                        <button
                          key={thread.threadId}
                          type="button"
                          onClick={() => selectThread(thread)}
                          className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 cursor-pointer ${
                            isActive
                              ? 'bg-indigo-50/90 border-l-4 border-[#4F46E5]'
                              : 'hover:bg-slate-100/70'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 font-bold text-xs ${
                              thread.kind === 'support'
                                ? 'bg-[#4F46E5] text-white'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {thread.kind === 'support' ? (
                              <Headphones size={16} />
                            ) : (
                              thread.title.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {thread.title}
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                {formatRelativeTime(thread.lastMessageAt)}
                              </span>
                            </div>
                            <p className="text-[10.5px] font-semibold text-[#4F46E5] truncate">
                              {thread.subtitle}
                            </p>
                            <div className="flex items-center justify-between gap-2 mt-0.5">
                              <p className="text-[11px] text-slate-500 truncate">
                                {thread.lastMessageText}
                              </p>
                              {thread.unreadCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-extrabold shrink-0">
                                  {thread.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    {filteredThreads.length <= 1 && (
                      <div className="p-4 text-center border-t border-slate-100">
                        <Briefcase size={20} className="mx-auto text-slate-300 mb-1.5" />
                        <p className="text-[11px] text-slate-500 leading-snug">
                          Applicants who apply to your posted jobs will appear here automatically.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setMessagesOpen(false);
                            onNavigateTab('jobs');
                          }}
                          className="mt-2 px-3 py-1.5 rounded-lg bg-[#4F46E5] text-white text-[11px] font-bold hover:bg-indigo-700 cursor-pointer"
                        >
                          Manage / Post Jobs
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Pane: Conversation View */}
                <div className="flex-1 flex flex-col min-h-0 bg-white">
                  {activeThread ? (
                    <>
                      {/* Active Thread Header */}
                      <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between shrink-0">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{activeThread.title}</h4>
                          <p className="text-[11px] text-slate-500">
                            {activeThread.subtitle}
                            {activeThread.candidateEmail ? ` • ${activeThread.candidateEmail}` : ''}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {activeThread.kind === 'candidate'
                            ? 'Portal + Email Sync'
                            : 'Priority Support'}
                        </span>
                      </div>

                      {/* Messages List */}
                      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-50/40">
                        {activeThread.messages.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center py-8">
                            <MessageSquare size={28} className="text-slate-300 mb-2" />
                            <p className="text-xs font-bold text-slate-600">
                              Start a conversation with {activeThread.title}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                              Your message will appear in their GoJobSync Candidate Inbox and be sent to their email.
                            </p>
                          </div>
                        ) : (
                          activeThread.messages.map((msg) => {
                            const isSelf = msg.sender === 'employer';
                            return (
                              <div
                                key={msg.id}
                                className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                              >
                                <div
                                  className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow-xs ${
                                    isSelf
                                      ? 'bg-[#4F46E5] text-white rounded-br-sm'
                                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                                  }`}
                                >
                                  <p className="whitespace-pre-wrap">{msg.text}</p>
                                </div>
                                <span className="text-[10px] text-slate-400 mt-1 px-1 flex items-center gap-1">
                                  {isSelf && <Check size={10} className="text-emerald-500" />}
                                  {msg.senderName} • {formatRelativeTime(msg.sentAt)}
                                </span>
                              </div>
                            );
                          })
                        )}
                        <div ref={chatEndRef} />
                      </div>

                      {/* Composer */}
                      <form
                        onSubmit={handleSendMessage}
                        className="p-3 sm:p-4 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
                      >
                        <input
                          type="text"
                          value={composerText}
                          onChange={(e) => setComposerText(e.target.value)}
                          placeholder={
                            activeThread.kind === 'candidate'
                              ? `Message ${activeThread.title} (sent via Portal & Email)...`
                              : 'Write a message to GoJobSync Support...'
                          }
                          className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#4F46E5] focus:bg-white"
                        />
                        <button
                          type="submit"
                          disabled={sendingMsg || !composerText.trim()}
                          className="px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {sendingMsg ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Send size={14} />
                          )}
                          <span>Send</span>
                        </button>
                      </form>
                    </>
                  ) : null}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
