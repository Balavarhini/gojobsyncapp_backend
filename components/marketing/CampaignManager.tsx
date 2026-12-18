'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Megaphone, Loader2, PlayCircle, PauseCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

type Campaign = {
  id: string;
  name: string;
  platform: string;
  status: string;
  budget: number;
  spent: number;
  leads: number;
  clicks: number;
  impressions: number;
  startDate: string;
};

export default function CampaignManager() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState<Partial<Campaign>>({
    name: '', platform: 'Facebook', budget: 0, status: 'Active'
  });

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const res = await fetch('/api/marketing/campaigns');
      if (res.ok) {
        setCampaigns(await res.json());
      }
    } catch (error) {
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      const method = formData.id ? 'PUT' : 'POST';
      const res = await fetch('/api/marketing/campaigns', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        toast.success(formData.id ? 'Campaign updated' : 'Campaign created');
        fetchCampaigns();
        setIsModalOpen(false);
      } else {
        toast.error('Failed to save campaign');
      }
    } catch (error) {
      toast.error('Error saving campaign');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this campaign?')) return;
    
    try {
      const res = await fetch(`/api/marketing/campaigns?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Campaign deleted');
        fetchCampaigns();
      }
    } catch (error) {
      toast.error('Error deleting campaign');
    }
  };

  const openEditModal = (camp: Campaign) => {
    setFormData(camp);
    setIsModalOpen(true);
  };

  const openCreateModal = () => {
    setFormData({ name: '', platform: 'Facebook', budget: 0, status: 'Active' });
    setIsModalOpen(true);
  };

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-purple-600" size={32} /></div>;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-orange-100 text-orange-600 p-2.5 rounded-lg">
            <Megaphone size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Campaigns Manager</h2>
            <p className="text-sm text-slate-500">Track and manage your marketing campaigns across platforms.</p>
          </div>
        </div>
        <button onClick={openCreateModal} className="px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2">
          <Plus size={18} /> New Campaign
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
              <th className="px-6 py-4 font-medium">Campaign Details</th>
              <th className="px-6 py-4 font-medium">Budget / Spent</th>
              <th className="px-6 py-4 font-medium">Performance</th>
              <th className="px-6 py-4 font-medium">Status</th>
              <th className="px-6 py-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {campaigns.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                  No campaigns found. Create your first one!
                </td>
              </tr>
            ) : (
              campaigns.map(camp => (
                <tr key={camp.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-800">{camp.name}</div>
                    <div className="text-sm text-slate-500 mt-1">{camp.platform}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-slate-800">₹{camp.budget.toLocaleString()}</div>
                    <div className="text-xs text-slate-500 mt-1">₹{camp.spent.toLocaleString()} spent</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-4 text-sm">
                      <div>
                        <div className="text-slate-500 text-xs">Leads</div>
                        <div className="font-medium text-slate-800">{camp.leads}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-xs">Clicks</div>
                        <div className="font-medium text-slate-800">{camp.clicks}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      camp.status === 'Active' ? 'bg-green-100 text-green-700' :
                      camp.status === 'Paused' ? 'bg-amber-100 text-amber-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {camp.status === 'Active' && <PlayCircle size={14} />}
                      {camp.status === 'Paused' && <PauseCircle size={14} />}
                      {camp.status === 'Completed' && <CheckCircle size={14} />}
                      {camp.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openEditModal(camp)} className="p-2 text-slate-400 hover:text-blue-600 transition-colors">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDelete(camp.id)} className="p-2 text-slate-400 hover:text-red-600 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">{formData.id ? 'Edit Campaign' : 'Create Campaign'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <Trash2 size={20} className="hidden" /> {/* Placeholder for close icon visually */}
                ✕
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Campaign Name</label>
                <input required type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-2.5 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Platform</label>
                  <select value={formData.platform || ''} onChange={e => setFormData({...formData, platform: e.target.value})} className="w-full p-2.5 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-orange-500">
                    <option value="Facebook">Facebook</option>
                    <option value="Google Ads">Google Ads</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Instagram">Instagram</option>
                    <option value="Email">Email</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                  <select value={formData.status || ''} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full p-2.5 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-orange-500">
                    <option value="Active">Active</option>
                    <option value="Paused">Paused</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Total Budget (₹)</label>
                  <input type="number" value={formData.budget || 0} onChange={e => setFormData({...formData, budget: Number(e.target.value)})} className="w-full p-2.5 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
                {formData.id && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Total Spent (₹)</label>
                    <input type="number" value={formData.spent || 0} onChange={e => setFormData({...formData, spent: Number(e.target.value)})} className="w-full p-2.5 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-orange-500" />
                  </div>
                )}
              </div>

              {formData.id && (
                <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Leads</label>
                    <input type="number" value={formData.leads || 0} onChange={e => setFormData({...formData, leads: Number(e.target.value)})} className="w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-orange-500 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Clicks</label>
                    <input type="number" value={formData.clicks || 0} onChange={e => setFormData({...formData, clicks: Number(e.target.value)})} className="w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-orange-500 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Impressions</label>
                    <input type="number" value={formData.impressions || 0} onChange={e => setFormData({...formData, impressions: Number(e.target.value)})} className="w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-orange-500 text-sm" />
                  </div>
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
                <button type="submit" disabled={isSaving} className="px-6 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg flex items-center gap-2">
                  {isSaving && <Loader2 size={16} className="animate-spin" />}
                  Save Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
