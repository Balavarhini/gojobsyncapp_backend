'use client';

import React, { useState, useEffect } from 'react';
import { Copy, Trash2, Mail, Phone, Users, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

type DuplicateGroup = {
  type: 'email' | 'phone';
  value: string;
  records: any[];
};

export default function DuplicateManagement() {
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDuplicates();
  }, []);

  const fetchDuplicates = async () => {
    try {
      const res = await fetch('/api/tech/data-quality/duplicates');
      if (res.ok) {
        const data = await res.json();
        setDuplicates(data.candidates);
      }
    } catch (error) {
      toast.error('Failed to load duplicate records');
    } finally {
      setLoading(false);
    }
  };

  const deleteRecord = async (id: string, groupIndex: number, recordIndex: number) => {
    if (!confirm('Are you sure you want to delete this duplicate record?')) return;
    
    // Optimistic UI update
    const prevDuplicates = [...duplicates];
    const newDuplicates = [...duplicates];
    newDuplicates[groupIndex].records.splice(recordIndex, 1);
    
    // Remove group if only 1 record left (no longer duplicate)
    if (newDuplicates[groupIndex].records.length <= 1) {
      newDuplicates.splice(groupIndex, 1);
    }
    
    setDuplicates(newDuplicates);

    try {
      const res = await fetch(`/api/tech/data-quality/duplicates/${id}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed');
      toast.success('Duplicate deleted');
    } catch (error) {
      toast.error('Failed to delete duplicate');
      setDuplicates(prevDuplicates);
    }
  };

  if (loading) return <div className="flex justify-center p-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-orange-50 border border-orange-200 text-orange-800 p-4 rounded-xl flex items-start gap-3">
        <ShieldAlert className="mt-0.5 shrink-0" size={20} />
        <div>
          <h3 className="font-semibold">Duplicate Records Detected</h3>
          <p className="text-sm mt-1 opacity-90">The following records share the same exact email or phone number. Review them carefully and delete the redundant copies to maintain data hygiene.</p>
        </div>
      </div>

      {duplicates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Copy className="mx-auto h-12 w-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-800">No Duplicates Found</h3>
          <p className="text-slate-500 mt-1">Your database looks clean. There are no profiles with matching emails or phones.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {duplicates.map((group, groupIdx) => (
            <div key={groupIdx} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  {group.type === 'email' ? <Mail size={16} className="text-blue-500" /> : <Phone size={16} className="text-green-500" />}
                  Duplicate {group.type}: <span className="text-slate-900 bg-white px-2 py-1 rounded border border-slate-200 shadow-sm">{group.value}</span>
                </div>
                <div className="text-xs font-medium bg-red-100 text-red-700 px-2.5 py-1 rounded-full">
                  {group.records.length} matching records
                </div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {group.records.map((record, recordIdx) => (
                    <div key={record.id} className="border border-slate-200 rounded-xl p-4 flex flex-col hover:border-blue-300 transition-colors">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500">
                            <Users size={18} />
                          </div>
                          <div>
                            <h4 className="font-semibold text-slate-800">{record.name}</h4>
                            <p className="text-xs text-slate-500">ID: {record.id.slice(-8)}</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => deleteRecord(record.id, groupIdx, recordIdx)}
                          className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors border border-transparent hover:border-red-100"
                          title="Delete this copy"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      <div className="space-y-2 text-sm text-slate-600 bg-slate-50 p-3 rounded-lg mt-auto">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Email</span>
                          <span className="font-medium truncate max-w-[200px]">{record.email}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Phone</span>
                          <span className="font-medium">{record.phone}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Location</span>
                          <span className="font-medium truncate max-w-[200px]">{record.location || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Role</span>
                          <span className="font-medium truncate max-w-[200px]">{record.currentRole || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
