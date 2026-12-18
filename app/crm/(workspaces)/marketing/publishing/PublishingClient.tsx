'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MarketingNav from '../components/MarketingNav';
import AssignTaskModal from '../components/AssignTaskModal';
import {
  Send, Plus, Search, Filter, Calendar, Clock,
  User, Trash2, Edit3, ExternalLink, Check, Eye,
  Sparkles, X, CheckSquare, Layers, Globe, CheckCircle2,
  AlertCircle, Share2, Copy
} from 'lucide-react';
import { addQueueItem, updateQueueItem, updateQueueStatus, deleteQueueItem, QueueInput } from './actions';

interface UserItem {
  id: string;
  name: string;
  email: string;
  designation?: string | null;
  role?: string | null;
}

interface RawQueueItem {
  id: string;
  title: string;
  platform: string;
  scheduledFor: string;
  status: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

interface ParsedQueue {
  id: string;
  title: string;
  platform: string;
  scheduledFor: string;
  status: string;
  contentType: string;
  caption: string;
  mediaUrl: string;
  liveUrl: string;
  assignedTo: string;
  notes: string;
  createdAt: string;
}

function parseQueue(item: RawQueueItem): ParsedQueue {
  let meta = {
    platform: 'Instagram, LinkedIn',
    contentType: 'Post',
    caption: '',
    mediaUrl: '',
    liveUrl: '',
    assignedTo: '',
    notes: '',
  };

  try {
    if (item.platform && item.platform.startsWith('{')) {
      const parsed = JSON.parse(item.platform);
      meta = { ...meta, ...parsed };
    } else if (item.platform) {
      meta.platform = item.platform;
    }
  } catch (e) {}

  return {
    id: item.id,
    title: item.title,
    platform: meta.platform || 'Instagram, LinkedIn',
    scheduledFor: item.scheduledFor || 'TBD',
    status: item.status || 'Queued',
    contentType: meta.contentType || 'Post',
    caption: meta.caption || '',
    mediaUrl: meta.mediaUrl || '',
    liveUrl: meta.liveUrl || '',
    assignedTo: meta.assignedTo || '',
    notes: meta.notes || '',
    createdAt: new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  };
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; border: string }> = {
  Published: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  Scheduled: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  Queued: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  'On Hold': { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' },
};

const AVAILABLE_PLATFORMS = ['Instagram', 'LinkedIn', 'Facebook', 'X (Twitter)', 'WhatsApp', 'YouTube'];

export default function PublishingClient({
  queue: initialQueue,
  users,
  counts,
}: {
  queue: RawQueueItem[];
  users: UserItem[];
  counts: any;
}) {
  const router = useRouter();
  const [queue, setQueue] = useState<RawQueueItem[]>(initialQueue);

  useEffect(() => {
    setQueue(initialQueue);
  }, [initialQueue]);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ParsedQueue | null>(null);
  const [viewingItem, setViewingItem] = useState<ParsedQueue | null>(null);
  const [taskAssignTarget, setTaskAssignTarget] = useState<ParsedQueue | null>(null);
  const [publishPromptItem, setPublishPromptItem] = useState<ParsedQueue | null>(null);
  const [liveUrlInput, setLiveUrlInput] = useState('');
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [loading, setLoading] = useState(false);

  // Filter publishers / content creators
  const publishers = useMemo(() => {
    const list = users.filter((u) => {
      const d = (u.designation || '').toLowerCase();
      const r = (u.role || '').toLowerCase();
      return (
        d.includes('publisher') ||
        d.includes('creator') ||
        d.includes('content') ||
        r === 'marketing'
      );
    });

    if (list.length > 0) return list;
    return [{ id: 'pub-default', name: 'VIYAN', designation: 'Content Creator', email: 'wviyan37@gmail.com', role: 'marketing' }];
  }, [users]);

  // Form State
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['Instagram', 'LinkedIn']);
  const [form, setForm] = useState<QueueInput>({
    title: '',
    platform: 'Instagram, LinkedIn',
    scheduledFor: new Date().toISOString().split('T')[0] + ' 10:00 AM',
    status: 'Scheduled',
    contentType: 'Post',
    caption: '',
    mediaUrl: '',
    liveUrl: '',
    assignedTo: users.find(u => (u.designation || '').toLowerCase().includes('creator'))?.name || 'VIYAN',
    notes: '',
  });

  const parsedQueue = useMemo(() => queue.map(parseQueue), [queue]);

  const filteredQueue = useMemo(() => {
    return parsedQueue.filter((q) => {
      const matchSearch =
        searchTerm === '' ||
        q.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.caption.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.assignedTo.toLowerCase().includes(searchTerm.toLowerCase());

      const matchCategory = categoryFilter === 'All' || q.contentType === categoryFilter;
      const matchPlatform = platformFilter === 'All' || q.platform.includes(platformFilter);
      const matchStatus = statusFilter === 'All' || q.status === statusFilter;

      return matchSearch && matchCategory && matchPlatform && matchStatus;
    });
  }, [parsedQueue, searchTerm, categoryFilter, platformFilter, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: parsedQueue.length,
      published: parsedQueue.filter((q) => q.status === 'Published').length,
      scheduled: parsedQueue.filter((q) => q.status === 'Scheduled').length,
      queued: parsedQueue.filter((q) => q.status === 'Queued' || q.status === 'On Hold').length,
    };
  }, [parsedQueue]);

  const togglePlatform = (p: string) => {
    let next: string[];
    if (selectedPlatforms.includes(p)) {
      next = selectedPlatforms.filter((x) => x !== p);
    } else {
      next = [...selectedPlatforms, p];
    }
    setSelectedPlatforms(next);
    setForm({ ...form, platform: next.join(', ') });
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setLoading(true);

    const submission = {
      ...form,
      platform: selectedPlatforms.join(', ') || 'Instagram',
    };

    try {
      const created = await addQueueItem(submission);

      // Optimistic / immediate update with real DB ID
      const newRaw: RawQueueItem = {
        id: created?.id || ('temp-' + Date.now()),
        title: submission.title,
        scheduledFor: submission.scheduledFor,
        status: submission.status,
        platform: JSON.stringify({
          platform: submission.platform,
          contentType: submission.contentType,
          caption: submission.caption,
          mediaUrl: submission.mediaUrl,
          liveUrl: submission.liveUrl,
          assignedTo: submission.assignedTo,
          notes: submission.notes,
        }),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setQueue((prev) => [newRaw, ...prev.filter((q) => q.id !== newRaw.id)]);

      // Reset
      setForm({
        title: '',
        platform: 'Instagram, LinkedIn',
        scheduledFor: new Date().toISOString().split('T')[0] + ' 10:00 AM',
        status: 'Scheduled',
        contentType: 'Post',
        caption: '',
        mediaUrl: '',
        liveUrl: '',
        assignedTo: users[0]?.name || '',
        notes: '',
      });
      setSelectedPlatforms(['Instagram', 'LinkedIn']);
      setShowAddModal(false);
      router.refresh();
    } catch (err) {
      console.error("Error adding queue item:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.title.trim()) return;
    setLoading(true);

    try {
      await updateQueueItem(editingItem.id, {
        title: editingItem.title,
        platform: editingItem.platform,
        scheduledFor: editingItem.scheduledFor,
        status: editingItem.status,
        contentType: editingItem.contentType,
        caption: editingItem.caption,
        mediaUrl: editingItem.mediaUrl,
        liveUrl: editingItem.liveUrl,
        assignedTo: editingItem.assignedTo,
        notes: editingItem.notes,
      });

      setQueue((prev) =>
        prev.map((item) => {
          if (item.id === editingItem.id) {
            return {
              ...item,
              title: editingItem.title,
              scheduledFor: editingItem.scheduledFor,
              status: editingItem.status,
              platform: JSON.stringify({
                platform: editingItem.platform,
                contentType: editingItem.contentType,
                caption: editingItem.caption,
                mediaUrl: editingItem.mediaUrl,
                liveUrl: editingItem.liveUrl,
                assignedTo: editingItem.assignedTo,
                notes: editingItem.notes,
              }),
            };
          }
          return item;
        })
      );
      setEditingItem(null);
      router.refresh();
    } catch (err) {
      console.error("Error updating queue item:", err);
    } finally {
      setLoading(false);
    }
  };

  const handlePublishConfirm = async () => {
    if (!publishPromptItem) return;
    setLoading(true);

    try {
      await updateQueueStatus(publishPromptItem.id, 'Published', liveUrlInput);

      setQueue((prev) =>
        prev.map((item) => {
          if (item.id === publishPromptItem.id) {
            let p: any = {};
            try {
              p = JSON.parse(item.platform);
            } catch {
              p = { platform: item.platform };
            }
            p.liveUrl = liveUrlInput;
            return {
              ...item,
              status: 'Published',
              platform: JSON.stringify(p),
            };
          }
          return item;
        })
      );
      setPublishPromptItem(null);
      setLiveUrlInput('');
      router.refresh();
    } catch (err) {
      console.error("Error publishing queue item:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (itemId: string, newStatus: string) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, status: newStatus } : item))
    );
    try {
      await updateQueueStatus(itemId, newStatus);
      router.refresh();
    } catch (err) {
      console.error("Error updating queue status:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this item from the queue?')) return;
    setQueue((prev) => prev.filter((q) => q.id !== id));
    if (viewingItem?.id === id) setViewingItem(null);
    try {
      await deleteQueueItem(id);
      router.refresh();
    } catch (err) {
      console.error("Error deleting queue item:", err);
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
      <MarketingNav currentTab="publishing" counts={counts} />

      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Publishing Queue & Pipeline</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 border border-blue-200">
              Distribution Hub
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Schedule, queue, verify, and track live content publication across social channels.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm hover:shadow transition"
        >
          <Plus size={18} />
          <span>Add to Queue</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">In Publishing Queue</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Send size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Published Live</p>
            <p className="text-2xl font-bold text-emerald-600 mt-0.5">{stats.published}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Scheduled</p>
            <p className="text-2xl font-bold text-blue-600 mt-0.5">{stats.scheduled}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Clock size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Queued / On Hold</p>
            <p className="text-2xl font-bold text-purple-600 mt-0.5">{stats.queued}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
            <Layers size={20} />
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
            placeholder="Search queue by title, caption, or publisher..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="All">All Categories</option>
            <option value="Post">Post</option>
            <option value="Reel">Reel / Short</option>
            <option value="Creative">Creative Graphic</option>
            <option value="Job Fair Alert">Job Fair Alert</option>
            <option value="Blog Link">Blog Link</option>
          </select>

          {/* Platform Filter */}
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="All">All Platforms</option>
            <option value="Instagram">Instagram</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Facebook">Facebook</option>
            <option value="X">X (Twitter)</option>
            <option value="WhatsApp">WhatsApp</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="All">All Statuses</option>
            <option value="Queued">Queued</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Published">Published</option>
            <option value="On Hold">On Hold</option>
          </select>

          {(searchTerm || categoryFilter !== 'All' || platformFilter !== 'All' || statusFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setCategoryFilter('All');
                setPlatformFilter('All');
                setStatusFilter('All');
              }}
              className="text-xs text-rose-600 hover:text-rose-700 px-2 py-1 font-semibold"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Queue Items Grid */}
      {filteredQueue.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <Send size={24} />
          </div>
          <h3 className="text-base font-semibold text-slate-800">Queue is empty</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
            {queue.length === 0
              ? 'No content scheduled or queued for publishing yet.'
              : 'No items match your selected filter criteria.'}
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 transition"
          >
            <Plus size={16} /> Add to Queue
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredQueue.map((item) => {
            const statusStyle = STATUS_CONFIG[item.status] || STATUS_CONFIG.Queued;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between group overflow-hidden"
              >
                <div className="p-5 space-y-3.5">
                  {/* Top: Category & Status */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                      {item.contentType}
                    </span>

                    <select
                      value={item.status}
                      onChange={(e) => handleStatusChange(item.id, e.target.value)}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border} outline-none cursor-pointer`}
                    >
                      <option value="Queued">Queued</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Published">Published</option>
                      <option value="On Hold">On Hold</option>
                    </select>
                  </div>

                  {/* Title & Platforms */}
                  <div>
                    <h3
                      onClick={() => setViewingItem(item)}
                      className="font-bold text-base text-slate-900 group-hover:text-blue-600 transition cursor-pointer line-clamp-1"
                    >
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1 flex-wrap">
                      <span className="font-semibold text-slate-700">Channels:</span>
                      {item.platform.split(',').map((p, idx) => (
                        <span key={idx} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[11px]">
                          {p.trim()}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Scheduled time */}
                  <div className="flex items-center gap-1.5 text-xs text-blue-700 bg-blue-50/70 p-2 rounded-lg font-medium">
                    <Clock size={13} className="text-blue-500" />
                    <span>Publish: {item.scheduledFor}</span>
                  </div>

                  {/* Caption preview */}
                  {item.caption && (
                    <p
                      onClick={() => setViewingItem(item)}
                      className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 cursor-pointer"
                    >
                      {item.caption}
                    </p>
                  )}

                  {/* Live URL or Asset */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 truncate max-w-[130px]">
                      <User size={13} className="text-slate-400 shrink-0" />
                      <span className="truncate">{item.assignedTo || 'Publisher'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.liveUrl ? (
                        <a
                          href={item.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1 text-xs"
                        >
                          <span>Live Post</span>
                          <ExternalLink size={12} />
                        </a>
                      ) : (
                        <button
                          onClick={() => {
                            setPublishPromptItem(item);
                            setLiveUrlInput('');
                          }}
                          className="text-blue-600 hover:text-blue-700 font-semibold text-xs flex items-center gap-1"
                        >
                          <span>Mark Live</span>
                          <CheckCircle2 size={12} />
                        </button>
                      )}

                      {item.mediaUrl && (
                        <a
                          href={item.mediaUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-400 hover:text-slate-700"
                          title="Open Asset"
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setTaskAssignTarget(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg border border-emerald-200 transition"
                    title="Assign publishing or verification task to a teammate"
                  >
                    <CheckSquare size={13} />
                    <span>Assign Task</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setViewingItem(item)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition"
                      title="View Details"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      onClick={() => setEditingItem(item)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition"
                      title="Edit Queue Item"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="Delete"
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

      {/* Add to Queue Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send size={18} />
                <h3 className="font-semibold text-base">Schedule & Queue for Publishing</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Content Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. 5 IT Companies Hiring in Chennai - Apply Now"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Content Category
                  </label>
                  <select
                    value={form.contentType}
                    onChange={(e) => setForm({ ...form, contentType: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="Post">Social Post</option>
                    <option value="Reel">Reel / Short Video</option>
                    <option value="Creative">Creative Graphic</option>
                    <option value="Job Fair Alert">Job Fair Alert</option>
                    <option value="Blog Link">Blog Link</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Queued">Queued</option>
                    <option value="Published">Published</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>
              </div>

              {/* Multi-platform select */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Target Channels (Select all that apply)
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_PLATFORMS.map((plat) => {
                    const isSelected = selectedPlatforms.includes(plat);
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => togglePlatform(plat)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {plat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Scheduled Publish Date & Time
                  </label>
                  <input
                    type="text"
                    required
                    value={form.scheduledFor}
                    onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })}
                    placeholder="e.g. 2026-11-12 11:30 AM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Assigned Publisher / Creator
                  </label>
                  <select
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    {publishers.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({u.designation || 'Content Creator'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Final Approved Caption & Hashtags
                </label>
                <textarea
                  rows={4}
                  value={form.caption}
                  onChange={(e) => setForm({ ...form, caption: e.target.value })}
                  placeholder="Final text copy ready to be posted..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Asset / Drive Link
                  </label>
                  <input
                    type="url"
                    value={form.mediaUrl}
                    onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
                    placeholder="https://drive.google.com/..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Live Post URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={form.liveUrl}
                    onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                    placeholder="https://instagram.com/p/..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Verification & Publishing Checklist Notes
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="e.g. Pin the first comment with application link, tag @company page..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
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
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {loading ? 'Adding...' : 'Add to Queue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Queue Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 size={18} />
                <h3 className="font-semibold text-base">Edit Queue Item</h3>
              </div>
              <button onClick={() => setEditingItem(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Content Title
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.title}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Category
                  </label>
                  <select
                    value={editingItem.contentType}
                    onChange={(e) => setEditingItem({ ...editingItem, contentType: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="Post">Social Post</option>
                    <option value="Reel">Reel / Short</option>
                    <option value="Creative">Creative Graphic</option>
                    <option value="Job Fair Alert">Job Fair Alert</option>
                    <option value="Blog Link">Blog Link</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={editingItem.status}
                    onChange={(e) => setEditingItem({ ...editingItem, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Queued">Queued</option>
                    <option value="Published">Published</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Channels
                </label>
                <input
                  type="text"
                  value={editingItem.platform}
                  onChange={(e) => setEditingItem({ ...editingItem, platform: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Scheduled Time
                </label>
                <input
                  type="text"
                  value={editingItem.scheduledFor}
                  onChange={(e) => setEditingItem({ ...editingItem, scheduledFor: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Caption / Text
                </label>
                <textarea
                  rows={4}
                  value={editingItem.caption}
                  onChange={(e) => setEditingItem({ ...editingItem, caption: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Asset Link
                  </label>
                  <input
                    type="url"
                    value={editingItem.mediaUrl}
                    onChange={(e) => setEditingItem({ ...editingItem, mediaUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Live URL
                  </label>
                  <input
                    type="url"
                    value={editingItem.liveUrl}
                    onChange={(e) => setEditingItem({ ...editingItem, liveUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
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

      {/* Mark Live Modal */}
      {publishPromptItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 size={22} />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Mark Content as Published</h3>
                <p className="text-xs text-slate-500">{publishPromptItem.title}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Paste Live Post URL (Instagram / LinkedIn)
              </label>
              <input
                type="url"
                value={liveUrlInput}
                onChange={(e) => setLiveUrlInput(e.target.value)}
                placeholder="https://instagram.com/p/... or linkedin.com/feed/update/..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPublishPromptItem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePublishConfirm}
                disabled={loading}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition"
              >
                {loading ? 'Updating...' : 'Confirm Published'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Details Drawer */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-600 text-white">
                  {viewingItem.contentType}
                </span>
                <span className="text-xs text-slate-400">• Scheduled for {viewingItem.scheduledFor}</span>
              </div>
              <button onClick={() => setViewingItem(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{viewingItem.title}</h3>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                  <span>Status: <strong>{viewingItem.status}</strong></span>
                  <span>•</span>
                  <span>Channels: <strong>{viewingItem.platform}</strong></span>
                </div>
              </div>

              {/* Caption Section */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Approved Caption</span>
                  <button
                    onClick={() => copyToClipboard(viewingItem.caption)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-white px-2 py-1 rounded-md border border-slate-200 shadow-2xs"
                  >
                    {copiedCaption ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    <span>{copiedCaption ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {viewingItem.caption || 'No caption text provided.'}
                </p>
              </div>

              {/* Live URL & Asset Links */}
              <div className="grid grid-cols-2 gap-3">
                {viewingItem.liveUrl ? (
                  <a
                    href={viewingItem.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 bg-emerald-50 hover:bg-emerald-100 rounded-xl border border-emerald-200 flex items-center justify-between transition"
                  >
                    <div>
                      <p className="text-[10px] font-bold text-emerald-700 uppercase">Live Post</p>
                      <p className="text-xs font-semibold text-emerald-900 mt-0.5 truncate">Open Post</p>
                    </div>
                    <ExternalLink size={14} className="text-emerald-600" />
                  </a>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Live Post</p>
                    <p className="mt-0.5 italic">Not published yet</p>
                  </div>
                )}

                {viewingItem.mediaUrl ? (
                  <a
                    href={viewingItem.mediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 bg-blue-50 hover:bg-blue-100 rounded-xl border border-blue-200 flex items-center justify-between transition"
                  >
                    <div>
                      <p className="text-[10px] font-bold text-blue-700 uppercase">Asset Drive</p>
                      <p className="text-xs font-semibold text-blue-900 mt-0.5 truncate">View Files</p>
                    </div>
                    <ExternalLink size={14} className="text-blue-600" />
                  </a>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Asset</p>
                    <p className="mt-0.5 italic">No link attached</p>
                  </div>
                )}
              </div>

              {/* Checklist / Notes */}
              {viewingItem.notes && (
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Checklist & Notes
                  </p>
                  <p className="text-xs text-slate-700 whitespace-pre-wrap">{viewingItem.notes}</p>
                </div>
              )}

              {/* Footer */}
              <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                <button
                  onClick={() => {
                    setTaskAssignTarget(viewingItem);
                    setViewingItem(null);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition flex items-center gap-1.5 border border-emerald-200"
                >
                  <CheckSquare size={14} />
                  <span>Assign Publishing Task</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingItem(viewingItem);
                      setViewingItem(null);
                    }}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setViewingItem(null)}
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

      {/* Assign Task Modal */}
      {taskAssignTarget && (
        <AssignTaskModal
          isOpen={true}
          onClose={() => setTaskAssignTarget(null)}
          users={users}
          defaultValues={{
            title: `Publishing Task: ${taskAssignTarget.title}`,
            description: `Verify and publish across ${taskAssignTarget.platform}.\nScheduled for: ${taskAssignTarget.scheduledFor}.\n\nCaption preview: ${taskAssignTarget.caption.substring(0, 100)}...`,
            category: 'Publishing',
            priority: 'medium',
            assetLink: taskAssignTarget.mediaUrl,
            dueDate: taskAssignTarget.scheduledFor.split(' ')[0] || '',
          }}
          onSuccess={() => {
            alert('Publishing task assigned to team!');
          }}
        />
      )}
    </div>
  );
}
