'use client';

import React, { useState, useEffect } from 'react';
import { Plus, GripVertical, Edit3, Image as ImageIcon, Video, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

type ContentTask = {
  id: string;
  title: string;
  contentType: string;
  status: string;
  assignedTo: {
    name: string;
    avatar: string | null;
  } | null;
  campaign: {
    title: string;
    platform: string | null;
  };
};

const STATUSES = [
  { id: 'draft', label: 'Draft / Idea', color: 'bg-gray-100 text-gray-800' },
  { id: 'review', label: 'In Review', color: 'bg-yellow-100 text-yellow-800' },
  { id: 'published', label: 'Published', color: 'bg-emerald-100 text-emerald-800' }
];

export default function ContentKanban({ campaignId }: { campaignId: string }) {
  const [tasks, setTasks] = useState<ContentTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, [campaignId]);

  const fetchTasks = async () => {
    try {
      const res = await fetch(`/api/marketing/content?campaignId=${campaignId}`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (error) {
      toast.error('Failed to fetch content tasks');
    } finally {
      setLoading(false);
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    // Optimistic update
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));

    try {
      const res = await fetch(`/api/marketing/content/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error();
    } catch (error) {
      toast.error('Failed to update content status');
      fetchTasks(); // Revert
    }
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, statusId: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId) {
      const task = tasks.find(t => t.id === taskId);
      if (task && task.status !== statusId) {
        updateTaskStatus(taskId, statusId);
      }
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'blog': return <FileText className="h-3 w-3 text-purple-500 mr-1" />;
      case 'graphics': return <ImageIcon className="h-3 w-3 text-pink-500 mr-1" />;
      case 'video': return <Video className="h-3 w-3 text-red-500 mr-1" />;
      default: return <Edit3 className="h-3 w-3 text-blue-500 mr-1" />;
    }
  };

  if (loading) return <div className="flex h-64 items-center justify-center">Loading Content Workflow...</div>;

  return (
    <div className="flex h-[calc(100vh-200px)] gap-6 overflow-x-auto pb-4">
      {STATUSES.map(status => {
        const columnTasks = tasks.filter(t => t.status === status.id);
        
        return (
          <div 
            key={status.id}
            className="flex w-80 flex-shrink-0 flex-col rounded-xl bg-gray-50 p-4 border border-gray-200"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, status.id)}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className={`rounded-md px-2.5 py-1 text-sm font-semibold uppercase tracking-wider ${status.color}`}>
                  {status.label}
                </h3>
                <span className="text-sm font-medium text-gray-500">{columnTasks.length}</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {columnTasks.map(task => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, task.id)}
                  className="group cursor-grab rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:border-pink-300 hover:shadow-md active:cursor-grabbing transition-all"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center text-[10px] uppercase font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                      {getTypeIcon(task.contentType)}
                      {task.contentType}
                    </div>
                  </div>
                  
                  <h4 className="text-sm font-semibold text-gray-900 mb-2 leading-tight">
                    {task.title}
                  </h4>
                  <div className="text-xs text-gray-500 mb-4">{task.campaign.title}</div>
                  
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center gap-2">
                      {task.assignedTo ? (
                        <div className="flex items-center gap-1.5" title={task.assignedTo.name}>
                          {task.assignedTo.avatar ? (
                            <img src={task.assignedTo.avatar} alt="" className="h-6 w-6 rounded-full" />
                          ) : (
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-pink-100 text-xs font-bold text-pink-700">
                              {task.assignedTo.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="h-6 w-6 rounded-full border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center" title="Unassigned">
                          <Plus className="h-3 w-3 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <GripVertical className="h-4 w-4 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              ))}
              
              {columnTasks.length === 0 && (
                <div className="rounded-lg border-2 border-dashed border-gray-200 p-8 text-center text-sm text-gray-400">
                  Drop content here
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
