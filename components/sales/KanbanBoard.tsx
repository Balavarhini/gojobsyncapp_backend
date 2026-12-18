'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MoreHorizontal, Plus, Calendar, Building2, Phone, Mail, User } from 'lucide-react';
import toast from 'react-hot-toast';
import LeadDetailSheet from './LeadDetailSheet';

export type Lead = {
  id: string;
  companyName: string;
  email: string | null;
  phone: string | null;
  status: string;
  contactPerson: string | null;
  position: string | null;
  website: string | null;
  address: string | null;
  requirementDetails: string | null;
  validityTime: string | null;
  remark: string | null;
  dmsId: string;
  coordinatorId: string | null;
  createdAt: string;
  updatedAt: string;
  dms?: { name: string };
  coordinator?: { name: string };
};

const COLUMNS = [
  { id: 'fresh', title: 'Fresh Leads', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'call_back', title: 'Call Back', color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  { id: 'interested', title: 'Interested', color: 'bg-green-50 text-green-700 border-green-200' },
  { id: 'updated', title: 'Updated', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'rnr', title: 'RNR', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { id: 'switch_off', title: 'Switch Off', color: 'bg-gray-50 text-gray-700 border-gray-200' },
  { id: 'not_interested', title: 'Not Interested', color: 'bg-red-50 text-red-700 border-red-200' }
];

export default function KanbanBoard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedLead, setDraggedLead] = useState<Lead | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      const res = await fetch('/api/crm/leads');
      if (res.ok) {
        const data = await res.json();
        setLeads(data);
      }
    } catch (error) {
      console.error('Failed to fetch leads', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragStart = (e: React.DragEvent, lead: Lead) => {
    setDraggedLead(lead);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', lead.id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, statusId: string) => {
    e.preventDefault();
    if (!draggedLead || draggedLead.status === statusId) return;

    const previousStatus = draggedLead.status;
    const leadId = draggedLead.id;

    // Optimistic update
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: statusId } : l));
    
    try {
      const res = await fetch(`/api/crm/leads/${leadId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: statusId })
      });

      if (!res.ok) {
        throw new Error('Failed to update status');
      }
      toast.success('Status updated');
    } catch (error) {
      // Revert on error
      setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: previousStatus } : l));
      toast.error('Failed to update status');
    }
    
    setDraggedLead(null);
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading Leads...</div>;
  }

  return (
    <div className="flex h-[calc(100vh-140px)] gap-4 overflow-x-auto pb-4">
      {COLUMNS.map(col => {
        const columnLeads = leads.filter(l => l.status === col.id);
        
        return (
          <div 
            key={col.id} 
            className="flex h-full w-80 flex-shrink-0 flex-col rounded-xl bg-gray-50/50 p-3"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div className={`mb-3 flex items-center justify-between rounded-lg border px-3 py-2 ${col.color}`}>
              <h3 className="font-semibold text-sm">{col.title}</h3>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/50 text-xs font-bold">
                {columnLeads.length}
              </span>
            </div>
            
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
              {columnLeads.map(lead => (
                <motion.div
                  layoutId={lead.id}
                  key={lead.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e as unknown as React.DragEvent, lead)}
                  onClick={() => {
                    setSelectedLead(lead);
                    setIsSheetOpen(true);
                  }}
                  className="cursor-pointer rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-blue-400 hover:shadow-md"
                >
                  <div className="mb-2 flex items-start justify-between">
                    <h4 className="font-semibold text-gray-900 line-clamp-1">{lead.companyName}</h4>
                    <MoreHorizontal className="h-4 w-4 text-gray-400" />
                  </div>
                  
                  {lead.contactPerson && (
                    <div className="mb-1 flex items-center text-xs text-gray-600">
                      <User className="mr-1.5 h-3.5 w-3.5" />
                      {lead.contactPerson}
                    </div>
                  )}
                  {lead.phone && (
                    <div className="mb-3 flex items-center text-xs text-gray-600">
                      <Phone className="mr-1.5 h-3.5 w-3.5" />
                      {lead.phone}
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                    <div className="flex items-center text-[10px] text-gray-500">
                      <Calendar className="mr-1 h-3 w-3" />
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </div>
                    {lead.coordinator && (
                      <div className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-600">
                        {lead.coordinator.name}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );
      })}

      {isSheetOpen && (
        <LeadDetailSheet 
          isOpen={isSheetOpen} 
          onClose={() => setIsSheetOpen(false)} 
          lead={selectedLead}
          onUpdate={(updatedLead) => {
            setLeads(prev => prev.map(l => l.id === updatedLead.id ? updatedLead : l));
          }}
        />
      )}
    </div>
  );
}
