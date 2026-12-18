'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MoreHorizontal, Calendar, Briefcase, Phone, Mail, FileText, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export type Candidate = {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  experience: string;
  currentCompany: string | null;
  currentRole: string | null;
  location: string;
  requirement?: { title: string; client?: { companyName: string } };
  createdAt: string;
};

const COLUMNS = [
  { id: 'new', title: 'New', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'shortlisted', title: 'Shortlisted', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'interview_scheduled', title: 'Int. Scheduled', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'interviewed', title: 'Interviewed', color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  { id: 'offered', title: 'Offered', color: 'bg-green-50 text-green-700 border-green-200' },
  { id: 'selected', title: 'Selected', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'rejected', title: 'Rejected', color: 'bg-red-50 text-red-700 border-red-200' }
];

export default function CandidatePipeline() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedCandidate, setDraggedCandidate] = useState<Candidate | null>(null);

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      const res = await fetch('/api/candidates');
      if (res.ok) {
        const data = await res.json();
        setCandidates(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch candidates', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragStart = (e: React.DragEvent, candidate: Candidate) => {
    setDraggedCandidate(candidate);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', candidate.id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, statusId: string) => {
    e.preventDefault();
    if (!draggedCandidate || draggedCandidate.status === statusId) return;

    const previousStatus = draggedCandidate.status;
    const candidateId = draggedCandidate.id;

    // Optimistic update
    setCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, status: statusId } : c));
    
    try {
      const res = await fetch(`/api/candidates/${candidateId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: statusId })
      });

      if (!res.ok) {
        throw new Error('Failed to update status');
      }
      toast.success('Candidate moved to ' + statusId.replace('_', ' '));
    } catch (error) {
      setCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, status: previousStatus } : c));
      toast.error('Failed to move candidate');
    }
    
    setDraggedCandidate(null);
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading ATS Pipeline...</div>;
  }

  return (
    <div className="flex h-[calc(100vh-140px)] gap-4 overflow-x-auto pb-4">
      {COLUMNS.map(col => {
        const columnCandidates = candidates.filter(c => c.status === col.id);
        
        return (
          <div 
            key={col.id} 
            className="flex h-full w-[300px] flex-shrink-0 flex-col rounded-xl bg-gray-50/80 p-3"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div className={`mb-3 flex items-center justify-between rounded-lg border px-3 py-2 ${col.color}`}>
              <h3 className="font-semibold text-sm capitalize">{col.title}</h3>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/50 text-xs font-bold">
                {columnCandidates.length}
              </span>
            </div>
            
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1 custom-scrollbar">
              {columnCandidates.map(candidate => (
                <motion.div
                  layoutId={candidate.id}
                  key={candidate.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e as unknown as React.DragEvent, candidate)}
                  className="cursor-pointer rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-blue-400 hover:shadow-md"
                >
                  <div className="mb-2 flex items-start justify-between">
                    <h4 className="font-semibold text-gray-900 line-clamp-1">{candidate.name}</h4>
                    <button className="text-gray-400 hover:text-gray-600">
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                  
                  {candidate.currentRole && (
                    <div className="mb-2 flex items-center text-xs text-gray-700">
                      <Briefcase className="mr-1.5 h-3.5 w-3.5 text-gray-400" />
                      <span className="truncate">{candidate.currentRole} {candidate.currentCompany ? `at ${candidate.currentCompany}` : ''}</span>
                    </div>
                  )}

                  <div className="mb-3 space-y-1">
                    <div className="flex items-center text-[11px] text-gray-500">
                      <Phone className="mr-1.5 h-3 w-3" /> {candidate.phone}
                    </div>
                    <div className="flex items-center text-[11px] text-gray-500">
                      <Mail className="mr-1.5 h-3 w-3" /> <span className="truncate">{candidate.email}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                    {candidate.requirement ? (
                      <div className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 truncate max-w-[150px]">
                        {candidate.requirement.title}
                      </div>
                    ) : (
                      <div className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500">
                        General Pool
                      </div>
                    )}
                    <button className="text-blue-600 hover:text-blue-800" title="View Resume">
                      <FileText className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
