'use client';

import React, { useState } from 'react';
import { Search, Save, Edit3, X, Loader2, User } from 'lucide-react';
import toast from 'react-hot-toast';

type Candidate = {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string | null;
  currentRole: string | null;
  expectedSalary: string | null;
  currentCompany: string | null;
  experience: string | null;
  education: string | null;
  resumeUrl: string | null;
};

export default function UpdateProfile() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Candidate[]>([]);
  
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setSearching(true);
    setSelectedCandidate(null);
    try {
      const res = await fetch(`/api/tech/update-profile?q=${encodeURIComponent(searchQuery)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
        if (data.length === 0) toast.error('No profiles found');
      }
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleSelect = (candidate: Candidate) => {
    // Replace nulls with empty strings for controlled inputs
    const sanitized = Object.keys(candidate).reduce((acc, key) => {
      acc[key as keyof Candidate] = candidate[key as keyof Candidate] || '';
      return acc;
    }, {} as any);
    setSelectedCandidate(sanitized);
    setSearchResults([]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedCandidate) return;
    setSelectedCandidate(prev => ({ ...prev!, [e.target.name]: e.target.value }));
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate) return;
    setSaving(true);

    try {
      const res = await fetch('/api/tech/update-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedCandidate)
      });

      if (res.ok) {
        toast.success('Profile updated successfully!');
        setSelectedCandidate(null);
        setSearchQuery('');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to update profile');
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden max-w-4xl mx-auto">
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center gap-3">
          <div className="bg-purple-100 text-purple-600 p-2.5 rounded-lg">
            <Search size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Find Profile to Update</h2>
            <p className="text-sm text-slate-500">Search by Name, Email, or Phone number.</p>
          </div>
        </div>
        <div className="p-6">
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-3.5 text-slate-400" size={20} />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search candidates..." 
                className="w-full pl-12 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none text-slate-700 bg-slate-50 focus:bg-white transition-colors"
              />
            </div>
            <button type="submit" disabled={searching} className="px-8 py-3 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-70 flex items-center gap-2">
              {searching ? <Loader2 size={20} className="animate-spin" /> : 'Search'}
            </button>
          </form>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="mt-6 border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
              {searchResults.map(candidate => (
                <div key={candidate.id} className="p-4 hover:bg-slate-50 flex items-center justify-between transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-slate-200 rounded-full flex items-center justify-center text-slate-600">
                      <User size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800">{candidate.name}</h4>
                      <div className="text-sm text-slate-500 flex gap-4">
                        <span>{candidate.email}</span>
                        <span>{candidate.phone}</span>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => handleSelect(candidate)} className="px-4 py-2 text-sm font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors">
                    Select & Edit
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Form */}
      {selectedCandidate && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 text-blue-600 p-2.5 rounded-lg">
                <Edit3 size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">Updating: {selectedCandidate.name}</h2>
                <p className="text-sm text-slate-500">ID: {selectedCandidate.id}</p>
              </div>
            </div>
            <button onClick={() => setSelectedCandidate(null)} className="p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-600 rounded-lg transition-colors">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleUpdate} className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Full Name</label>
                <input required type="text" name="name" value={selectedCandidate.name} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Email Address</label>
                <input required type="email" name="email" value={selectedCandidate.email} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Phone Number</label>
                <input required type="tel" name="phone" value={selectedCandidate.phone} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Location</label>
                <input type="text" name="location" value={selectedCandidate.location || ''} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Current Role</label>
                <input type="text" name="currentRole" value={selectedCandidate.currentRole || ''} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Current Company</label>
                <input type="text" name="currentCompany" value={selectedCandidate.currentCompany || ''} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Experience</label>
                <input type="text" name="experience" value={selectedCandidate.experience || ''} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Expected Salary</label>
                <input type="text" name="expectedSalary" value={selectedCandidate.expectedSalary || ''} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">Education</label>
                <input type="text" name="education" value={selectedCandidate.education || ''} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">Resume URL</label>
                <input type="url" name="resumeUrl" value={selectedCandidate.resumeUrl || ''} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200 flex justify-end">
              <button type="submit" disabled={saving} className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-70">
                {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
