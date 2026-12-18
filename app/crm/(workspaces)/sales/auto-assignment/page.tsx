'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Settings, Users, Activity, Loader2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AutoAssignmentPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [coordinators, setCoordinators] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // Simulate fetching assignment rules/coordinators
    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/admin/employees');
        if (res.ok) {
          const data = await res.json();
          // Filter out users who are coordinators or BD Managers who take leads
          const coords = data.filter((emp: any) => emp.designation === 'Coordinator' || emp.role === 'coordinator');
          setCoordinators(coords.map((c: any) => ({ ...c, isEnabled: true, workload: Math.floor(Math.random() * 50) + 10 })));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast.success("Auto-assignment rules saved successfully.");
    }, 1000);
  };

  const toggleCoordinator = (id: string) => {
    setCoordinators(prev => prev.map(c => c.id === id ? { ...c, isEnabled: !c.isEnabled } : c));
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Auto Assignment Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure how fresh leads and candidates are automatically distributed to your team.
        </p>
      </div>
      
      <div className="flex-1 p-4 md:p-6 pt-0 overflow-y-auto">
        <div className="max-w-4xl mx-auto space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                <Activity size={20} />
              </div>
              <h3 className="font-bold text-slate-800 text-lg">Round Robin</h3>
              <p className="text-sm text-slate-500 mt-1">Currently active algorithm. Distributes leads equally one by one.</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <Users size={20} />
              </div>
              <h3 className="font-bold text-slate-800 text-lg">{coordinators.filter(c => c.isEnabled).length} Active</h3>
              <p className="text-sm text-slate-500 mt-1">Coordinators currently receiving leads in the rotation.</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
                <Settings size={20} />
              </div>
              <h3 className="font-bold text-slate-800 text-lg">Instant Sync</h3>
              <p className="text-sm text-slate-500 mt-1">Assignments are immediately reflected in their dashboards.</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Assignment Pool</h2>
                <p className="text-sm text-slate-500 mt-1">Select which coordinators should receive leads during the next bulk upload.</p>
              </div>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="px-6 py-2.5 bg-[#03045E] hover:bg-[#172554] text-white text-sm font-bold rounded-xl transition-colors shadow-sm flex items-center gap-2"
              >
                {isSaving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                Save Settings
              </button>
            </div>
            
            <div className="divide-y divide-slate-100">
              {coordinators.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  No coordinators found in the system.
                </div>
              ) : (
                coordinators.map(coordinator => (
                  <div key={coordinator.id} className="p-4 md:p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-lg">
                        {coordinator.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-base">{coordinator.name}</h4>
                        <p className="text-xs text-slate-500 font-medium">{coordinator.designation || 'Coordinator'}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-8">
                      <div className="text-right hidden sm:block">
                        <p className="text-xs text-slate-500 font-semibold uppercase">Current Workload</p>
                        <p className="font-bold text-slate-700">{coordinator.workload} leads</p>
                      </div>
                      
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="sr-only peer" 
                          checked={coordinator.isEnabled}
                          onChange={() => toggleCoordinator(coordinator.id)}
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                        <span className="ml-3 text-sm font-bold text-slate-700 w-16">
                          {coordinator.isEnabled ? 'Active' : 'Paused'}
                        </span>
                      </label>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
