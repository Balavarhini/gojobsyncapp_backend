'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  Send, Clock, CheckCircle2, AlertCircle,
  History, MessageSquare, Check, RefreshCw,
  Award, Reply, Edit2, Trash2, X, Copy,
  CornerDownRight, MoreVertical, Ban, ShieldAlert, LogOut
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ChatMessage {
  id: string;
  sender: 'employee' | 'admin';
  senderName: string;
  senderAvatar?: string | null;
  text: string;
  timestamp: string;
  hours?: number;
  isEdited?: boolean;
  deletedForEveryone?: boolean;
  deletedForUsers?: string[];
  replyTo?: {
    id: string;
    senderName: string;
    text: string;
  } | null;
}

/**
 * Formats structured report text (bullets, numbers, headers, key-value pairs)
 * with robust line wrapping so text never cuts off or overflows.
 */
function FormattedReportContent({ text, isDark = false }: { text: string; isDark?: boolean }) {
  if (!text) return null;

  const lines = text.split('\n');

  return (
    <div className={`space-y-1 text-xs leading-relaxed break-words break-all [overflow-wrap:anywhere] font-sans ${isDark ? 'text-white' : 'text-slate-800'}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        // Header detection (e.g. *DAILY WORK REPORT*, Tasks Completed:, etc.)
        const isHeader =
          (trimmed.startsWith('*') && trimmed.endsWith('*')) ||
          /^[A-Z0-9\s&/-]{3,30}:$/i.test(trimmed) ||
          trimmed.toUpperCase().includes('DAILY REPORT') ||
          trimmed.toUpperCase().includes('TASKS COMPLETED') ||
          trimmed.toUpperCase().includes('DELIVERABLES') ||
          trimmed.toUpperCase().includes('BLOCKERS');

        if (isHeader) {
          const cleanTitle = trimmed.replace(/^\*+|\*+$/g, '');
          return (
            <div
              key={idx}
              className={`font-bold tracking-tight mt-2 first:mt-0 pb-0.5 ${
                isDark ? 'text-blue-100 border-b border-blue-400/30' : 'text-slate-900 border-b border-slate-200'
              }`}
            >
              {cleanTitle}
            </div>
          );
        }

        // Bullet or numbered line detection
        const isBullet = trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ');
        const isNumber = /^\d+[\.\)]\s/.test(trimmed);

        if (isBullet || isNumber) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className={`shrink-0 font-bold select-none ${isDark ? 'text-blue-200' : 'text-blue-600'}`}>
                {isNumber ? trimmed.match(/^\d+[\.\)]/)?.[0] : '•'}
              </span>
              <span className="flex-1 min-w-0 break-words break-all [overflow-wrap:anywhere]">
                {trimmed.replace(/^([•\-\*]|\d+[\.\)])\s*/, '')}
              </span>
            </div>
          );
        }

        // Key: Value pair formatting (e.g. "Calls Made: 25", "Interviews: 3")
        const colonIdx = trimmed.indexOf(':');
        if (colonIdx > 0 && colonIdx < 35 && !trimmed.startsWith('http')) {
          const key = trimmed.slice(0, colonIdx);
          const val = trimmed.slice(colonIdx + 1);
          return (
            <div key={idx} className="break-words break-all [overflow-wrap:anywhere]">
              <span className={`font-semibold ${isDark ? 'text-blue-100' : 'text-slate-900'}`}>{key}:</span>
              <span>{val}</span>
            </div>
          );
        }

        return (
          <div key={idx} className="break-words break-all [overflow-wrap:anywhere]">
            {trimmed}
          </div>
        );
      })}
    </div>
  );
}

export default function DailyReportClient() {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [viewMode, setViewMode] = useState<'chat' | 'history'>('chat');

  // Chat Data
  const [reportText, setReportText] = useState('');
  const [workedHours, setWorkedHours] = useState<number>(7.0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [todayReport, setTodayReport] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  // Attendance and Live Worked Hours calculation
  const [attendance, setAttendance] = useState<{
    id?: string;
    loginTime?: string | null;
    logoutTime?: string | null;
    status?: string;
    totalHours?: number | null;
  } | null>(null);

  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  // Refresh clock every 15 seconds to keep logout time live to the minute
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  // WhatsApp Style Quoted Reply state
  const [replyingTo, setReplyingTo] = useState<{ id: string; senderName: string; text: string } | null>(null);

  // WhatsApp Style Delete Modal state ("Delete for me" vs "Delete for everyone")
  const [deleteModalMsg, setDeleteModalMsg] = useState<ChatMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Dedicated Edit Modal state
  const [editModalMsg, setEditModalMsg] = useState<ChatMessage | null>(null);
  const [editText, setEditText] = useState('');
  const [updatingEdit, setUpdatingEdit] = useState(false);

  // Dropdown 3-dots menu active message ID
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Touch swipe support variables
  const touchStartX = useRef<number>(0);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMyReports = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/my-report?userId=${user.id}`);
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        setTodayReport(data.todayReport);
        setHistory(data.history || []);

        if (data.attendance) {
          setAttendance(data.attendance);
        }

        if (data.todayReport) {
          setWorkedHours(data.todayReport.workedHours || 7.0);
          setMessages(data.todayReport.messages || []);
        } else {
          setMessages([]);
        }
      }
    } catch {
      toast.error('Failed to load chat history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyReports();
  }, [user]);

  useEffect(() => {
    if (viewMode === 'chat') {
      scrollToBottom();
    }
  }, [messages, viewMode]);

  // Close 3-dots menu on outside click
  useEffect(() => {
    const handleGlobalClick = () => {
      setActiveMenuId(null);
    };
    if (activeMenuId) {
      window.addEventListener('click', handleGlobalClick);
    }
    return () => {
      window.removeEventListener('click', handleGlobalClick);
    };
  }, [activeMenuId]);

  // Reply handler
  const handleStartReply = (msg: ChatMessage) => {
    setActiveMenuId(null);
    setReplyingTo({
      id: msg.id,
      senderName: msg.senderName,
      text: msg.text.slice(0, 120),
    });
    textareaRef.current?.focus();
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
  };

  // Open Edit Modal
  const handleOpenEditModal = (msg: ChatMessage) => {
    setActiveMenuId(null);
    setEditModalMsg(msg);
    setEditText(msg.text);
  };

  // Save Edited Message
  const handleSaveEditModal = async () => {
    if (!user || !editModalMsg) return;
    const trimmed = editText.trim();
    if (!trimmed) {
      toast.error('Message cannot be empty.');
      return;
    }

    setUpdatingEdit(true);
    try {
      const res = await fetch('/api/reports/my-report', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          messageId: editModalMsg.id,
          newText: trimmed,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const result = await res.json();
        toast.success('Message updated successfully!');
        setEditModalMsg(null);
        setTodayReport(result.report);
        setMessages(result.report?.messages || []);
        fetchMyReports();
      } else {
        let errMsg = 'Failed to update message';
        if (contentType.includes('application/json')) {
          try {
            const err = await res.json();
            errMsg = err.error || errMsg;
          } catch {}
        }
        toast.error(errMsg);
      }
    } catch {
      toast.error('Network error updating message');
    } finally {
      setUpdatingEdit(false);
    }
  };

  // Open Delete Modal
  const handleOpenDeleteModal = (msg: ChatMessage) => {
    setActiveMenuId(null);
    setDeleteModalMsg(msg);
  };

  // Execute Delete Action (for_me or for_everyone)
  const handleConfirmDelete = async (deleteType: 'for_me' | 'for_everyone') => {
    if (!user || !deleteModalMsg) return;

    setDeleting(true);
    try {
      const res = await fetch('/api/reports/my-report', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          messageId: deleteModalMsg.id,
          deleteType,
          date: todayReport?.date,
        }),
      });

      if (res.ok) {
        toast.success(deleteType === 'for_everyone' ? 'Message deleted for everyone' : 'Message deleted for you');
        if (replyingTo?.id === deleteModalMsg.id) {
          handleCancelReply();
        }
        setDeleteModalMsg(null);
        await fetchMyReports();
      } else {
        toast.error('Failed to delete message');
      }
    } catch {
      toast.error('Network error deleting message');
    } finally {
      setDeleting(false);
    }
  };

  // Copy text handler
  const handleCopyText = (text: string) => {
    setActiveMenuId(null);
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  // Touch swipe to reply
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent, msg: ChatMessage) => {
    if (msg.deletedForEveryone) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchEndX - touchStartX.current;
    if (diff > 60) {
      handleStartReply(msg);
      toast('Replying to message...', { icon: '↩️' });
    }
  };

  const loginDate = attendance?.loginTime ? new Date(attendance.loginTime) : null;

  const formatTime12 = (d: Date) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(d);
    } catch {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  };

  // Auto-calculated worked hours from login time to current logout time
  const liveWorkedHours = useMemo(() => {
    if (loginDate && !isNaN(loginDate.getTime())) {
      const diffMs = Math.max(0, currentTime.getTime() - loginDate.getTime());
      const rawHours = diffMs / (1000 * 60 * 60);
      const rounded = Math.round(rawHours * 10) / 10;
      return Math.max(0.1, rounded);
    }
    return todayReport?.workedHours || 7.0;
  }, [loginDate, currentTime, todayReport]);

  const loginTimeStr = loginDate && !isNaN(loginDate.getTime()) ? formatTime12(loginDate) : '09:00 AM';
  const logoutTimeStr = formatTime12(currentTime);

  const handleSendMessage = async (isLogout: boolean = true) => {
    if (!user) return;

    const trimmed = reportText.trim();
    if (!trimmed) {
      toast.error('Please enter your work report before sending.');
      textareaRef.current?.focus();
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/reports/my-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          reportText: trimmed,
          workedHours: liveWorkedHours,
          isLogout: isLogout,
          replyTo: replyingTo,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const result = await res.json();

        if (isLogout) {
          toast.success(`Daily Report submitted! Shift complete: ${result.workedHours || liveWorkedHours} hrs logged at ${logoutTimeStr}. Logging out...`, {
            duration: 4000,
          });
          setReportText('');
          // Option 1: Graceful logout immediately without prompting again
          setTimeout(() => {
            logout(true, false);
          }, 1500);
        } else {
          toast.success('Work report update sent!');
          setReportText('');
          setReplyingTo(null);
          setTodayReport(result.report);
          setMessages(result.report.messages || []);
          fetchMyReports();
        }
      } else {
        let errMsg = 'Failed to send report';
        if (contentType.includes('application/json')) {
          try {
            const err = await res.json();
            errMsg = err.error || errMsg;
          } catch {}
        }
        toast.error(errMsg);
      }
    } catch {
      toast.error('Network error sending report');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSendMessage(true);
    } else if (e.key === 'Escape') {
      if (replyingTo) handleCancelReply();
    }
  };

  // Filter messages for current user (hiding "delete for me")
  const visibleMessages = messages.filter(m => {
    if (user?.id && Array.isArray(m.deletedForUsers) && m.deletedForUsers.includes(user.id)) {
      return false;
    }
    return true;
  });

  const hasSubmitted = !!todayReport;
  const isReviewed = todayReport?.status === 'reviewed';

  return (
    <div
      onClick={() => setActiveMenuId(null)}
      className="flex flex-col h-[calc(100vh-140px)] min-h-[580px] max-w-4xl mx-auto w-full bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden"
    >
      {/* Top Chat Header */}
      <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-sm">
              <MessageSquare className="w-5 h-5" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900"></span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold tracking-tight">Daily Work Report Chat</h2>
              {hasSubmitted ? (
                <span className="flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" /> Report Submitted
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-full">
                  Daily Work Feed
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Paste or swipe to reply • Options: Edit & Delete (For Me / Everyone)
            </p>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs border border-slate-700">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span>Target: {(user?.targetWorkHours ?? 7).toFixed(1)}h</span>
          </div>

          <button
            onClick={() => setViewMode(viewMode === 'chat' ? 'history' : 'chat')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
              viewMode === 'history'
                ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            {viewMode === 'history' ? 'Back to Chat' : 'My History'}
          </button>
        </div>
      </div>

      {viewMode === 'chat' ? (
        <>
          {/* Chat Messages Feed */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 pb-48 space-y-4 bg-slate-50/70 custom-scrollbar w-full min-w-0">
            {/* Date Badge */}
            <div className="flex items-center justify-center my-1">
              <span className="px-3 py-1 bg-slate-200 text-slate-600 text-[11px] font-semibold rounded-full shadow-2xs">
                Today’s Report Stream
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                <p className="text-xs">Loading report...</p>
              </div>
            ) : visibleMessages.length === 0 ? (
              /* Minimal Clean Empty State */
              <div className="h-full flex flex-col items-center justify-center py-16 text-center text-slate-400 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-200/80 text-slate-400 flex items-center justify-center">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <p className="text-xs font-semibold text-slate-600">No report submitted yet today.</p>
                <p className="text-[11px] text-slate-400 max-w-sm">
                  Paste your daily work report into the box below and click <span className="font-semibold text-blue-600">Send Report</span> before logging out.
                </p>
              </div>
            ) : (
              /* Messages Stream */
              visibleMessages.map((msg, idx) => {
                const isMe = msg.sender === 'employee';
                const isMenuOpen = activeMenuId === msg.id;
                // Opens upward if this is not the first message and it's near the bottom; opens downward with plenty of pb-48 if first message
                const isNearBottom = idx > 0 && (idx >= visibleMessages.length - 2);

                return (
                  <div
                    key={msg.id}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={(e) => handleTouchEnd(e, msg)}
                    className={`group relative flex items-start gap-2.5 w-full min-w-0 ${
                      isMenuOpen ? 'z-50' : 'z-10'
                    } ${isMe ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isMe && (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm mt-1">
                        <CrownIcon />
                      </div>
                    )}

                    {/* WhatsApp-Style Hover Quick Action Bar (Desktop mouse hover) */}
                    {!msg.deletedForEveryone && (
                      <div
                        className={`opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white shadow-md border border-slate-200/90 rounded-full px-2 py-0.5 absolute -top-3.5 ${
                          isMe ? 'right-4' : 'left-4'
                        } z-30`}
                      >
                        {/* Reply Button */}
                        <button
                          type="button"
                          onClick={() => handleStartReply(msg)}
                          title="Reply"
                          className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                        >
                          <Reply className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit Button */}
                        {isMe && (
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(msg)}
                            title="Edit message"
                            className="p-1 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-full transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete Button (Opens Delete for Me / For Everyone) */}
                        {isMe && (
                          <button
                            type="button"
                            onClick={() => handleOpenDeleteModal(msg)}
                            title="Delete options"
                            className="p-1 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Copy Text */}
                        <button
                          type="button"
                          onClick={() => handleCopyText(msg.text)}
                          title="Copy text"
                          className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-full transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Message Bubble - overflow-visible so dropdown is NEVER cut off */}
                    <div
                      className={`relative max-w-[85%] md:max-w-[75%] min-w-0 rounded-2xl p-4 shadow-xs break-words [overflow-wrap:anywhere] ${
                        isMenuOpen ? 'z-50' : 'z-10'
                      } ${
                        msg.deletedForEveryone
                          ? 'bg-slate-200/70 border border-slate-300/80 text-slate-500'
                          : isMe
                          ? 'bg-blue-600 text-white rounded-tr-xs'
                          : 'bg-white text-slate-800 border border-slate-200 rounded-tl-xs'
                      }`}
                    >
                      {/* WhatsApp-Style Quoted Reply Snippet */}
                      {msg.replyTo && !msg.deletedForEveryone && (
                        <div
                          className={`mb-2.5 p-2 rounded-xl border-l-4 text-[11px] overflow-hidden ${
                            isMe
                              ? 'bg-blue-700/60 border-white/80 text-blue-100'
                              : 'bg-slate-100 border-blue-600 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-1 font-bold text-[10px] uppercase opacity-90">
                            <CornerDownRight className="w-3 h-3" />
                            <span>{msg.replyTo.senderName}</span>
                          </div>
                          <p className="truncate opacity-80 mt-0.5 italic">
                            {msg.replyTo.text}
                          </p>
                        </div>
                      )}

                      {/* Bubble Header */}
                      <div
                        className={`flex items-center justify-between gap-3 text-[11px] pb-2 mb-2 border-b ${
                          msg.deletedForEveryone
                            ? 'border-slate-300 text-slate-500'
                            : isMe
                            ? 'border-blue-500/50 text-blue-100'
                            : 'border-slate-100 text-slate-500'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-semibold">
                          <span>{msg.senderName}</span>
                          {!isMe && (
                            <span className="text-[9px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-bold">
                              ADMIN
                            </span>
                          )}
                          {msg.isEdited && !msg.deletedForEveryone && (
                            <span className="text-[10px] opacity-75 italic">(edited)</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isMe && typeof msg.hours === 'number' && !msg.deletedForEveryone && (
                            <span className="bg-blue-700/80 px-2 py-0.5 rounded text-[10px] font-semibold text-blue-100">
                              ⏱️ {msg.hours} hrs
                            </span>
                          )}
                          <span className="opacity-80">
                            {new Date(msg.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>

                          {/* WhatsApp 3-dots Menu Button - Perfectly integrated inline! */}
                          {!msg.deletedForEveryone && (
                            <div className="relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(isMenuOpen ? null : msg.id);
                                }}
                                title="Message options"
                                className={`p-1 rounded-md transition-colors ${
                                  isMe
                                    ? 'text-blue-100 hover:text-white hover:bg-blue-700/60'
                                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>

                              {/* WhatsApp Style Dropdown Menu - Never cut off! */}
                              {isMenuOpen && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className={`absolute right-0 ${
                                    isNearBottom ? 'bottom-full mb-2' : 'top-full mt-2'
                                  } w-48 bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 z-50 text-xs text-slate-700 animate-in fade-in zoom-in-95 duration-100 ring-1 ring-black/5`}
                                >
                                  {/* Reply */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleStartReply(msg);
                                    }}
                                    className="w-full px-3 py-2 flex items-center gap-2 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-medium transition-colors"
                                  >
                                    <Reply className="w-4 h-4 text-blue-600 shrink-0" />
                                    <span>Reply</span>
                                  </button>

                                  {/* Edit Message (Own message only) */}
                                  {isMe && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenEditModal(msg);
                                      }}
                                      className="w-full px-3 py-2 flex items-center gap-2 hover:bg-amber-50 hover:text-amber-700 text-slate-700 font-medium transition-colors"
                                    >
                                      <Edit2 className="w-4 h-4 text-amber-600 shrink-0" />
                                      <span>Edit message</span>
                                    </button>
                                  )}

                                  {/* Copy Text */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopyText(msg.text);
                                    }}
                                    className="w-full px-3 py-2 flex items-center gap-2 hover:bg-slate-100 text-slate-700 font-medium transition-colors"
                                  >
                                    <Copy className="w-4 h-4 text-slate-500 shrink-0" />
                                    <span>Copy text</span>
                                  </button>

                                  {/* Delete Options (Own message only) */}
                                  {isMe && (
                                    <>
                                      <div className="h-px bg-slate-100 my-1" />
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenDeleteModal(msg);
                                        }}
                                        className="w-full px-3 py-2 flex items-center gap-2 hover:bg-red-50 text-red-600 font-medium transition-colors"
                                      >
                                        <Trash2 className="w-4 h-4 text-red-500 shrink-0" />
                                        <span>Delete...</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Bubble Body: If deleted for everyone, show WhatsApp style deleted note */}
                      {msg.deletedForEveryone ? (
                        <div className="flex items-center gap-2 py-1 italic text-slate-500 text-xs">
                          <Ban className="w-3.5 h-3.5 text-slate-400" />
                          <span>This message was deleted</span>
                        </div>
                      ) : (
                        <FormattedReportContent text={msg.text} isDark={isMe} />
                      )}

                      {/* Status indicator on bottom */}
                      {isMe && !msg.deletedForEveryone && (
                        <div className="flex items-center justify-end gap-1 mt-2 text-[10px] text-blue-200">
                          {isReviewed ? (
                            <span className="flex items-center gap-0.5 font-semibold text-emerald-200">
                              <Check className="w-3 h-3" />
                              <Check className="w-3 h-3 -ml-2" /> Reviewed by Admin
                            </span>
                          ) : (
                            <span className="flex items-center gap-0.5 text-blue-200">
                              <Check className="w-3 h-3" /> Submitted
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {isMe && (
                      <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm mt-1">
                        {user?.name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* WhatsApp-Style Quoted Reply Preview Bar (Above Input) */}
          {replyingTo && (
            <div className="px-4 py-2 bg-blue-50/90 border-t border-blue-200/80 flex items-center justify-between gap-3 text-xs shrink-0 animate-in fade-in slide-in-from-bottom-2 duration-150">
              <div className="flex items-center gap-2.5 min-w-0 flex-1 border-l-4 border-blue-600 pl-2.5 py-0.5">
                <Reply className="w-4 h-4 text-blue-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-blue-900 leading-tight">
                    Replying to {replyingTo.senderName}
                  </p>
                  <p className="text-xs text-slate-600 truncate leading-tight mt-0.5">
                    {replyingTo.text}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelReply}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-blue-100 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Chat Composer (Paste & Send Bar) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(true);
            }}
            className="p-3 md:p-4 bg-white border-t border-slate-200 shrink-0"
          >
            <div className="rounded-2xl border border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all bg-slate-50/50 p-2.5">
              <textarea
                ref={textareaRef}
                rows={3}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  replyingTo
                    ? `Reply to ${replyingTo.senderName}...`
                    : 'Paste your daily work report here... Press Ctrl+Enter to submit & logout.'
                }
                className="w-full p-2 text-xs text-slate-800 placeholder-slate-400 bg-transparent resize-none focus:outline-none leading-relaxed break-words [overflow-wrap:anywhere]"
              />

              {/* Bottom bar inside composer */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-200/70 mt-1">
                {/* Locked System Auto-Calculated Hours Badge (Tamper-proof, No Manual Editing) */}
                <div className="flex items-center gap-2 flex-wrap text-xs bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-slate-500 text-[11px]">Login:</span>
                    <strong className="text-slate-900">{loginTimeStr}</strong>
                  </div>

                  <span className="text-slate-300">➜</span>

                  <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-red-400"></span>
                    <span className="text-slate-500 text-[11px]">Logout (Now):</span>
                    <strong className="text-slate-900">{logoutTimeStr}</strong>
                  </div>

                  <span className="text-slate-300 hidden sm:inline">|</span>

                  <div className="flex items-center gap-1 font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg text-[11px]">
                    <Clock className="w-3 h-3 text-blue-600" />
                    <span>Worked: {liveWorkedHours} hrs (Auto)</span>
                  </div>
                </div>

                {/* Right Actions: Send Update Only OR Submit Report & Logout */}
                <div className="flex items-center gap-2 justify-end">
                  {reportText && (
                    <button
                      type="button"
                      onClick={() => setReportText('')}
                      className="text-[11px] text-slate-400 hover:text-slate-600 px-2 py-1 rounded"
                    >
                      Clear
                    </button>
                  )}

                  {/* Secondary Action: Send Update Only (without logging out) */}
                  <button
                    type="button"
                    disabled={sending || !reportText.trim()}
                    onClick={() => handleSendMessage(false)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 rounded-xl text-xs font-semibold transition-all border border-slate-300 shadow-2xs"
                    title="Send a progress update without logging out"
                  >
                    <Send className="w-3.5 h-3.5 text-slate-600" />
                    <span>Send Update</span>
                  </button>

                  {/* Primary Action: Submit Report & Logout (Option 1) */}
                  <button
                    type="button"
                    disabled={sending || !reportText.trim()}
                    onClick={() => handleSendMessage(true)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                    title="Submit your daily work report and immediately end shift/log out"
                  >
                    {sending ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <LogOut className="w-3.5 h-3.5" />
                    )}
                    <span>Submit Report &amp; Logout</span>
                  </button>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
              <span>💡 Tip: Click ⋮ on any message to Edit or Delete (For Me / Everyone).</span>
              <span className="hidden sm:inline">Ctrl + Enter to Submit &amp; Logout</span>
            </p>
          </form>
        </>
      ) : (
        /* History View */
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-4 bg-slate-50 custom-scrollbar w-full min-w-0">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800">My Work Report History</h3>
              <p className="text-xs text-slate-500">Your past 30 days of daily submissions and management feedback.</p>
            </div>
            <button
              onClick={() => setViewMode('chat')}
              className="text-xs text-blue-600 font-semibold hover:underline"
            >
              ← Back to Chat
            </button>
          </div>

          {history.length === 0 ? (
            <div className="bg-white p-10 text-center rounded-2xl border border-slate-200 shadow-xs">
              <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-medium text-slate-500">No past reports recorded yet.</p>
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 transition-colors w-full min-w-0 overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">{item.date}</span>
                    <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                      {item.workedHours} hrs
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.status === 'reviewed'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {item.status === 'reviewed' ? 'Reviewed' : 'Submitted'}
                  </span>
                </div>

                <div className="bg-slate-50/60 p-3 rounded-xl border border-slate-100 w-full min-w-0 overflow-hidden">
                  <FormattedReportContent text={item.reportText || item.tasksCompleted || item.tasksSummary} isDark={false} />
                </div>

                {item.adminFeedback && (
                  <div className="mt-3 bg-indigo-50/70 border border-indigo-100 p-2.5 rounded-xl flex items-start gap-2 text-xs">
                    <Award className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-indigo-900 block text-[11px]">Admin Feedback:</span>
                      <span className="text-indigo-800">{item.adminFeedback}</span>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* WHATSAPP-STYLE DELETE MODAL ("Delete for me" vs "Delete for everyone") */}
      {deleteModalMsg && (
        <div
          onClick={() => setDeleteModalMsg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95 duration-150"
          >
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-slate-900">Delete message?</h3>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Choose how you want to delete this message:
            </p>

            <div className="space-y-2">
              {/* Delete for everyone */}
              <button
                type="button"
                disabled={deleting}
                onClick={() => handleConfirmDelete('for_everyone')}
                className="w-full py-2.5 px-4 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2"
              >
                {deleting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                Delete for everyone
              </button>

              {/* Delete for me */}
              <button
                type="button"
                disabled={deleting}
                onClick={() => handleConfirmDelete('for_me')}
                className="w-full py-2.5 px-4 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors"
              >
                Delete for me
              </button>

              {/* Cancel */}
              <button
                type="button"
                onClick={() => setDeleteModalMsg(null)}
                className="w-full py-2 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors mt-2"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED EDIT MODAL */}
      {editModalMsg && (
        <div
          onClick={() => setEditModalMsg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 text-left animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <Edit2 className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Edit Work Report Message</h3>
                  <p className="text-[11px] text-slate-400">Updates will be saved directly with an (edited) tag</p>
                </div>
              </div>
              <button
                onClick={() => setEditModalMsg(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <textarea
                rows={6}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                placeholder="Edit your report message..."
                className="w-full p-3 text-xs text-slate-800 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed font-sans resize-none"
              />
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditModalMsg(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingEdit || !editText.trim()}
                onClick={handleSaveEditModal}
                className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-xl shadow-xs transition-colors"
              >
                {updatingEdit ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CrownIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
    </svg>
  );
}
