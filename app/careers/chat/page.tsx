'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Send, Sparkles, Trash2 } from 'lucide-react';

type ChatMsg = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{ title: string; category: string }>;
  jobMatches?: Array<{ id: string; title: string; location: string; experience: string }>;
};

const SUGGESTIONS = [
  'How do I improve my resume?',
  'Help me complete my profile.',
  'Find jobs matching my skills.',
  'How do I prepare for interviews?',
  'How can I calculate my ATS score?',
  'How can I track my applications?',
];

export default function CandidateChatHelpPage() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/chat/history');
      if (res.status === 401) {
        setError('Please sign in to your GoJobSync candidate account to use Chat for Help.');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load chat.');
      setConversationId(data.conversationId || null);
      setMessages(data.messages || []);
    } catch (e: any) {
      setError(e.message || 'Unable to load conversation.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (overrideText?: string) => {
    const q = (overrideText ?? input).trim();
    if (!q || sending) return;
    setError('');
    if (!overrideText) setInput('');
    setSending(true);
    try {
      const res = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q, conversationId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send message.');
      setConversationId(data.conversationId);
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
    } catch (e: any) {
      setError(e.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const clearChat = async () => {
    const res = await fetch('/api/chat/history', { method: 'DELETE' });
    if (res.ok) {
      setConversationId(null);
      setMessages([]);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-page-bg)] text-[var(--color-heading)] flex flex-col items-center p-4">
      <div className="w-full max-w-3xl bg-[var(--color-card-bg)] rounded-2xl shadow-md border border-[var(--color-border)] flex flex-col h-[88vh] overflow-hidden">
        <div className="px-5 py-4 text-white flex items-center justify-between" style={{ backgroundColor: 'var(--color-navy-900)' }}>
          <div className="flex items-center gap-3">
            <Link href="/careers" className="p-1.5 rounded-lg hover:bg-white/10">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <img src="/gojobsync-logo.png" alt="GoJobSync" className="w-8 h-8 rounded-lg bg-white p-1 object-contain" />
            <div>
              <div className="flex items-center gap-2 font-bold text-base">
                <Sparkles className="w-4 h-4 text-[var(--color-accent-tint)]" />
                GoJobSync AI Career Assistant
              </div>
              <p className="text-xs text-[var(--color-accent-tint)]">Your Personal AI Career Assistant</p>
            </div>
          </div>
          {messages.length > 0 ? (
            <button onClick={clearChat} className="text-xs flex items-center gap-1 text-red-200 hover:text-white">
              <Trash2 className="w-4 h-4" /> Clear
            </button>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-full text-slate-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" /> Loading conversation...
            </div>
          ) : error && messages.length === 0 ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          ) : messages.length === 0 ? (
            <div className="bg-[var(--color-input-bg)] border border-[var(--color-border)] rounded-xl p-5 space-y-3">
              <h2 className="font-bold text-base text-[var(--color-heading)]">Hello! How can I help your job search today?</h2>
              <p className="text-sm text-[var(--color-text-body)]">
                Ask about improving your profile or resume, matching jobs, application status, or career tools.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="text-xs px-3 py-1.5 rounded-full bg-[var(--color-accent-tint)] border border-[var(--color-border)] text-[var(--color-accent-tint-text)] font-semibold hover:bg-[var(--color-accent-tint-alt)]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[var(--color-track-bg)] text-[var(--color-heading)] border border-[var(--color-border)]'
                  }`}
                >
                  {m.content}
                  {m.role === 'assistant' && m.jobMatches?.length ? (
                    <div className="mt-3 space-y-1.5">
                      {m.jobMatches.map((job) => (
                        <Link
                          key={job.id}
                          href={`/careers?job=${encodeURIComponent(job.id)}`}
                          className="block rounded-lg px-3 py-2 text-xs border transition"
                          style={{ backgroundColor: 'var(--color-accent-tint)', borderColor: 'var(--color-primary)', color: 'var(--color-heading)' }}
                        >
                          <div className="font-bold">{job.title}</div>
                          <div style={{ color: 'var(--color-accent-tint-text)' }}>{job.location} • {job.experience}</div>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                  {m.role === 'assistant' && m.sources?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.sources.slice(0, 3).map((src, i) => (
                        <span key={i} className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-[#DDE5F0] text-slate-500">
                          Source: {src.title}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))
          )}
          {sending ? (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> GoJobSync AI is typing...
            </div>
          ) : null}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-4 border-t border-[var(--color-border)] bg-[var(--color-card-bg)] flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask GoJobSync AI anything..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-border)] text-sm text-[var(--color-heading)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-semibold flex items-center gap-1.5 disabled:opacity-50 transition-colors"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}

