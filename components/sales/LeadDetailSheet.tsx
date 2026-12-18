'use client';

import React, { useState, useEffect } from 'react';
import { X, Phone, Mail, Building2, MapPin, Calendar, Activity, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { Lead } from './KanbanBoard';

type LeadDetailSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  onUpdate: (lead: Lead) => void;
};

type ActivityLog = {
  id: string;
  type: string;
  notes: string;
  createdAt: string;
  user: { name: string; role: string };
};

export default function LeadDetailSheet({ isOpen, onClose, lead, onUpdate }: LeadDetailSheetProps) {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [newActivity, setNewActivity] = useState('');
  const [activityType, setActivityType] = useState('call');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && lead) {
      fetchActivities();
    }
  }, [isOpen, lead]);

  const fetchActivities = async () => {
    if (!lead) return;
    try {
      const res = await fetch(`/api/crm/leads/${lead.id}/interactions`);
      if (res.ok) {
        const data = await res.json();
        setActivities(data);
      }
    } catch (error) {
      console.error('Failed to fetch activities', error);
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || !newActivity.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/crm/leads/${lead.id}/interactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: activityType, notes: newActivity })
      });

      if (res.ok) {
        const activity = await res.json();
        setActivities([activity, ...activities]);
        setNewActivity('');
        toast.success('Activity logged');
      }
    } catch (error) {
      toast.error('Failed to log activity');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!lead) return;
    const newStatus = e.target.value;
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        const updatedLead = await res.json();
        onUpdate(updatedLead);
        toast.success('Status updated');
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  if (!isOpen || !lead) return null;

  return (
    <>
      <div 
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md transform overflow-y-auto bg-white p-6 shadow-2xl transition-transform duration-300 ease-in-out sm:max-w-lg">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center">
            <Building2 className="mr-2 h-5 w-5 text-gray-500" />
            {lead.companyName}
          </h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-100">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="py-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-xs text-gray-500 font-medium">Status</span>
              <select 
                value={lead.status}
                onChange={handleStatusChange}
                className="w-full rounded-md border border-gray-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="fresh">Fresh</option>
                <option value="call_back">Call Back</option>
                <option value="interested">Interested</option>
                <option value="updated">Updated</option>
                <option value="rnr">RNR</option>
                <option value="switch_off">Switch Off</option>
                <option value="not_interested">Not Interested</option>
              </select>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-gray-500 font-medium">Contact Person</span>
              <div className="p-2 text-sm text-gray-800 bg-gray-50 rounded-md truncate">
                {lead.contactPerson || 'N/A'}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center text-sm text-gray-700 bg-gray-50 p-2 rounded-md">
              <Phone className="mr-3 h-4 w-4 text-gray-400" />
              {lead.phone || 'N/A'}
            </div>
            <div className="flex items-center text-sm text-gray-700 bg-gray-50 p-2 rounded-md">
              <Mail className="mr-3 h-4 w-4 text-gray-400" />
              {lead.email || 'N/A'}
            </div>
            <div className="flex items-center text-sm text-gray-700 bg-gray-50 p-2 rounded-md">
              <MapPin className="mr-3 h-4 w-4 text-gray-400" />
              <span className="truncate">{lead.address || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-gray-100 pt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Activity className="mr-2 h-5 w-5 text-blue-500" />
            Activity Log
          </h3>

          <form onSubmit={handleAddActivity} className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="mb-2 flex gap-2">
              <select 
                value={activityType} 
                onChange={e => setActivityType(e.target.value)}
                className="rounded-md border border-gray-300 text-sm p-1.5 focus:outline-none focus:border-blue-500"
              >
                <option value="call">📞 Call</option>
                <option value="email">✉️ Email</option>
                <option value="meeting">🤝 Meeting</option>
                <option value="note">📝 Note</option>
              </select>
            </div>
            <textarea
              value={newActivity}
              onChange={e => setNewActivity(e.target.value)}
              placeholder="Add details..."
              className="w-full resize-none rounded-md border border-gray-300 p-2 text-sm focus:border-blue-500 focus:outline-none min-h-[80px]"
              required
            />
            <div className="mt-2 flex justify-end">
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 flex items-center"
              >
                {isSubmitting ? 'Saving...' : 'Add Activity'}
              </button>
            </div>
          </form>

          <div className="space-y-4">
            {activities.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">No activities logged yet.</p>
            ) : (
              activities.map((activity, index) => (
                <div key={activity.id} className="relative pl-6">
                  {/* Timeline line */}
                  {index !== activities.length - 1 && (
                    <div className="absolute left-[11px] top-6 bottom-[-16px] w-[2px] bg-gray-200" />
                  )}
                  {/* Timeline dot */}
                  <div className="absolute left-0 top-1.5 h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center border-2 border-white">
                    <Check className="h-3 w-3 text-blue-600" />
                  </div>

                  <div className="bg-white border border-gray-100 rounded-lg p-3 shadow-sm">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs font-semibold uppercase text-blue-600">
                        {activity.type}
                      </span>
                      <span className="text-xs text-gray-400 flex items-center">
                        <Calendar className="mr-1 h-3 w-3" />
                        {new Date(activity.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{activity.notes}</p>
                    <div className="mt-2 text-xs text-gray-500 text-right">
                      By {activity.user.name} ({activity.user.role})
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
