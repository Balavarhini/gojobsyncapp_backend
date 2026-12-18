'use client';

import React, { useState, useEffect } from 'react';
import { Briefcase, ChevronRight, User, MoreHorizontal, Filter, AlertCircle } from 'lucide-react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';

export default function RecruitmentPipeline() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [localApplications, setLocalApplications] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/recruitment/pipeline')
      .then(res => res.json())
      .then(data => {
        setJobs(data);
        if (data.length > 0) setSelectedJobId(data[0].id);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedJobId) {
      const job = jobs.find(j => j.id === selectedJobId);
      if (job) {
        setLocalApplications(job.candidateApplications || []);
      }
    }
  }, [selectedJobId, jobs]);

  const stages = ['applied', 'shortlisted', 'interviewing', 'selected', 'rejected'];

  const selectedJob = jobs.find(j => j.id === selectedJobId);

  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const newStatus = destination.droppableId;

    // Optimistic update
    setLocalApplications(prev => prev.map(app =>
      app.id === draggableId ? { ...app, status: newStatus } : app
    ));

    try {
      await fetch('/api/recruitment/pipeline', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId: draggableId, newStatus })
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[750px]">

      {/* Top Header */}
      <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between shrink-0">
        <div className="flex gap-4 items-center w-2/3">
          <label className="text-sm font-semibold text-gray-700 whitespace-nowrap">Select Open Requirement:</label>
          <select
            className="w-full max-w-md bg-white border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            value={selectedJobId || ''}
            onChange={(e) => setSelectedJobId(e.target.value)}
          >
            {jobs.map(job => (
              <option key={job.id} value={job.id}>
                {job.title} @ {job.client.companyName}
              </option>
            ))}
          </select>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 transition-colors">
          <Filter size={16} /> Filters
        </button>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden bg-gray-50/30">
        {loading ? (
          <div className="flex justify-center items-center h-full text-slate-500">Loading pipeline...</div>
        ) : !selectedJob ? (
          <div className="flex flex-col justify-center items-center h-full text-slate-500">
            <AlertCircle size={48} className="text-slate-300 mb-4" />
            <p>No active job requirements found.</p>
          </div>
        ) : (
          <DragDropContext onDragEnd={handleDragEnd}>
            <div className="flex gap-4 p-6 h-full min-w-max">
              {stages.map(stage => {
                const appsInStage = localApplications.filter((app: any) => app.status === stage);

                return (
                  <div key={stage} className="w-80 flex flex-col bg-gray-100 rounded-xl border border-gray-200 shrink-0">
                    <div className="p-3 border-b border-gray-200 flex justify-between items-center bg-gray-100/80 rounded-t-xl">
                      <h3 className="font-semibold text-slate-700 capitalize flex items-center gap-2">
                        {stage}
                        <span className="bg-white text-gray-500 text-xs px-2 py-0.5 rounded-full border border-gray-200">
                          {appsInStage.length}
                        </span>
                      </h3>
                      <button className="text-slate-400 hover:text-slate-600"><MoreHorizontal size={16} /></button>
                    </div>

                    <Droppable droppableId={stage}>
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.droppableProps}
                          className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[150px]"
                        >
                          {appsInStage.map((app: any, index: number) => (
                            <Draggable key={app.id} draggableId={app.id} index={index}>
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                  className={`bg-white p-4 rounded-lg border shadow-sm hover:shadow-md transition-shadow cursor-grab ${snapshot.isDragging ? 'border-blue-400 shadow-lg rotate-2' : 'border-gray-200'}`}
                                >
                                  <div className="flex justify-between items-start mb-2">
                                    <p className="font-bold text-slate-800 text-sm">{app.candidateAccount.name}</p>
                                    <span className="text-[10px] text-slate-400 shrink-0">{new Date(app.appliedAt).toLocaleDateString()}</span>
                                  </div>
                                  <div className="space-y-1 mb-4">
                                    <p className="text-xs text-slate-500 flex items-center gap-1.5"><Briefcase size={12} /> {app.candidateAccount.email}</p>
                                    <p className="text-xs text-slate-500 flex items-center gap-1.5"><User size={12} /> {app.candidateAccount.phone}</p>
                                  </div>
                                  <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                                    <span className="text-xs font-semibold text-blue-600 cursor-pointer hover:underline">View Profile</span>
                                    <button className="text-slate-400 hover:text-blue-500" title="Move Stage">
                                      <ChevronRight size={18} />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </div>
                )
              })}
            </div>
          </DragDropContext>
        )}
      </div>
    </div>
  );
}

