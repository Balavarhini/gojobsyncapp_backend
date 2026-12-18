'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MarketingNav from '../components/MarketingNav';
import AssignTaskModal from '../components/AssignTaskModal';
import {
  Palette, Plus, Search, Filter, Calendar, Clock,
  User, Trash2, Edit3, ExternalLink, Check, Eye,
  Sparkles, X, CheckSquare, Layers, Image as ImageIcon,
  ShieldAlert
} from 'lucide-react';
import { addCreative, updateCreative, updateCreativeStatus, deleteCreative, CreativeInput } from './actions';

interface UserItem {
  id: string;
  name: string;
  email: string;
  designation?: string | null;
  role?: string | null;
}

interface RawCreativeItem {
  id: string;
  title: string;
  type: string;
  platform: string;
  status: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

interface ParsedCreative {
  id: string;
  title: string;
  platform: string;
  status: string;
  type: string;
  dimensions: string;
  assetUrl: string;
  brief: string;
  copyText: string;
  assignedTo: string;
  dueDate: string;
  notes: string;
  createdAt: string;
}

function parseCreative(item: RawCreativeItem): ParsedCreative {
  let meta = {
    type: 'Social Poster',
    dimensions: '1080x1350 (4:5)',
    assetUrl: '',
    brief: '',
    copyText: '',
    assignedTo: '',
    dueDate: '',
    notes: '',
  };

  try {
    if (item.type && item.type.startsWith('{')) {
      const parsed = JSON.parse(item.type);
      meta = { ...meta, ...parsed };
    } else if (item.type) {
      meta.type = item.type;
    }
  } catch (e) {}

  return {
    id: item.id,
    title: item.title,
    platform: item.platform || 'Instagram',
    status: item.status || 'Draft',
    type: meta.type || 'Social Poster',
    dimensions: meta.dimensions || '1080x1350 (4:5)',
    assetUrl: meta.assetUrl || '',
    brief: meta.brief || '',
    copyText: meta.copyText || '',
    assignedTo: meta.assignedTo || '',
    dueDate: meta.dueDate || '',
    notes: meta.notes || '',
    createdAt: new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  };
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; border: string }> = {
  Approved: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  'In Review': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  'Revision Requested': { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  'In Design': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  Draft: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' },
};

export default function CreativesClient({
  creatives: initialCreatives,
  users,
  counts,
}: {
  creatives: RawCreativeItem[];
  users: UserItem[];
  counts: any;
}) {
  const router = useRouter();
  const [creatives, setCreatives] = useState<RawCreativeItem[]>(initialCreatives);

  useEffect(() => {
    setCreatives(initialCreatives);
  }, [initialCreatives]);

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCreative, setEditingCreative] = useState<ParsedCreative | null>(null);
  const [viewingCreative, setViewingCreative] = useState<ParsedCreative | null>(null);
  const [taskAssignTarget, setTaskAssignTarget] = useState<ParsedCreative | null>(null);
  const [loading, setLoading] = useState(false);

  // Filter designers and content creators
  const creativeDesigners = useMemo(() => {
    const designers = users.filter((u) => {
      const d = (u.designation || '').toLowerCase();
      const r = (u.role || '').toLowerCase();
      return (
        d.includes('designer') ||
        d.includes('creator') ||
        d.includes('content') ||
        r === 'marketing'
      );
    });

    if (designers.length > 0) return designers;
    return [{ id: 'designer-default', name: 'VIYAN', designation: 'Content Creator', email: 'wviyan37@gmail.com', role: 'marketing' }];
  }, [users]);

  // Form
  const [form, setForm] = useState<CreativeInput>({
    title: '',
    type: 'Social Poster',
    platform: 'Instagram',
    dimensions: '1080x1350 (4:5 Portrait)',
    status: 'In Design',
    assetUrl: '',
    brief: '',
    copyText: '',
    assignedTo: users.find(u => (u.designation || '').toLowerCase().includes('creator'))?.name || 'VIYAN',
    dueDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const parsedCreatives = useMemo(() => creatives.map(parseCreative), [creatives]);

  const filteredCreatives = useMemo(() => {
    return parsedCreatives.filter((c) => {
      const matchSearch =
        searchTerm === '' ||
        c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.copyText.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.brief.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.assignedTo.toLowerCase().includes(searchTerm.toLowerCase());

      const matchType = typeFilter === 'All' || c.type === typeFilter;
      const matchPlatform = platformFilter === 'All' || c.platform === platformFilter;
      const matchStatus = statusFilter === 'All' || c.status === statusFilter;

      return matchSearch && matchType && matchPlatform && matchStatus;
    });
  }, [parsedCreatives, searchTerm, typeFilter, platformFilter, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: parsedCreatives.length,
      approved: parsedCreatives.filter((c) => c.status === 'Approved').length,
      inReviewOrRevision: parsedCreatives.filter((c) => c.status === 'In Review' || c.status === 'Revision Requested').length,
      inDesignOrDraft: parsedCreatives.filter((c) => c.status === 'In Design' || c.status === 'Draft').length,
    };
  }, [parsedCreatives]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setLoading(true);

    try {
      const created = await addCreative(form);

      // Optimistic / immediate update with real DB ID
      const newRaw: RawCreativeItem = {
        id: created?.id || ('temp-' + Date.now()),
        title: form.title,
        platform: form.platform,
        type: JSON.stringify({
          type: form.type,
          dimensions: form.dimensions,
          assetUrl: form.assetUrl,
          brief: form.brief,
          copyText: form.copyText,
          assignedTo: form.assignedTo,
          dueDate: form.dueDate,
          notes: form.notes,
        }),
        status: form.status,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setCreatives((prev) => [newRaw, ...prev.filter((c) => c.id !== newRaw.id)]);

      // Reset
      setForm({
        title: '',
        type: 'Social Poster',
        platform: 'Instagram',
        dimensions: '1080x1350 (4:5 Portrait)',
        status: 'In Design',
        assetUrl: '',
        brief: '',
        copyText: '',
        assignedTo: users[0]?.name || '',
        dueDate: new Date().toISOString().split('T')[0],
        notes: '',
      });
      setShowAddModal(false);
      router.refresh();
    } catch (err) {
      console.error("Error adding creative:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCreative || !editingCreative.title.trim()) return;
    setLoading(true);

    try {
      await updateCreative(editingCreative.id, {
        title: editingCreative.title,
        platform: editingCreative.platform,
        status: editingCreative.status,
        type: editingCreative.type,
        dimensions: editingCreative.dimensions,
        assetUrl: editingCreative.assetUrl,
        brief: editingCreative.brief,
        copyText: editingCreative.copyText,
        assignedTo: editingCreative.assignedTo,
        dueDate: editingCreative.dueDate,
        notes: editingCreative.notes,
      });

      setCreatives((prev) =>
        prev.map((item) => {
          if (item.id === editingCreative.id) {
            return {
              ...item,
              title: editingCreative.title,
              platform: editingCreative.platform,
              status: editingCreative.status,
              type: JSON.stringify({
                type: editingCreative.type,
                dimensions: editingCreative.dimensions,
                assetUrl: editingCreative.assetUrl,
                brief: editingCreative.brief,
                copyText: editingCreative.copyText,
                assignedTo: editingCreative.assignedTo,
                dueDate: editingCreative.dueDate,
                notes: editingCreative.notes,
              }),
            };
          }
          return item;
        })
      );
      setEditingCreative(null);
      router.refresh();
    } catch (err) {
      console.error("Error updating creative:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (creativeId: string, newStatus: string) => {
    setCreatives((prev) =>
      prev.map((item) => (item.id === creativeId ? { ...item, status: newStatus } : item))
    );
    try {
      await updateCreativeStatus(creativeId, newStatus);
      router.refresh();
    } catch (err) {
      console.error("Error updating status:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this creative asset?')) return;
    setCreatives((prev) => prev.filter((c) => c.id !== id));
    if (viewingCreative?.id === id) setViewingCreative(null);
    try {
      await deleteCreative(id);
      router.refresh();
    } catch (err) {
      console.error("Error deleting creative:", err);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Workspace Header Nav */}
      <MarketingNav currentTab="creatives" counts={counts} />

      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Design Creatives & Assets</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">
              Visual Studio
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Design briefs, banners, posters, carousel slides, and creative asset approvals.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm hover:shadow transition"
        >
          <Plus size={18} />
          <span>New Creative</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Creatives</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Palette size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Approved Assets</p>
            <p className="text-2xl font-bold text-emerald-600 mt-0.5">{stats.approved}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Check size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">In Review / Revisions</p>
            <p className="text-2xl font-bold text-amber-600 mt-0.5">{stats.inReviewOrRevision}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Clock size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">In Design / Draft</p>
            <p className="text-2xl font-bold text-blue-600 mt-0.5">{stats.inDesignOrDraft}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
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
            placeholder="Search by creative title, copy text, or designer..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Asset Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="All">All Creative Types</option>
            <option value="Social Poster">Social Poster</option>
            <option value="Story / Status Graphic">Story / Status</option>
            <option value="Ad Banner">Ad Banner</option>
            <option value="Carousel Slide Deck">Carousel Slides</option>
            <option value="YouTube Thumbnail">Thumbnail</option>
            <option value="Event Flyer">Event Flyer</option>
          </select>

          {/* Platform Filter */}
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="All">All Platforms</option>
            <option value="Instagram">Instagram</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Meta Ads">Meta Ads</option>
            <option value="Website">Website</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="All">All Statuses</option>
            <option value="Approved">Approved</option>
            <option value="In Review">In Review</option>
            <option value="Revision Requested">Revision Requested</option>
            <option value="In Design">In Design</option>
            <option value="Draft">Draft</option>
          </select>

          {(searchTerm || typeFilter !== 'All' || platformFilter !== 'All' || statusFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setTypeFilter('All');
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

      {/* Creatives Grid */}
      {filteredCreatives.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
            <Palette size={24} />
          </div>
          <h3 className="text-base font-semibold text-slate-800">No creative assets found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
            {creatives.length === 0
              ? 'Get started by creating your first design brief or creative asset.'
              : 'No assets match your selected filter criteria.'}
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 inline-flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-amber-700 transition"
          >
            <Plus size={16} /> New Creative
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCreatives.map((creative) => {
            const statusStyle = STATUS_CONFIG[creative.status] || STATUS_CONFIG.Draft;

            return (
              <div
                key={creative.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between group overflow-hidden"
              >
                <div className="p-5 space-y-3.5">
                  {/* Top Bar: Type & Status */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      {creative.type}
                    </span>

                    <select
                      value={creative.status}
                      onChange={(e) => handleStatusChange(creative.id, e.target.value)}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border} outline-none cursor-pointer`}
                    >
                      <option value="Draft">Draft</option>
                      <option value="In Design">In Design</option>
                      <option value="In Review">In Review</option>
                      <option value="Revision Requested">Revision Requested</option>
                      <option value="Approved">Approved</option>
                    </select>
                  </div>

                  {/* Title & Specs */}
                  <div>
                    <h3
                      onClick={() => setViewingCreative(creative)}
                      className="font-bold text-base text-slate-900 group-hover:text-amber-700 transition cursor-pointer line-clamp-1"
                    >
                      {creative.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                      <span>{creative.platform}</span>
                      <span>•</span>
                      <span>{creative.dimensions}</span>
                    </div>
                  </div>

                  {/* Brief or Copy snippet */}
                  {creative.copyText ? (
                    <div
                      onClick={() => setViewingCreative(creative)}
                      className="text-xs text-slate-700 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 cursor-pointer"
                    >
                      <span className="font-semibold text-slate-500">Copy: </span>
                      {creative.copyText}
                    </div>
                  ) : creative.brief ? (
                    <div
                      onClick={() => setViewingCreative(creative)}
                      className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 cursor-pointer italic"
                    >
                      <span className="font-semibold text-slate-500 not-italic">Brief: </span>
                      {creative.brief}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No copy text or brief added.</p>
                  )}

                  {/* Designer & Figma Link */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 truncate max-w-[150px]">
                      <User size={13} className="text-slate-400 shrink-0" />
                      <span className="truncate">{creative.assignedTo || 'Unassigned'}</span>
                    </div>

                    {creative.assetUrl && (
                      <a
                        href={creative.assetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-700 hover:text-amber-800 font-semibold flex items-center gap-1 text-xs"
                      >
                        <span>Figma / Canva</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setTaskAssignTarget(creative)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg border border-emerald-200 transition"
                    title="Assign a design or revision task to a teammate"
                  >
                    <CheckSquare size={13} />
                    <span>Assign Task</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setViewingCreative(creative)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition"
                      title="View Details"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      onClick={() => setEditingCreative(creative)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition"
                      title="Edit Creative"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(creative.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="Delete Creative"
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

      {/* Add Creative Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-gradient-to-r from-amber-600 to-orange-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette size={18} />
                <h3 className="font-semibold text-base">Create Design Brief & Asset</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Creative Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Mega Job Fair 2026 - Main Launch Poster"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Asset Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="Social Poster">Social Poster</option>
                    <option value="Story / Status Graphic">Story / Status Graphic</option>
                    <option value="Ad Banner">Ad Banner</option>
                    <option value="Carousel Slide Deck">Carousel Slide Deck</option>
                    <option value="YouTube Thumbnail">YouTube Thumbnail</option>
                    <option value="Event Flyer">Event Flyer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Platform
                  </label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Meta Ads">Meta Ads</option>
                    <option value="Website">Website</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Aspect Ratio / Dimensions
                  </label>
                  <select
                    value={form.dimensions}
                    onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="1080x1350 (4:5 Portrait)">1080x1350 (4:5 Portrait)</option>
                    <option value="1080x1080 (1:1 Square)">1080x1080 (1:1 Square)</option>
                    <option value="1080x1920 (9:16 Story)">1080x1920 (9:16 Story)</option>
                    <option value="1920x1080 (16:9 Banner)">1920x1080 (16:9 Banner)</option>
                    <option value="Custom Dimensions">Custom Dimensions</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="In Design">In Design</option>
                    <option value="In Review">In Review</option>
                    <option value="Revision Requested">Revision Requested</option>
                    <option value="Approved">Approved</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Assigned Designer / Creator
                  </label>
                  <select
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    {creativeDesigners.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({u.designation || 'Creator'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Deadline Date
                  </label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Exact Copy / Text on Graphic
                </label>
                <textarea
                  rows={3}
                  value={form.copyText}
                  onChange={(e) => setForm({ ...form, copyText: e.target.value })}
                  placeholder="Main Headline: MEGA JOB FAIR 2026&#10;Subheading: 100+ Companies • Instant Interviews&#10;CTA: Register Free Now"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Design Brief & Visual Guidelines
                </label>
                <textarea
                  rows={2}
                  value={form.brief}
                  onChange={(e) => setForm({ ...form, brief: e.target.value })}
                  placeholder="Modern tech theme, dark blue & cyan gradient, show college icons, clean typography..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Figma / Canva / Google Drive Asset URL
                </label>
                <input
                  type="url"
                  value={form.assetUrl}
                  onChange={(e) => setForm({ ...form, assetUrl: e.target.value })}
                  placeholder="https://www.figma.com/... or Canva link"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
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
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Save Creative Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Creative Modal */}
      {editingCreative && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 size={18} />
                <h3 className="font-semibold text-base">Edit Creative Asset</h3>
              </div>
              <button onClick={() => setEditingCreative(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Creative Title
                </label>
                <input
                  type="text"
                  required
                  value={editingCreative.title}
                  onChange={(e) => setEditingCreative({ ...editingCreative, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Asset Type
                  </label>
                  <select
                    value={editingCreative.type}
                    onChange={(e) => setEditingCreative({ ...editingCreative, type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="Social Poster">Social Poster</option>
                    <option value="Story / Status Graphic">Story / Status Graphic</option>
                    <option value="Ad Banner">Ad Banner</option>
                    <option value="Carousel Slide Deck">Carousel Slide Deck</option>
                    <option value="YouTube Thumbnail">YouTube Thumbnail</option>
                    <option value="Event Flyer">Event Flyer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Platform
                  </label>
                  <select
                    value={editingCreative.platform}
                    onChange={(e) => setEditingCreative({ ...editingCreative, platform: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Meta Ads">Meta Ads</option>
                    <option value="Website">Website</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Dimensions
                  </label>
                  <input
                    type="text"
                    value={editingCreative.dimensions}
                    onChange={(e) => setEditingCreative({ ...editingCreative, dimensions: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={editingCreative.status}
                    onChange={(e) => setEditingCreative({ ...editingCreative, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="In Design">In Design</option>
                    <option value="In Review">In Review</option>
                    <option value="Revision Requested">Revision Requested</option>
                    <option value="Approved">Approved</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Copy Text on Graphic
                </label>
                <textarea
                  rows={3}
                  value={editingCreative.copyText}
                  onChange={(e) => setEditingCreative({ ...editingCreative, copyText: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Design Brief
                </label>
                <textarea
                  rows={2}
                  value={editingCreative.brief}
                  onChange={(e) => setEditingCreative({ ...editingCreative, brief: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Figma / Canva / Drive Link
                </label>
                <input
                  type="url"
                  value={editingCreative.assetUrl}
                  onChange={(e) => setEditingCreative({ ...editingCreative, assetUrl: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCreative(null)}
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

      {/* View Details Modal */}
      {viewingCreative && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500 text-white">
                  {viewingCreative.type}
                </span>
                <span className="text-xs text-slate-400">• {viewingCreative.dimensions}</span>
              </div>
              <button onClick={() => setViewingCreative(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{viewingCreative.title}</h3>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                  <span>Status: <strong>{viewingCreative.status}</strong></span>
                  <span>•</span>
                  <span>Platform: <strong>{viewingCreative.platform}</strong></span>
                </div>
              </div>

              {/* Graphic Copy text */}
              {viewingCreative.copyText && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-1">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Graphic Text Copy</span>
                  <p className="text-sm text-slate-800 whitespace-pre-wrap font-medium">
                    {viewingCreative.copyText}
                  </p>
                </div>
              )}

              {/* Design Brief */}
              {viewingCreative.brief && (
                <div className="p-3.5 bg-amber-50/50 border border-amber-100 rounded-xl space-y-1">
                  <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Design Brief</span>
                  <p className="text-xs text-slate-700 whitespace-pre-wrap">{viewingCreative.brief}</p>
                </div>
              )}

              {/* Direct Figma/Canva link button */}
              {viewingCreative.assetUrl && (
                <div className="flex items-center justify-between p-3.5 bg-amber-50 border border-amber-200 rounded-xl">
                  <span className="text-xs font-semibold text-amber-900">Design File Ready</span>
                  <a
                    href={viewingCreative.assetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold transition shadow-xs"
                  >
                    <span>Open in Figma / Canva</span>
                    <ExternalLink size={13} />
                  </a>
                </div>
              )}

              {/* Designer & Deadline */}
              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <p className="text-slate-400">Assigned Designer</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{viewingCreative.assignedTo || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-slate-400">Target Due Date</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{viewingCreative.dueDate || 'TBD'}</p>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                <button
                  onClick={() => {
                    setTaskAssignTarget(viewingCreative);
                    setViewingCreative(null);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition flex items-center gap-1.5 border border-emerald-200"
                >
                  <CheckSquare size={14} />
                  <span>Assign Design Task</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingCreative(viewingCreative);
                      setViewingCreative(null);
                    }}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setViewingCreative(null)}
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
            title: `Design Task: ${taskAssignTarget.title}`,
            description: `Design asset (${taskAssignTarget.type}) for ${taskAssignTarget.platform}.\nSpecs: ${taskAssignTarget.dimensions}\n\nCopy: ${taskAssignTarget.copyText.substring(0, 100)}...`,
            category: 'Creatives',
            priority: 'medium',
            assetLink: taskAssignTarget.assetUrl,
            dueDate: taskAssignTarget.dueDate || '',
          }}
          onSuccess={() => {
            alert('Design task assigned to team member!');
          }}
        />
      )}
    </div>
  );
}
