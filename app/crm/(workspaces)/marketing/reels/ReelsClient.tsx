'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MarketingNav from '../components/MarketingNav';
import AssignTaskModal from '../components/AssignTaskModal';
import {
  Video, Plus, Search, Filter, Calendar, Clock,
  User, Trash2, Edit3, ExternalLink, Copy, Check,
  Eye, Music, Sparkles, X, CheckSquare, Play, Film,
  ArrowRight, Flame, Heart
} from 'lucide-react';
import { addReel, updateReel, updateReelStatus, deleteReel, ReelInput } from './actions';

interface UserItem {
  id: string;
  name: string;
  email: string;
  designation?: string | null;
  role?: string | null;
}

interface RawReelItem {
  id: string;
  title: string;
  views: string;
  likes: string;
  duration: string;
  status: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

interface ParsedReel {
  id: string;
  title: string;
  views: string;
  likes: string;
  duration: string;
  status: string;
  platform: string;
  script: string;
  audioTrack: string;
  mediaUrl: string;
  assignedTo: string;
  editor: string;
  scheduledDate: string;
  cta: string;
  notes: string;
  createdAt: string;
}

function parseReel(item: RawReelItem): ParsedReel {
  let meta = {
    duration: '0:30',
    platform: 'Instagram Reels',
    script: '',
    audioTrack: '',
    mediaUrl: '',
    assignedTo: '',
    editor: '',
    scheduledDate: '',
    cta: '',
    notes: '',
  };

  try {
    if (item.duration && item.duration.startsWith('{')) {
      const parsed = JSON.parse(item.duration);
      meta = { ...meta, ...parsed };
    } else if (item.duration) {
      meta.duration = item.duration;
    }
  } catch (e) {}

  return {
    id: item.id,
    title: item.title,
    views: item.views || '0',
    likes: item.likes || '0',
    duration: meta.duration || '0:30',
    status: item.status || 'Ideation',
    platform: meta.platform || 'Instagram Reels',
    script: meta.script || '',
    audioTrack: meta.audioTrack || '',
    mediaUrl: meta.mediaUrl || '',
    assignedTo: meta.assignedTo || '',
    editor: meta.editor || '',
    scheduledDate: meta.scheduledDate || '',
    cta: meta.cta || '',
    notes: meta.notes || '',
    createdAt: new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  };
}

const STATUS_PIPELINE: Record<string, { bg: string; text: string; border: string }> = {
  Ideation: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200' },
  Scripting: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  Shooting: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  Editing: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  'In Review': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  Scheduled: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  Published: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
};

const PLATFORM_STYLES: Record<string, string> = {
  'Instagram Reels': 'bg-gradient-to-r from-purple-600 to-pink-600 text-white',
  'YouTube Shorts': 'bg-red-600 text-white',
  'LinkedIn Video': 'bg-blue-700 text-white',
};

export default function ReelsClient({
  reels: initialReels,
  users,
  counts,
}: {
  reels: RawReelItem[];
  users: UserItem[];
  counts: any;
}) {
  const router = useRouter();
  const [reels, setReels] = useState<RawReelItem[]>(initialReels);

  useEffect(() => {
    setReels(initialReels);
  }, [initialReels]);

  const [searchTerm, setSearchTerm] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingReel, setEditingReel] = useState<ParsedReel | null>(null);
  const [viewingReel, setViewingReel] = useState<ParsedReel | null>(null);
  const [taskAssignTarget, setTaskAssignTarget] = useState<ParsedReel | null>(null);
  const [copiedScript, setCopiedScript] = useState(false);
  const [loading, setLoading] = useState(false);

  // Filter only Content Creators for creator dropdown
  const contentCreators = useMemo(() => {
    const creators = users.filter((u) => {
      const d = (u.designation || '').toLowerCase();
      return d.includes('content creator') || d === 'content creator' || d.includes('creator');
    });

    if (creators.length > 0) return creators;

    const marketingUsers = users.filter((u) => {
      const r = (u.role || '').toLowerCase();
      const d = (u.designation || '').toLowerCase();
      return r === 'marketing' || d.includes('content') || d.includes('social media');
    });

    if (marketingUsers.length > 0) return marketingUsers;

    return [{ id: 'creator-viyan', name: 'VIYAN', designation: 'Content Creator', email: 'wviyan37@gmail.com', role: 'marketing' }];
  }, [users]);

  // Form State
  const [form, setForm] = useState<ReelInput>({
    title: '',
    platform: 'Instagram Reels',
    duration: '0:45',
    status: 'Ideation',
    views: '10K',
    likes: '500',
    script: '',
    audioTrack: '',
    mediaUrl: '',
    assignedTo: users.find(u => (u.designation || '').toLowerCase().includes('content creator'))?.name || 'VIYAN',
    editor: '',
    scheduledDate: '',
    cta: 'Comment "HIRE" for registration link',
    notes: '',
  });

  const parsedReels = useMemo(() => reels.map(parseReel), [reels]);

  const filteredReels = useMemo(() => {
    return parsedReels.filter((r) => {
      const matchSearch =
        searchTerm === '' ||
        r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.script.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.assignedTo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.editor.toLowerCase().includes(searchTerm.toLowerCase());

      const matchPlatform = platformFilter === 'All' || r.platform === platformFilter;
      const matchStatus = statusFilter === 'All' || r.status === statusFilter;

      return matchSearch && matchPlatform && matchStatus;
    });
  }, [parsedReels, searchTerm, platformFilter, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: parsedReels.length,
      published: parsedReels.filter((r) => r.status === 'Published').length,
      inProduction: parsedReels.filter((r) => r.status === 'Shooting' || r.status === 'Editing').length,
      inIdeation: parsedReels.filter((r) => r.status === 'Ideation' || r.status === 'Scripting').length,
    };
  }, [parsedReels]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setLoading(true);

    try {
      const created = await addReel(form);

      // Optimistic / immediate update with real DB ID
      const newRaw: RawReelItem = {
        id: created?.id || ('temp-' + Date.now()),
        title: form.title,
        views: form.views || '0',
        likes: form.likes || '0',
        duration: JSON.stringify({
          duration: form.duration,
          platform: form.platform,
          script: form.script,
          audioTrack: form.audioTrack,
          mediaUrl: form.mediaUrl,
          assignedTo: form.assignedTo,
          editor: form.editor,
          scheduledDate: form.scheduledDate,
          cta: form.cta,
          notes: form.notes,
        }),
        status: form.status,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setReels((prev) => [newRaw, ...prev.filter((r) => r.id !== newRaw.id)]);

      // Reset
      setForm({
        title: '',
        platform: 'Instagram Reels',
        duration: '0:45',
        status: 'Ideation',
        views: '10K',
        likes: '500',
        script: '',
        audioTrack: '',
        mediaUrl: '',
        assignedTo: users[0]?.name || '',
        editor: '',
        scheduledDate: '',
        cta: 'Comment "HIRE" for registration link',
        notes: '',
      });
      setShowAddModal(false);
      router.refresh();
    } catch (err) {
      console.error("Error adding reel:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReel || !editingReel.title.trim()) return;
    setLoading(true);

    try {
      await updateReel(editingReel.id, {
        title: editingReel.title,
        platform: editingReel.platform,
        duration: editingReel.duration,
        status: editingReel.status,
        views: editingReel.views,
        likes: editingReel.likes,
        script: editingReel.script,
        audioTrack: editingReel.audioTrack,
        mediaUrl: editingReel.mediaUrl,
        assignedTo: editingReel.assignedTo,
        editor: editingReel.editor,
        scheduledDate: editingReel.scheduledDate,
        cta: editingReel.cta,
        notes: editingReel.notes,
      });

      setReels((prev) =>
        prev.map((item) => {
          if (item.id === editingReel.id) {
            return {
              ...item,
              title: editingReel.title,
              views: editingReel.views,
              likes: editingReel.likes,
              status: editingReel.status,
              duration: JSON.stringify({
                duration: editingReel.duration,
                platform: editingReel.platform,
                script: editingReel.script,
                audioTrack: editingReel.audioTrack,
                mediaUrl: editingReel.mediaUrl,
                assignedTo: editingReel.assignedTo,
                editor: editingReel.editor,
                scheduledDate: editingReel.scheduledDate,
                cta: editingReel.cta,
                notes: editingReel.notes,
              }),
            };
          }
          return item;
        })
      );
      setEditingReel(null);
      router.refresh();
    } catch (err) {
      console.error("Error updating reel:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (reelId: string, newStatus: string) => {
    setReels((prev) =>
      prev.map((item) => (item.id === reelId ? { ...item, status: newStatus } : item))
    );
    try {
      await updateReelStatus(reelId, newStatus);
      router.refresh();
    } catch (err) {
      console.error("Error updating status:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this reel?')) return;
    setReels((prev) => prev.filter((r) => r.id !== id));
    if (viewingReel?.id === id) setViewingReel(null);
    try {
      await deleteReel(id);
      router.refresh();
    } catch (err) {
      console.error("Error deleting reel:", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Workspace Header Nav */}
      <MarketingNav currentTab="reels" counts={counts} />

      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Reels & Short Videos</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 border border-purple-200">
              Short-form Video Lab
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manage your viral video pipeline from scripting and shooting to editing and publishing.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm hover:shadow transition"
        >
          <Plus size={18} />
          <span>New Reel / Short</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Reels</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
            <Video size={20} />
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
            <p className="text-xs font-medium text-slate-500">In Production</p>
            <p className="text-2xl font-bold text-purple-600 mt-0.5">{stats.inProduction}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
            <Film size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Ideation / Scripting</p>
            <p className="text-2xl font-bold text-indigo-600 mt-0.5">{stats.inIdeation}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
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
            placeholder="Search by hook title, script, creator, or editor..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Platform Filter */}
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="All">All Platforms</option>
            <option value="Instagram Reels">Instagram Reels</option>
            <option value="YouTube Shorts">YouTube Shorts</option>
            <option value="LinkedIn Video">LinkedIn Video</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="All">All Pipeline Stages</option>
            <option value="Ideation">Ideation</option>
            <option value="Scripting">Scripting</option>
            <option value="Shooting">Shooting</option>
            <option value="Editing">Editing</option>
            <option value="In Review">In Review</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Published">Published</option>
          </select>

          {(searchTerm || platformFilter !== 'All' || statusFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchTerm('');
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

      {/* Reels Grid */}
      {filteredReels.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-3">
            <Video size={24} />
          </div>
          <h3 className="text-base font-semibold text-slate-800">No reels found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
            {reels.length === 0
              ? 'Get started by drafting your first short video concept.'
              : 'No reels match your selected search or filter criteria.'}
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 inline-flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-purple-700 transition"
          >
            <Plus size={16} /> New Reel
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredReels.map((reel) => {
            const statusStyle = STATUS_PIPELINE[reel.status] || STATUS_PIPELINE.Ideation;
            const platformBadge = PLATFORM_STYLES[reel.platform] || 'bg-slate-800 text-white';

            return (
              <div
                key={reel.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between group overflow-hidden"
              >
                <div className="p-5 space-y-3.5">
                  {/* Top: Platform & Pipeline Status */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${platformBadge}`}>
                      {reel.platform}
                    </span>

                    <select
                      value={reel.status}
                      onChange={(e) => handleStatusChange(reel.id, e.target.value)}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border} outline-none cursor-pointer`}
                    >
                      <option value="Ideation">Ideation</option>
                      <option value="Scripting">Scripting</option>
                      <option value="Shooting">Shooting</option>
                      <option value="Editing">Editing</option>
                      <option value="In Review">In Review</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Published">Published</option>
                    </select>
                  </div>

                  {/* Title / Hook */}
                  <div>
                    <h3
                      onClick={() => setViewingReel(reel)}
                      className="font-bold text-base text-slate-900 group-hover:text-purple-600 transition cursor-pointer line-clamp-2"
                    >
                      {reel.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-1.5">
                      <span className="flex items-center gap-1 font-semibold text-slate-600">
                        <Clock size={12} />
                        {reel.duration}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Flame size={12} className="text-orange-500" />
                        {reel.views} views
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Heart size={12} className="text-rose-500" />
                        {reel.likes}
                      </span>
                    </div>
                  </div>

                  {/* Script preview */}
                  {reel.script ? (
                    <div
                      onClick={() => setViewingReel(reel)}
                      className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 cursor-pointer"
                    >
                      <span className="font-semibold text-purple-700">Script: </span>
                      {reel.script}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No script written yet.</p>
                  )}

                  {/* Audio Track & CTA */}
                  {reel.audioTrack && (
                    <div className="flex items-center gap-1.5 text-xs text-purple-700 font-medium truncate">
                      <Music size={13} className="shrink-0 text-purple-500" />
                      <span className="truncate">{reel.audioTrack}</span>
                    </div>
                  )}

                  {/* Creator & Editor info */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-2 truncate max-w-[170px]">
                      <span className="truncate">
                        <strong>Creator:</strong> {reel.assignedTo || 'Unassigned'}
                      </span>
                      {reel.editor && (
                        <span className="truncate text-slate-400">
                          | <strong>Editor:</strong> {reel.editor}
                        </span>
                      )}
                    </div>

                    {reel.mediaUrl && (
                      <a
                        href={reel.mediaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-purple-600 hover:text-purple-700 font-semibold flex items-center gap-1 text-xs"
                      >
                        <span>Footage</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setTaskAssignTarget(reel)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg border border-emerald-200 transition"
                    title="Assign a video shooting or editing task"
                  >
                    <CheckSquare size={13} />
                    <span>Assign Task</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setViewingReel(reel)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition"
                      title="View Details"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      onClick={() => setEditingReel(reel)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition"
                      title="Edit Reel"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(reel.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="Delete Reel"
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

      {/* Add Reel Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video size={18} />
                <h3 className="font-semibold text-base">Create New Reel / Short Video</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Reel Hook / Catchy Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Stop applying like this! 3 Mistakes Freshers make"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Platform
                  </label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="Instagram Reels">Instagram Reels</option>
                    <option value="YouTube Shorts">YouTube Shorts</option>
                    <option value="LinkedIn Video">LinkedIn Video</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Duration
                  </label>
                  <select
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="0:15">0:15</option>
                    <option value="0:30">0:30</option>
                    <option value="0:45">0:45</option>
                    <option value="0:60">0:60</option>
                    <option value="1:30">1:30</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Pipeline Stage
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="Ideation">Ideation</option>
                    <option value="Scripting">Scripting</option>
                    <option value="Shooting">Shooting</option>
                    <option value="Editing">Editing</option>
                    <option value="In Review">In Review</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Published">Published</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Assigned Creator (Shooting)
                  </label>
                  <select
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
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
                    Assigned Video Editor
                  </label>
                  <select
                    value={form.editor}
                    onChange={(e) => setForm({ ...form, editor: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({u.designation || u.role || 'Member'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Concept Script & Talking Points
                </label>
                <textarea
                  rows={4}
                  value={form.script}
                  onChange={(e) => setForm({ ...form, script: e.target.value })}
                  placeholder="Hook: Say 'Are you still sending resumes blindly?'&#10;Body point 1: ...&#10;Body point 2: ...&#10;CTA: Comment LINK"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Trending Audio / Music
                  </label>
                  <input
                    type="text"
                    value={form.audioTrack}
                    onChange={(e) => setForm({ ...form, audioTrack: e.target.value })}
                    placeholder="e.g. Trending Beats #4 or Audio Link"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Call To Action (CTA)
                  </label>
                  <input
                    type="text"
                    value={form.cta}
                    onChange={(e) => setForm({ ...form, cta: e.target.value })}
                    placeholder='e.g. Comment "JOBS" for direct link'
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Raw Footage / Drive Link
                  </label>
                  <input
                    type="url"
                    value={form.mediaUrl}
                    onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
                    placeholder="https://drive.google.com/..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Target Release Date
                  </label>
                  <input
                    type="date"
                    value={form.scheduledDate}
                    onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Target Views Goal
                  </label>
                  <input
                    type="text"
                    value={form.views}
                    onChange={(e) => setForm({ ...form, views: e.target.value })}
                    placeholder="e.g. 25K"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Target Likes Goal
                  </label>
                  <input
                    type="text"
                    value={form.likes}
                    onChange={(e) => setForm({ ...form, likes: e.target.value })}
                    placeholder="e.g. 1.2K"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Production & Editing Guidelines
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="e.g. Fast jump cuts, bold yellow subtitles, sound effect on each tip..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none resize-none"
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
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create Reel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Reel Modal */}
      {editingReel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 size={18} />
                <h3 className="font-semibold text-base">Edit Reel Details</h3>
              </div>
              <button onClick={() => setEditingReel(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Reel Hook Title
                </label>
                <input
                  type="text"
                  required
                  value={editingReel.title}
                  onChange={(e) => setEditingReel({ ...editingReel, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Platform
                  </label>
                  <select
                    value={editingReel.platform}
                    onChange={(e) => setEditingReel({ ...editingReel, platform: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="Instagram Reels">Instagram Reels</option>
                    <option value="YouTube Shorts">YouTube Shorts</option>
                    <option value="LinkedIn Video">LinkedIn Video</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={editingReel.duration}
                    onChange={(e) => setEditingReel({ ...editingReel, duration: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={editingReel.status}
                    onChange={(e) => setEditingReel({ ...editingReel, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    <option value="Ideation">Ideation</option>
                    <option value="Scripting">Scripting</option>
                    <option value="Shooting">Shooting</option>
                    <option value="Editing">Editing</option>
                    <option value="In Review">In Review</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Published">Published</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Assigned Content Creator
                  </label>
                  <select
                    value={editingReel.assignedTo}
                    onChange={(e) => setEditingReel({ ...editingReel, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  >
                    {contentCreators.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({u.designation || 'Content Creator'})
                      </option>
                    ))}
                    {editingReel.assignedTo && !contentCreators.some((c) => c.name === editingReel.assignedTo) && (
                      <option value={editingReel.assignedTo}>{editingReel.assignedTo}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Editor
                  </label>
                  <input
                    type="text"
                    value={editingReel.editor}
                    onChange={(e) => setEditingReel({ ...editingReel, editor: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Script
                </label>
                <textarea
                  rows={4}
                  value={editingReel.script}
                  onChange={(e) => setEditingReel({ ...editingReel, script: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Raw Footage Link
                </label>
                <input
                  type="url"
                  value={editingReel.mediaUrl}
                  onChange={(e) => setEditingReel({ ...editingReel, mediaUrl: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingReel(null)}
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
      {viewingReel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${PLATFORM_STYLES[viewingReel.platform] || 'bg-slate-700'}`}>
                  {viewingReel.platform}
                </span>
                <span className="text-xs text-slate-400">• {viewingReel.duration}</span>
              </div>
              <button onClick={() => setViewingReel(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{viewingReel.title}</h3>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                  <span>Stage: <strong>{viewingReel.status}</strong></span>
                  <span>•</span>
                  <span>Goal: <strong>{viewingReel.views} views</strong></span>
                </div>
              </div>

              {/* Script Section */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Full Script / Concept</span>
                  <button
                    onClick={() => copyToClipboard(viewingReel.script)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600 hover:text-purple-700 bg-white px-2 py-1 rounded-md border border-slate-200 shadow-2xs"
                  >
                    {copiedScript ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    <span>{copiedScript ? 'Copied!' : 'Copy Script'}</span>
                  </button>
                </div>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {viewingReel.script || 'No script written yet.'}
                </p>
                {viewingReel.cta && (
                  <div className="pt-2 border-t border-slate-200 text-xs font-semibold text-purple-700">
                    Call To Action: {viewingReel.cta}
                  </div>
                )}
              </div>

              {/* Audio & Footage */}
              <div className="grid grid-cols-2 gap-3">
                {viewingReel.audioTrack && (
                  <div className="p-3 bg-purple-50 rounded-xl border border-purple-100">
                    <p className="text-[10px] font-bold text-purple-600 uppercase">Trending Audio</p>
                    <p className="text-xs font-semibold text-purple-900 mt-0.5 truncate">{viewingReel.audioTrack}</p>
                  </div>
                )}

                {viewingReel.mediaUrl && (
                  <a
                    href={viewingReel.mediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-between transition"
                  >
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Drive Footage</p>
                      <p className="text-xs font-semibold text-slate-800 mt-0.5">Open Clips</p>
                    </div>
                    <ExternalLink size={14} className="text-slate-400" />
                  </a>
                )}
              </div>

              {/* Roles */}
              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <p className="text-slate-400">Creator (Presenter)</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{viewingReel.assignedTo || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-slate-400">Video Editor</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{viewingReel.editor || 'Unassigned'}</p>
                </div>
              </div>

              {/* Notes */}
              {viewingReel.notes && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Production Guidelines</p>
                  <p className="text-xs text-slate-700">{viewingReel.notes}</p>
                </div>
              )}

              {/* Footer */}
              <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                <button
                  onClick={() => {
                    setTaskAssignTarget(viewingReel);
                    setViewingReel(null);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition flex items-center gap-1.5 border border-emerald-200"
                >
                  <CheckSquare size={14} />
                  <span>Assign Video Task</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingReel(viewingReel);
                      setViewingReel(null);
                    }}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setViewingReel(null)}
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
            title: `Reel Task: ${taskAssignTarget.title}`,
            description: `Production stage: ${taskAssignTarget.status} on ${taskAssignTarget.platform}.\n\nScript outline:\n${taskAssignTarget.script.substring(0, 150)}...`,
            category: 'Reels',
            priority: 'medium',
            assetLink: taskAssignTarget.mediaUrl,
            dueDate: taskAssignTarget.scheduledDate || '',
          }}
          onSuccess={() => {
            alert('Video production task assigned to team!');
          }}
        />
      )}
    </div>
  );
}
