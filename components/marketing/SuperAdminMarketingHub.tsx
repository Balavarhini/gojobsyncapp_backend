'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Megaphone, Search, Filter, Plus, Calendar, Clock,
  Eye, Heart, Video, Image as ImageIcon, FileText, CheckCircle2,
  Clock3, AlertCircle, ArrowUpRight, TrendingUp, DollarSign,
  Share2, Edit2, Trash2, User, Layers, RefreshCw, BarChart2,
  PlayCircle, PauseCircle, CheckCircle, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';

export interface SuperAdminMarketingHubProps {
  initialPosts: any[];
  initialCreatives: any[];
  initialReels: any[];
  initialPublishing: any[];
  initialCampaigns: any[];
  initialTasks: any[];
  users: any[];
}

export default function SuperAdminMarketingHub({
  initialPosts = [],
  initialCreatives = [],
  initialReels = [],
  initialPublishing = [],
  initialCampaigns = [],
  initialTasks = [],
  users = [],
}: SuperAdminMarketingHubProps) {
  const [activeTab, setActiveTab] = useState<
    'all' | 'posts' | 'creatives' | 'reels' | 'publishing' | 'campaigns' | 'tasks'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Campaigns State
  const [campaigns, setCampaigns] = useState<any[]>(initialCampaigns);
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [isSavingCampaign, setIsSavingCampaign] = useState(false);
  const [campaignFormData, setCampaignFormData] = useState<any>({
    name: '',
    platform: 'Facebook',
    budget: 0,
    status: 'Active',
    spent: 0,
    leads: 0,
    clicks: 0,
    impressions: 0,
  });

  // User Map for quick lookup
  const userMap = useMemo(() => {
    const map = new Map<string, any>();
    users.forEach(u => {
      map.set(u.id, u);
      if (u.name) map.set(u.name.toLowerCase(), u);
    });
    return map;
  }, [users]);

  // Parse helper for posts
  const parsedPosts = useMemo(() => {
    return initialPosts.map(p => {
      let meta: any = { type: 'Post', caption: '', assignedTo: '', mediaUrl: '' };
      try {
        if (p.type && p.type.startsWith('{')) {
          meta = { ...meta, ...JSON.parse(p.type) };
        } else if (p.type) {
          meta.type = p.type;
        }
      } catch {}
      return {
        ...p,
        itemType: 'post',
        parsedType: meta.type || 'Single Graphic',
        caption: meta.caption,
        assignedTo: meta.assignedTo,
        mediaUrl: meta.mediaUrl,
      };
    });
  }, [initialPosts]);

  // Parse helper for creatives
  const parsedCreatives = useMemo(() => {
    return initialCreatives.map(c => {
      let meta: any = { type: 'Social Poster', assignedTo: '', dueDate: '', dimensions: '' };
      try {
        if (c.type && c.type.startsWith('{')) {
          meta = { ...meta, ...JSON.parse(c.type) };
        } else if (c.type) {
          meta.type = c.type;
        }
      } catch {}
      return {
        ...c,
        itemType: 'creative',
        parsedType: meta.type || 'Poster',
        assignedTo: meta.assignedTo,
        dueDate: meta.dueDate,
        dimensions: meta.dimensions,
      };
    });
  }, [initialCreatives]);

  // Reels
  const parsedReels = useMemo(() => {
    return initialReels.map(r => ({
      ...r,
      itemType: 'reel',
      platform: 'Instagram / YouTube',
    }));
  }, [initialCreatives]);

  // Publishing Queue
  const parsedPublishing = useMemo(() => {
    return initialPublishing.map(q => ({
      ...q,
      itemType: 'publishing',
    }));
  }, [initialPublishing]);

  // Unified activity stream
  const allActivities = useMemo(() => {
    const combined: any[] = [];
    parsedPosts.forEach(p => combined.push({ ...p, kind: 'Post', displayDate: p.date || p.createdAt }));
    parsedCreatives.forEach(c => combined.push({ ...c, kind: 'Creative', displayDate: c.dueDate || c.createdAt }));
    parsedReels.forEach(r => combined.push({ ...r, kind: 'Reel', displayDate: r.createdAt }));
    parsedPublishing.forEach(q => combined.push({ ...q, kind: 'Queue', displayDate: q.scheduledFor || q.createdAt }));
    initialTasks.forEach(t => combined.push({ ...t, kind: 'Task', displayDate: t.dueDate || t.createdAt }));

    return combined.sort((a, b) => new Date(b.displayDate || b.createdAt).getTime() - new Date(a.displayDate || a.createdAt).getTime());
  }, [parsedPosts, parsedCreatives, parsedReels, parsedPublishing, initialTasks]);

  // Filtered Activities
  const filteredActivities = useMemo(() => {
    return allActivities.filter(item => {
      // Tab filter
      if (activeTab === 'posts' && item.kind !== 'Post') return false;
      if (activeTab === 'creatives' && item.kind !== 'Creative') return false;
      if (activeTab === 'reels' && item.kind !== 'Reel') return false;
      if (activeTab === 'publishing' && item.kind !== 'Queue') return false;
      if (activeTab === 'campaigns' && item.kind !== 'Campaign') return false;
      if (activeTab === 'tasks' && item.kind !== 'Task') return false;

      // Platform filter
      if (selectedPlatform !== 'all') {
        const itemPlat = (item.platform || '').toLowerCase();
        if (!itemPlat.includes(selectedPlatform.toLowerCase())) return false;
      }

      // Status filter
      if (selectedStatus !== 'all') {
        const itemStatus = (item.status || '').toLowerCase();
        if (!itemStatus.includes(selectedStatus.toLowerCase())) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = (item.title || item.name || '').toLowerCase().includes(q);
        const platMatch = (item.platform || '').toLowerCase().includes(q);
        const assignedMatch = (item.assignedTo || item.assignee?.name || '').toLowerCase().includes(q);
        const captionMatch = (item.caption || '').toLowerCase().includes(q);
        if (!titleMatch && !platMatch && !assignedMatch && !captionMatch) return false;
      }

      return true;
    });
  }, [allActivities, activeTab, selectedPlatform, selectedStatus, searchQuery]);

  // Campaign Totals
  const campaignTotals = useMemo(() => {
    return campaigns.reduce(
      (acc, c) => ({
        budget: acc.budget + (Number(c.budget) || 0),
        spent: acc.spent + (Number(c.spent) || 0),
        leads: acc.leads + (Number(c.leads) || 0),
        clicks: acc.clicks + (Number(c.clicks) || 0),
      }),
      { budget: 0, spent: 0, leads: 0, clicks: 0 }
    );
  }, [campaigns]);

  // Campaign Handlers
  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCampaign(true);
    try {
      const method = campaignFormData.id ? 'PUT' : 'POST';
      const res = await fetch('/api/marketing/campaigns', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(campaignFormData),
      });

      if (res.ok) {
        const saved = await res.json();
        toast.success(campaignFormData.id ? 'Campaign updated' : 'Campaign created successfully');
        if (campaignFormData.id) {
          setCampaigns(prev => prev.map(c => (c.id === saved.id ? saved : c)));
        } else {
          setCampaigns(prev => [saved, ...prev]);
        }
        setIsCampaignModalOpen(false);
      } else {
        toast.error('Failed to save campaign');
      }
    } catch {
      toast.error('Network error saving campaign');
    } finally {
      setIsSavingCampaign(false);
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    if (!confirm('Are you sure you want to delete this campaign?')) return;
    try {
      const res = await fetch(`/api/marketing/campaigns?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Campaign deleted');
        setCampaigns(prev => prev.filter(c => c.id !== id));
      } else {
        toast.error('Failed to delete campaign');
      }
    } catch {
      toast.error('Error deleting campaign');
    }
  };

  const getPlatformBadge = (platform?: string) => {
    const p = (platform || '').toLowerCase();
    if (p.includes('linkedin')) return <span className="bg-[#0077b5]/10 text-[#0077b5] border border-[#0077b5]/30 px-2 py-0.5 rounded text-[11px] font-bold">LinkedIn</span>;
    if (p.includes('instagram')) return <span className="bg-pink-500/10 text-pink-600 border border-pink-500/30 px-2 py-0.5 rounded text-[11px] font-bold">Instagram</span>;
    if (p.includes('facebook')) return <span className="bg-blue-600/10 text-blue-700 border border-blue-600/30 px-2 py-0.5 rounded text-[11px] font-bold">Facebook</span>;
    if (p.includes('youtube')) return <span className="bg-red-600/10 text-red-600 border border-red-600/30 px-2 py-0.5 rounded text-[11px] font-bold">YouTube</span>;
    if (p.includes('twitter') || p.includes('x')) return <span className="bg-slate-800/10 text-slate-800 border border-slate-400/30 px-2 py-0.5 rounded text-[11px] font-bold">X (Twitter)</span>;
    return <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-bold capitalize">{platform || 'Omnichannel'}</span>;
  };

  const getStatusBadge = (status?: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('published') || s.includes('done') || s.includes('completed') || s.includes('active')) {
      return (
        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2 py-0.5 rounded-full text-[11px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          {status}
        </span>
      );
    }
    if (s.includes('scheduled') || s.includes('in progress') || s.includes('review')) {
      return (
        <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200/80 px-2 py-0.5 rounded-full text-[11px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
          {status}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200/80 px-2 py-0.5 rounded-full text-[11px] font-bold">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
        {status || 'Draft'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Fast Actions */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl border border-white/10 shadow-lg relative overflow-hidden flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-full">
              CRM Live Sync
            </span>
            <span className="text-xs text-slate-300 font-semibold">Marketing Operations Command</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2">
            Marketing Department Team Work &amp; Campaigns
          </h2>
          <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Real-time feed of posts, creatives, video reels, publishing schedules, and ad campaigns created by marketing employees in the CRM.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => {
              setCampaignFormData({
                name: '',
                platform: 'Instagram',
                budget: 15000,
                status: 'Active',
                spent: 0,
                leads: 0,
                clicks: 0,
                impressions: 0,
              });
              setIsCampaignModalOpen(true);
            }}
            className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5"
          >
            <Plus size={16} /> New Campaign
          </button>
          <Link
            href="/crm/marketing/posts"
            target="_blank"
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition-all flex items-center gap-1.5"
          >
            <span>Open CRM Marketing Hub</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1 hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Posts</span>
            <FileText size={16} className="text-blue-500" />
          </div>
          <p className="text-2xl font-black text-slate-900">{parsedPosts.length}</p>
          <p className="text-[10px] text-slate-400">Social content items</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1 hover:border-purple-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Creatives</span>
            <ImageIcon size={16} className="text-purple-500" />
          </div>
          <p className="text-2xl font-black text-slate-900">{parsedCreatives.length}</p>
          <p className="text-[10px] text-slate-400">Graphics &amp; Banners</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1 hover:border-pink-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Reels &amp; Video</span>
            <Video size={16} className="text-pink-500" />
          </div>
          <p className="text-2xl font-black text-slate-900">{parsedReels.length}</p>
          <p className="text-[10px] text-slate-400">Video reels produced</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1 hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Publishing</span>
            <Clock3 size={16} className="text-amber-500" />
          </div>
          <p className="text-2xl font-black text-slate-900">{parsedPublishing.length}</p>
          <p className="text-[10px] text-slate-400">Queued for release</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1 hover:border-orange-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Campaigns</span>
            <Megaphone size={16} className="text-orange-500" />
          </div>
          <p className="text-2xl font-black text-slate-900">{campaigns.length}</p>
          <p className="text-[10px] text-slate-400">Ad &amp; Organic runs</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1 hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Ad Budget</span>
            <DollarSign size={16} className="text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-slate-900">₹{(campaignTotals.budget / 1000).toFixed(0)}k</p>
          <p className="text-[10px] text-slate-400">₹{(campaignTotals.spent / 1000).toFixed(1)}k spent</p>
        </div>
      </div>

      {/* Main Content Workspace Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {/* Navigation Tabs Header */}
        <div className="border-b border-slate-200/80 bg-slate-50/70 p-3 sm:px-6 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'all'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Layers size={14} />
              <span>All Work Streams</span>
              <span className="text-[10px] opacity-80 bg-black/20 px-1.5 py-0.2 rounded-full">
                {allActivities.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('posts')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'posts'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <FileText size={14} />
              <span>Posts</span>
              <span className="text-[10px] opacity-80 bg-black/20 px-1.5 py-0.2 rounded-full">
                {parsedPosts.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('creatives')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'creatives'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <ImageIcon size={14} />
              <span>Creatives</span>
              <span className="text-[10px] opacity-80 bg-black/20 px-1.5 py-0.2 rounded-full">
                {parsedCreatives.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('reels')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'reels'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Video size={14} />
              <span>Reels</span>
              <span className="text-[10px] opacity-80 bg-black/20 px-1.5 py-0.2 rounded-full">
                {parsedReels.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('publishing')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'publishing'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Clock3 size={14} />
              <span>Publishing Queue</span>
              <span className="text-[10px] opacity-80 bg-black/20 px-1.5 py-0.2 rounded-full">
                {parsedPublishing.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('campaigns')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'campaigns'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Megaphone size={14} />
              <span>Campaigns</span>
              <span className="text-[10px] opacity-80 bg-black/20 px-1.5 py-0.2 rounded-full">
                {campaigns.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('tasks')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'tasks'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <CheckCircle2 size={14} />
              <span>Tasks</span>
              <span className="text-[10px] opacity-80 bg-black/20 px-1.5 py-0.2 rounded-full">
                {initialTasks.length}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
            <span>Showing:</span>
            <span className="font-bold text-slate-800">{filteredActivities.length} items</span>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="p-4 border-b border-slate-100 bg-white flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by title, platform, assignee..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto overflow-x-auto">
            <select
              value={selectedPlatform}
              onChange={e => setSelectedPlatform(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none"
            >
              <option value="all">All Platforms</option>
              <option value="linkedin">LinkedIn</option>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="youtube">YouTube</option>
              <option value="twitter">X (Twitter)</option>
            </select>

            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published / Active</option>
              <option value="scheduled">Scheduled / In Progress</option>
              <option value="draft">Draft / Planned</option>
            </select>
          </div>
        </div>

        {/* TAB: CAMPAIGNS MANAGER */}
        {activeTab === 'campaigns' ? (
          <div className="p-4 sm:p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Active Paid &amp; Social Campaigns</h3>
                <p className="text-xs text-slate-500">Monitor budget spend, generated leads, and CTR.</p>
              </div>
              <button
                onClick={() => {
                  setCampaignFormData({
                    name: '',
                    platform: 'Facebook',
                    budget: 15000,
                    status: 'Active',
                    spent: 0,
                    leads: 0,
                    clicks: 0,
                    impressions: 0,
                  });
                  setIsCampaignModalOpen(true);
                }}
                className="px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5"
              >
                <Plus size={15} /> Add Campaign
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {campaigns.map(camp => (
                <div key={camp.id} className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4.5 space-y-3 hover:shadow-md hover:border-orange-200 transition-all">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 text-sm truncate">{camp.name}</h4>
                      <div className="mt-1 flex items-center gap-1.5">
                        {getPlatformBadge(camp.platform)}
                        {getStatusBadge(camp.status)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setCampaignFormData(camp);
                          setIsCampaignModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-blue-600 rounded transition-colors"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteCampaign(camp.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-200/60">
                    <div className="bg-white p-2 rounded-lg border border-slate-100">
                      <span className="text-slate-400 text-[10px] block">Budget</span>
                      <span className="font-black text-slate-800">₹{(Number(camp.budget) || 0).toLocaleString()}</span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-100">
                      <span className="text-slate-400 text-[10px] block">Spent</span>
                      <span className="font-black text-slate-800">₹{(Number(camp.spent) || 0).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                    <span>Leads: <strong className="text-slate-900">{camp.leads || 0}</strong></span>
                    <span>Clicks: <strong className="text-slate-900">{camp.clicks || 0}</strong></span>
                    <span>Impressions: <strong className="text-slate-900">{camp.impressions || 0}</strong></span>
                  </div>
                </div>
              ))}

              {campaigns.length === 0 && (
                <div className="col-span-full py-12 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                  <Megaphone className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-bold text-slate-800">No campaigns found</p>
                  <p className="text-xs text-slate-500 mt-0.5">Click &quot;New Campaign&quot; above to create the first marketing campaign.</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* UNIFIED & FILTERED ACTIVITY FEED */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                  <th className="px-6 py-3.5">Type &amp; Title</th>
                  <th className="px-6 py-3.5">Platform</th>
                  <th className="px-6 py-3.5">Assigned / Creator</th>
                  <th className="px-6 py-3.5">Date / Deadline</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Quick Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredActivities.map((item, idx) => {
                  const assignedName = item.assignedTo || item.assignee?.name || item.creator?.name || 'Marketing Team';
                  return (
                    <tr key={item.id || idx} className="hover:bg-slate-50/70 transition-colors">
                      {/* Title & Kind */}
                      <td className="px-6 py-3.5 max-w-xs">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            item.kind === 'Post' ? 'bg-blue-100 text-blue-600' :
                            item.kind === 'Creative' ? 'bg-purple-100 text-purple-600' :
                            item.kind === 'Reel' ? 'bg-pink-100 text-pink-600' :
                            item.kind === 'Queue' ? 'bg-amber-100 text-amber-600' :
                            'bg-emerald-100 text-emerald-600'
                          }`}>
                            {item.kind === 'Post' && <FileText size={14} />}
                            {item.kind === 'Creative' && <ImageIcon size={14} />}
                            {item.kind === 'Reel' && <Video size={14} />}
                            {item.kind === 'Queue' && <Clock3 size={14} />}
                            {item.kind === 'Task' && <CheckCircle2 size={14} />}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{item.title || item.name || 'Untitled Content'}</p>
                            <span className="text-[10px] text-slate-400 capitalize">
                              {item.parsedType || item.kind}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Platform */}
                      <td className="px-6 py-3.5">
                        {getPlatformBadge(item.platform)}
                      </td>

                      {/* Assigned Employee */}
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-1.5 font-medium text-slate-700">
                          <User size={13} className="text-slate-400 shrink-0" />
                          <span className="truncate max-w-[130px]">{assignedName}</span>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="px-6 py-3.5 text-slate-600">
                        {item.displayDate ? (
                          <div className="flex items-center gap-1 font-mono text-[11px]">
                            <Calendar size={12} className="text-slate-400" />
                            <span>{new Date(item.displayDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-6 py-3.5">
                        {getStatusBadge(item.status)}
                      </td>

                      {/* Quick Link to CRM */}
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          href={
                            item.kind === 'Post' ? '/crm/marketing/posts' :
                            item.kind === 'Creative' ? '/crm/marketing/creatives' :
                            item.kind === 'Reel' ? '/crm/marketing/reels' :
                            item.kind === 'Queue' ? '/crm/marketing/publishing' :
                            '/crm/marketing/team-tasks'
                          }
                          target="_blank"
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-semibold text-[11px] hover:underline"
                        >
                          <span>View in CRM</span>
                          <ArrowUpRight size={12} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}

                {filteredActivities.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                      <Layers className="mx-auto h-7 w-7 text-slate-300 mb-1" />
                      <p className="font-bold text-slate-700">No marketing activity found matching your filters</p>
                      <p className="text-xs text-slate-400 mt-0.5">Try clearing the search query or switching tabs.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT CAMPAIGN MODAL */}
      {isCampaignModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Megaphone size={16} className="text-orange-600" />
                {campaignFormData.id ? 'Edit Marketing Campaign' : 'Create New Campaign'}
              </h3>
              <button
                onClick={() => setIsCampaignModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCampaign} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Campaign Name *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Q4 Recruitment Drive, Freshers Mega Ad"
                  value={campaignFormData.name}
                  onChange={e => setCampaignFormData({ ...campaignFormData, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Platform *</label>
                  <select
                    value={campaignFormData.platform}
                    onChange={e => setCampaignFormData({ ...campaignFormData, platform: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium outline-none"
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="Facebook">Facebook</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="YouTube">YouTube</option>
                    <option value="Google Ads">Google Ads</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={campaignFormData.status}
                    onChange={e => setCampaignFormData({ ...campaignFormData, status: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Paused">Paused</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Budget (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    value={campaignFormData.budget}
                    onChange={e => setCampaignFormData({ ...campaignFormData, budget: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium outline-none focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount Spent (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={campaignFormData.spent || 0}
                    onChange={e => setCampaignFormData({ ...campaignFormData, spent: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium outline-none focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Leads</label>
                  <input
                    type="number"
                    min="0"
                    value={campaignFormData.leads || 0}
                    onChange={e => setCampaignFormData({ ...campaignFormData, leads: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Clicks</label>
                  <input
                    type="number"
                    min="0"
                    value={campaignFormData.clicks || 0}
                    onChange={e => setCampaignFormData({ ...campaignFormData, clicks: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Impressions</label>
                  <input
                    type="number"
                    min="0"
                    value={campaignFormData.impressions || 0}
                    onChange={e => setCampaignFormData({ ...campaignFormData, impressions: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCampaignModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCampaign}
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold transition-all shadow-sm flex items-center gap-1"
                >
                  {isSavingCampaign ? 'Saving...' : campaignFormData.id ? 'Save Changes' : 'Create Campaign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

