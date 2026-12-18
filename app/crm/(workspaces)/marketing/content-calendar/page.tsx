'use client';

import { useState, useEffect } from 'react';
import { CalendarDays, Plus, Trash2, Loader2, X } from 'lucide-react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PLATFORMS = ['Instagram', 'LinkedIn', 'Twitter/X', 'Facebook', 'YouTube'];

const PLATFORM_COLORS: Record<string, string> = {
  'Instagram': 'bg-pink-100 text-pink-700',
  'LinkedIn': 'bg-blue-100 text-blue-700',
  'Twitter/X': 'bg-sky-100 text-sky-700',
  'Facebook': 'bg-indigo-100 text-indigo-700',
  'YouTube': 'bg-red-100 text-red-700',
};

type SocialPost = {
  id: string;
  platform: string;
  dayOfWeek: string;
  content: string;
  status: string;
};

export default function ContentCalendarPage() {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [showForm, setShowForm] = useState(false);
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [dayOfWeek, setDayOfWeek] = useState(DAYS[0]);
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/marketing/social-posts');
      if (res.ok) {
        const data = await res.json();
        setPosts(data);
      }
    } catch (error) {
      console.error('Failed to fetch posts', error);
    } finally {
      setLoading(false);
    }
  };

  const addPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/marketing/social-posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, dayOfWeek, content, status: 'Scheduled' }),
      });
      if (res.ok) {
        const newPost = await res.json();
        setPosts([newPost, ...posts]);
        setContent('');
        setShowForm(false);
      }
    } catch (error) {
      console.error('Failed to add post', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const deletePost = async (id: string) => {
    if (!confirm('Remove this post from the calendar?')) return;
    setPosts(posts.filter(p => p.id !== id));
    try {
      await fetch(`/api/marketing/social-posts/${id}`, { method: 'DELETE' });
    } catch (error) {
      console.error('Failed to delete post', error);
      fetchPosts();
    }
  };

  // Organize posts into a grid: Record<platform, Record<day, SocialPost[]>>
  const calendarData: Record<string, Record<string, SocialPost[]>> = {};
  PLATFORMS.forEach(p => {
    calendarData[p] = {};
    DAYS.forEach(d => {
      calendarData[p][d] = posts.filter(post => post.platform === p && post.dayOfWeek === d);
    });
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Content Calendar</h1>
          <p className="text-gray-500">Plan and schedule social media content across all platforms.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-xl font-medium transition-colors"
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
          {showForm ? 'Cancel' : 'New Post'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={addPost} className="bg-white p-5 rounded-2xl border border-pink-100 shadow-sm flex flex-wrap gap-4 items-end mb-6 animate-in fade-in slide-in-from-top-4">
          <div className="space-y-1 min-w-[150px]">
            <label className="text-xs font-semibold text-slate-500 uppercase">Platform</label>
            <select 
              value={platform}
              onChange={e => setPlatform(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
            >
              {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="space-y-1 min-w-[150px]">
            <label className="text-xs font-semibold text-slate-500 uppercase">Day</label>
            <select 
              value={dayOfWeek}
              onChange={e => setDayOfWeek(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
            >
              {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="space-y-1 flex-1 min-w-[200px]">
            <label className="text-xs font-semibold text-slate-500 uppercase">Content / Topic</label>
            <input 
              type="text"
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="e.g. Reel - Top 5 Interview Tips"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
              required
            />
          </div>
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium transition-colors disabled:opacity-50 h-[42px]"
          >
            {isSubmitting ? 'Saving...' : 'Add to Calendar'}
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <CalendarDays size={18} className="text-pink-500" />
          <h2 className="text-base font-semibold text-slate-800">Weekly Schedule</h2>
          {loading && <Loader2 size={16} className="ml-2 animate-spin text-slate-400" />}
        </div>
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wide w-32 border-r border-slate-100">Platform</th>
                {DAYS.map(day => (
                  <th key={day} className="px-3 py-3 text-center font-semibold text-slate-500 uppercase tracking-wide border-r border-slate-100 last:border-r-0 min-w-[120px]">{day}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PLATFORMS.map(p => (
                <tr key={p} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 border-r border-slate-100 bg-white">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${PLATFORM_COLORS[p]}`}>{p}</span>
                  </td>
                  {DAYS.map(day => (
                    <td key={day} className="px-3 py-3 text-center border-r border-slate-100 last:border-r-0 align-top">
                      <div className="flex flex-col gap-2">
                        {calendarData[p][day].length > 0 ? (
                          calendarData[p][day].map(post => (
                            <div key={post.id} className="relative group flex items-center justify-between p-2 rounded-lg border border-slate-100 bg-white shadow-sm hover:shadow transition-all">
                              <span className={`text-[10px] font-medium text-left ${PLATFORM_COLORS[p]} bg-transparent`}>
                                {post.content}
                              </span>
                              <button 
                                onClick={() => deletePost(post.id)}
                                className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition-opacity flex-shrink-0"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-200 mt-2">—</span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
