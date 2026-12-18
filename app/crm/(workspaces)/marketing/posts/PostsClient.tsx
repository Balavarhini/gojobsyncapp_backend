'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MarketingNav from '../components/MarketingNav';
import AssignTaskModal from '../components/AssignTaskModal';
import {
  FileText, Plus, Search, Filter, Calendar, Clock,
  User, Trash2, Edit3, ExternalLink, Copy, Check,
  Share2, Eye, Sparkles, Hash, X, CheckSquare, Layers, ArrowUpRight
} from 'lucide-react';
import { addPost, updatePost, updatePostStatus, deletePost, PostInput } from './actions';

interface UserItem {
  id: string;
  name: string;
  email: string;
  designation?: string | null;
  role?: string | null;
}

interface RawPostItem {
  id: string;
  title: string;
  platform: string;
  type: string;
  status: string;
  date: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

interface ParsedPost {
  id: string;
  title: string;
  platform: string;
  type: string;
  status: string;
  date: string;
  caption: string;
  hashtags: string;
  mediaUrl: string;
  assignedTo: string;
  audience: string;
  notes: string;
  createdAt: string;
}

function parsePost(item: RawPostItem): ParsedPost {
  let meta = {
    type: item.type || 'Single Graphic',
    caption: '',
    hashtags: '',
    mediaUrl: '',
    assignedTo: '',
    audience: '',
    notes: '',
  };

  try {
    if (item.type && item.type.startsWith('{')) {
      const parsed = JSON.parse(item.type);
      meta = { ...meta, ...parsed };
    }
  } catch (e) {}

  return {
    id: item.id,
    title: item.title,
    platform: item.platform || 'Instagram',
    type: meta.type || 'Single Graphic',
    status: item.status || 'Draft',
    date: item.date || 'TBD',
    caption: meta.caption || '',
    hashtags: meta.hashtags || '',
    mediaUrl: meta.mediaUrl || '',
    assignedTo: meta.assignedTo || '',
    audience: meta.audience || '',
    notes: meta.notes || '',
    createdAt: new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  };
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; border: string }> = {
  Published: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  Scheduled: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  'In Review': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  Draft: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' },
};

const PLATFORM_COLORS: Record<string, string> = {
  Instagram: 'bg-gradient-to-r from-pink-500 to-rose-500 text-white',
  LinkedIn: 'bg-blue-700 text-white',
  Facebook: 'bg-indigo-600 text-white',
  'X (Twitter)': 'bg-slate-900 text-white',
  YouTube: 'bg-red-600 text-white',
  Threads: 'bg-black text-white',
  WhatsApp: 'bg-emerald-600 text-white',
};

export default function PostsClient({
  posts: initialPosts,
  users,
  counts,
}: {
  posts: RawPostItem[];
  users: UserItem[];
  counts: any;
}) {
  const router = useRouter();
  const [posts, setPosts] = useState<RawPostItem[]>(initialPosts);

  useEffect(() => {
    setPosts(initialPosts);
  }, [initialPosts]);

  const [searchTerm, setSearchTerm] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPost, setEditingPost] = useState<ParsedPost | null>(null);
  const [viewingPost, setViewingPost] = useState<ParsedPost | null>(null);
  const [taskAssignTarget, setTaskAssignTarget] = useState<ParsedPost | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [loading, setLoading] = useState(false);

  // Filter only Content Creators for assignment dropdown
  const contentCreators = useMemo(() => {
    const creators = users.filter((u) => {
      const d = (u.designation || '').toLowerCase();
      return d.includes('content creator') || d === 'content creator' || d.includes('creator');
    });

    if (creators.length > 0) return creators;

    // Fallback to users with role marketing or content in designation
    const marketingUsers = users.filter((u) => {
      const r = (u.role || '').toLowerCase();
      const d = (u.designation || '').toLowerCase();
      return r === 'marketing' || d.includes('content') || d.includes('social media');
    });

    if (marketingUsers.length > 0) return marketingUsers;

    // Default fallback
    return [{ id: 'creator-viyan', name: 'VIYAN', designation: 'Content Creator', email: 'wviyan37@gmail.com', role: 'marketing' }];
  }, [users]);

  // Form
  const [form, setForm] = useState<PostInput>({
    title: '',
    platform: 'Instagram',
    type: 'Carousel',
    status: 'Draft',
    date: new Date().toISOString().split('T')[0],
    caption: '',
    hashtags: '#hiring #jobs #techcareers #gojobsync',
    mediaUrl: '',
    assignedTo: users.find(u => (u.designation || '').toLowerCase().includes('content creator'))?.name || 'VIYAN',
    audience: 'Job Seekers & Freshers',
    notes: '',
  });

  const parsedPosts = useMemo(() => posts.map(parsePost), [posts]);

  const filteredPosts = useMemo(() => {
    return parsedPosts.filter((p) => {
      const matchSearch =
        searchTerm === '' ||
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.caption.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.hashtags.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.assignedTo.toLowerCase().includes(searchTerm.toLowerCase());

      const matchPlatform = platformFilter === 'All' || p.platform === platformFilter;
      const matchStatus = statusFilter === 'All' || p.status === statusFilter;
      const matchType = typeFilter === 'All' || p.type === typeFilter;

      return matchSearch && matchPlatform && matchStatus && matchType;
    });
  }, [parsedPosts, searchTerm, platformFilter, statusFilter, typeFilter]);

  const stats = useMemo(() => {
    return {
      total: parsedPosts.length,
      published: parsedPosts.filter((p) => p.status === 'Published').length,
      scheduled: parsedPosts.filter((p) => p.status === 'Scheduled').length,
      inReviewOrDraft: parsedPosts.filter((p) => p.status === 'Draft' || p.status === 'In Review').length,
    };
  }, [parsedPosts]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setLoading(true);

    try {
      const created = await addPost(form);

      // Optimistically / immediately update with real DB ID
      const newRaw: RawPostItem = {
        id: created?.id || ('temp-' + Date.now()),
        title: form.title,
        platform: form.platform,
        type: JSON.stringify({
          type: form.type,
          caption: form.caption,
          hashtags: form.hashtags,
          mediaUrl: form.mediaUrl,
          assignedTo: form.assignedTo,
          audience: form.audience,
          notes: form.notes,
        }),
        status: form.status,
        date: form.date,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setPosts((prev) => [newRaw, ...prev.filter((p) => p.id !== newRaw.id)]);

      // Reset
      setForm({
        title: '',
        platform: 'Instagram',
        type: 'Carousel',
        status: 'Draft',
        date: new Date().toISOString().split('T')[0],
        caption: '',
        hashtags: '#hiring #jobs #techcareers #gojobsync',
        mediaUrl: '',
        assignedTo: users[0]?.name || '',
        audience: 'Job Seekers & Freshers',
        notes: '',
      });
      setShowAddModal(false);
      router.refresh();
    } catch (err) {
      console.error("Error adding post:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost || !editingPost.title.trim()) return;
    setLoading(true);

    try {
      await updatePost(editingPost.id, {
        title: editingPost.title,
        platform: editingPost.platform,
        type: editingPost.type,
        status: editingPost.status,
        date: editingPost.date,
        caption: editingPost.caption,
        hashtags: editingPost.hashtags,
        mediaUrl: editingPost.mediaUrl,
        assignedTo: editingPost.assignedTo,
        audience: editingPost.audience,
        notes: editingPost.notes,
      });

      setPosts((prev) =>
        prev.map((item) => {
          if (item.id === editingPost.id) {
            return {
              ...item,
              title: editingPost.title,
              platform: editingPost.platform,
              status: editingPost.status,
              date: editingPost.date,
              type: JSON.stringify({
                type: editingPost.type,
                caption: editingPost.caption,
                hashtags: editingPost.hashtags,
                mediaUrl: editingPost.mediaUrl,
                assignedTo: editingPost.assignedTo,
                audience: editingPost.audience,
                notes: editingPost.notes,
              }),
            };
          }
          return item;
        })
      );
      setEditingPost(null);
      router.refresh();
    } catch (err) {
      console.error("Error updating post:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (postId: string, newStatus: string) => {
    setPosts((prev) =>
      prev.map((item) => (item.id === postId ? { ...item, status: newStatus } : item))
    );
    try {
      await updatePostStatus(postId, newStatus);
      router.refresh();
    } catch (err) {
      console.error("Error updating status:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this post?')) return;
    setPosts((prev) => prev.filter((p) => p.id !== id));
    if (viewingPost?.id === id) setViewingPost(null);
    try {
      await deletePost(id);
      router.refresh();
    } catch (err) {
      console.error("Error deleting post:", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Workspace Header Nav */}
      <MarketingNav currentTab="posts" counts={counts} />

      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Social Media Posts</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-pink-100 text-pink-700 border border-pink-200">
              Content Engine
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Plan, compose, review, and track all social media posts across channels.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-pink-600 hover:bg-pink-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm hover:shadow transition"
        >
          <Plus size={18} />
          <span>Create Post</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Posts</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center text-pink-600">
            <FileText size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Published</p>
            <p className="text-2xl font-bold text-emerald-600 mt-0.5">{stats.published}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Check size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Scheduled</p>
            <p className="text-2xl font-bold text-blue-600 mt-0.5">{stats.scheduled}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Calendar size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Drafts / In Review</p>
            <p className="text-2xl font-bold text-amber-600 mt-0.5">{stats.inReviewOrDraft}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Clock size={20} />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title, caption, hashtags, or creator..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Platform Filter */}
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-pink-500"
          >
            <option value="All">All Platforms</option>
            <option value="Instagram">Instagram</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Facebook">Facebook</option>
            <option value="X (Twitter)">X (Twitter)</option>
            <option value="YouTube">YouTube</option>
            <option value="Threads">Threads</option>
            <option value="WhatsApp">WhatsApp</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-pink-500"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="In Review">In Review</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Published">Published</option>
          </select>

          {/* Format Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-pink-500"
          >
            <option value="All">All Formats</option>
            <option value="Carousel">Carousel</option>
            <option value="Single Graphic">Single Graphic</option>
            <option value="Video Clip">Video Clip</option>
            <option value="Infographic">Infographic</option>
            <option value="Story">Story</option>
          </select>

          {(searchTerm || platformFilter !== 'All' || statusFilter !== 'All' || typeFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setPlatformFilter('All');
                setStatusFilter('All');
                setTypeFilter('All');
              }}
              className="text-xs text-rose-600 hover:text-rose-700 px-2 py-1 font-semibold"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Posts Cards Grid */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-pink-50 text-pink-600 flex items-center justify-center mx-auto mb-3">
            <FileText size={24} />
          </div>
          <h3 className="text-base font-semibold text-slate-800">No posts found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
            {posts.length === 0
              ? 'Get started by creating your first social media post.'
              : 'No posts match your selected search or filter criteria.'}
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 inline-flex items-center gap-2 bg-pink-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-pink-700 transition"
          >
            <Plus size={16} /> Create Post
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPosts.map((post) => {
            const statusStyle = STATUS_CONFIG[post.status] || STATUS_CONFIG.Draft;
            const platformBadge = PLATFORM_COLORS[post.platform] || 'bg-slate-800 text-white';

            return (
              <div
                key={post.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between group overflow-hidden"
              >
                <div className="p-5 space-y-3.5">
                  {/* Top Bar: Platform & Status */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${platformBadge}`}>
                      {post.platform}
                    </span>

                    <div className="flex items-center gap-2">
                      <select
                        value={post.status}
                        onChange={(e) => handleStatusChange(post.id, e.target.value)}
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border} outline-none cursor-pointer`}
                      >
                        <option value="Draft">Draft</option>
                        <option value="In Review">In Review</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Published">Published</option>
                      </select>
                    </div>
                  </div>

                  {/* Title */}
                  <div>
                    <h3
                      onClick={() => setViewingPost(post)}
                      className="font-bold text-base text-slate-900 group-hover:text-pink-600 transition cursor-pointer line-clamp-1"
                    >
                      {post.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                      <span className="flex items-center gap-1">
                        <Layers size={13} />
                        {post.type}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar size={13} />
                        {post.date}
                      </span>
                    </div>
                  </div>

                  {/* Caption preview */}
                  {post.caption ? (
                    <p
                      onClick={() => setViewingPost(post)}
                      className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 cursor-pointer"
                    >
                      {post.caption}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No caption written yet.</p>
                  )}

                  {/* Hashtags */}
                  {post.hashtags && (
                    <div className="flex items-center gap-1 text-[11px] text-pink-600 font-medium truncate">
                      <Hash size={12} className="shrink-0" />
                      <span className="truncate">{post.hashtags}</span>
                    </div>
                  )}

                  {/* Assignee & Asset info */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 truncate max-w-[150px]">
                      <User size={13} className="text-slate-400 shrink-0" />
                      <span className="truncate">{post.assignedTo || 'Unassigned'}</span>
                    </div>

                    {post.mediaUrl && (
                      <a
                        href={post.mediaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-1 text-xs"
                      >
                        <span>Drive Asset</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setTaskAssignTarget(post)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg border border-emerald-200 transition"
                    title="Assign a task based on this post to a team member"
                  >
                    <CheckSquare size={13} />
                    <span>Assign Task</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setViewingPost(post)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition"
                      title="View Details"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      onClick={() => setEditingPost(post)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition"
                      title="Edit Post"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(post.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="Delete Post"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Post Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-gradient-to-r from-pink-600 to-rose-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText size={18} />
                <h3 className="font-semibold text-base">Create New Social Post</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Post Title / Topic <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. 10 Tech Hiring Vacancies - TCS, Infosys & Zoho"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Platform
                  </label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Facebook">Facebook</option>
                    <option value="X (Twitter)">X (Twitter)</option>
                    <option value="YouTube">YouTube</option>
                    <option value="Threads">Threads</option>
                    <option value="WhatsApp">WhatsApp</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Format / Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  >
                    <option value="Carousel">Carousel (Slides)</option>
                    <option value="Single Graphic">Single Graphic</option>
                    <option value="Video Clip">Video Clip</option>
                    <option value="Infographic">Infographic</option>
                    <option value="Story">Story / Status</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="In Review">In Review</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Published">Published</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Scheduled Date & Time
                  </label>
                  <input
                    type="text"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    placeholder="e.g. 2026-11-15 10:00 AM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Assigned Content Creator
                  </label>
                  <select
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  >
                    {contentCreators.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({u.designation || 'Content Creator'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Target Audience / Goal
                  </label>
                  <input
                    type="text"
                    value={form.audience}
                    onChange={(e) => setForm({ ...form, audience: e.target.value })}
                    placeholder="e.g. Fresh Graduates & Job Seekers"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Post Caption & Copywriting
                </label>
                <textarea
                  rows={4}
                  value={form.caption}
                  onChange={(e) => setForm({ ...form, caption: e.target.value })}
                  placeholder="Write the engaging hook, body text, call to action (Apply link in bio), etc."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Hashtags
                </label>
                <input
                  type="text"
                  value={form.hashtags}
                  onChange={(e) => setForm({ ...form, hashtags: e.target.value })}
                  placeholder="#hiring #techjobs #freshers #recruitment"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Media / Asset Google Drive or Canva Link
                </label>
                <input
                  type="url"
                  value={form.mediaUrl}
                  onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
                  placeholder="https://drive.google.com/... or Canva link"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Creative Brief & Internal Notes
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Instructions for designer, branding guidelines, or publishing reminders..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-pink-600 hover:bg-pink-700 rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Publish / Save Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Post Modal */}
      {editingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 size={18} />
                <h3 className="font-semibold text-base">Edit Post Details</h3>
              </div>
              <button onClick={() => setEditingPost(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Post Title
                </label>
                <input
                  type="text"
                  required
                  value={editingPost.title}
                  onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Platform
                  </label>
                  <select
                    value={editingPost.platform}
                    onChange={(e) => setEditingPost({ ...editingPost, platform: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Facebook">Facebook</option>
                    <option value="X (Twitter)">X (Twitter)</option>
                    <option value="YouTube">YouTube</option>
                    <option value="Threads">Threads</option>
                    <option value="WhatsApp">WhatsApp</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Format
                  </label>
                  <select
                    value={editingPost.type}
                    onChange={(e) => setEditingPost({ ...editingPost, type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  >
                    <option value="Carousel">Carousel</option>
                    <option value="Single Graphic">Single Graphic</option>
                    <option value="Video Clip">Video Clip</option>
                    <option value="Infographic">Infographic</option>
                    <option value="Story">Story</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={editingPost.status}
                    onChange={(e) => setEditingPost({ ...editingPost, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="In Review">In Review</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Published">Published</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Date & Time
                  </label>
                  <input
                    type="text"
                    value={editingPost.date}
                    onChange={(e) => setEditingPost({ ...editingPost, date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Assigned Content Creator
                </label>
                <select
                  value={editingPost.assignedTo}
                  onChange={(e) => setEditingPost({ ...editingPost, assignedTo: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                >
                  {contentCreators.map((u) => (
                    <option key={u.id} value={u.name}>
                      {u.name} ({u.designation || 'Content Creator'})
                    </option>
                  ))}
                  {editingPost.assignedTo && !contentCreators.some((c) => c.name === editingPost.assignedTo) && (
                    <option value={editingPost.assignedTo}>{editingPost.assignedTo}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Caption / Copy
                </label>
                <textarea
                  rows={4}
                  value={editingPost.caption}
                  onChange={(e) => setEditingPost({ ...editingPost, caption: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Hashtags
                </label>
                <input
                  type="text"
                  value={editingPost.hashtags}
                  onChange={(e) => setEditingPost({ ...editingPost, hashtags: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Media Link
                </label>
                <input
                  type="url"
                  value={editingPost.mediaUrl}
                  onChange={(e) => setEditingPost({ ...editingPost, mediaUrl: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Drawer / Modal */}
      {viewingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${PLATFORM_COLORS[viewingPost.platform] || 'bg-slate-700'}`}>
                  {viewingPost.platform}
                </span>
                <span className="text-xs text-slate-400">• {viewingPost.type}</span>
              </div>
              <button onClick={() => setViewingPost(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{viewingPost.title}</h3>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                  <span>Status: <strong>{viewingPost.status}</strong></span>
                  <span>•</span>
                  <span>Scheduled: <strong>{viewingPost.date}</strong></span>
                  {viewingPost.assignedTo && (
                    <>
                      <span>•</span>
                      <span>By: <strong>{viewingPost.assignedTo}</strong></span>
                    </>
                  )}
                </div>
              </div>

              {/* Caption Section */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Post Caption</span>
                  <button
                    onClick={() => copyToClipboard(viewingPost.caption + '\n\n' + viewingPost.hashtags)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-pink-600 hover:text-pink-700 bg-white px-2 py-1 rounded-md border border-slate-200 shadow-2xs"
                  >
                    {copiedCaption ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    <span>{copiedCaption ? 'Copied!' : 'Copy Caption'}</span>
                  </button>
                </div>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {viewingPost.caption || 'No caption provided.'}
                </p>
                {viewingPost.hashtags && (
                  <p className="text-xs text-pink-600 font-medium pt-2 border-t border-slate-200">
                    {viewingPost.hashtags}
                  </p>
                )}
              </div>

              {/* Media Asset Link */}
              {viewingPost.mediaUrl && (
                <div className="flex items-center justify-between p-3.5 bg-pink-50 border border-pink-100 rounded-xl">
                  <span className="text-xs font-semibold text-pink-900">Creative Asset Attached</span>
                  <a
                    href={viewingPost.mediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-xs font-semibold transition"
                  >
                    <span>Open Drive / Figma</span>
                    <ExternalLink size={13} />
                  </a>
                </div>
              )}

              {/* Notes */}
              {viewingPost.notes && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Brief & Notes</p>
                  <p className="text-xs text-slate-700">{viewingPost.notes}</p>
                </div>
              )}

              {/* Footer */}
              <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                <button
                  onClick={() => {
                    setTaskAssignTarget(viewingPost);
                    setViewingPost(null);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition flex items-center gap-1.5 border border-emerald-200"
                >
                  <CheckSquare size={14} />
                  <span>Assign Task to Teammate</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingPost(viewingPost);
                      setViewingPost(null);
                    }}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setViewingPost(null)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Task Modal connected to Team Tasks */}
      {taskAssignTarget && (
        <AssignTaskModal
          isOpen={true}
          onClose={() => setTaskAssignTarget(null)}
          users={users}
          defaultValues={{
            title: `Content Task: ${taskAssignTarget.title}`,
            description: `Deliver creative or review for post on ${taskAssignTarget.platform}. Scheduled for: ${taskAssignTarget.date}.\n\nCaption: ${taskAssignTarget.caption.substring(0, 150)}...`,
            category: 'Posts',
            priority: 'medium',
            assetLink: taskAssignTarget.mediaUrl,
            dueDate: taskAssignTarget.date.split(' ')[0] || '',
          }}
          onSuccess={() => {
            alert('Task assigned to team successfully!');
          }}
        />
      )}
    </div>
  );
}
