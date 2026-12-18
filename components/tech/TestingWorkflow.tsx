'use client';

import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { CheckCircle, XCircle, PlayCircle, MoreHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';

type TestCase = {
  id: string;
  projectId: string | null;
  title: string;
  description: string | null;
  status: string;
  authorId: string | null;
  project: { name: string } | null;
};

const STATUS_COLUMNS = [
  { id: 'pending', title: 'Pending Tests', icon: <PlayCircle size={16} className="text-blue-500" /> },
  { id: 'passed', title: 'Passed', icon: <CheckCircle size={16} className="text-green-500" /> },
  { id: 'failed', title: 'Failed', icon: <XCircle size={16} className="text-red-500" /> },
  { id: 'blocked', title: 'Blocked', icon: <MoreHorizontal size={16} className="text-gray-500" /> }
];

export default function TestingWorkflow() {
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTestCases();
  }, []);

  const fetchTestCases = async () => {
    try {
      const res = await fetch('/api/tech/test-cases');
      if (res.ok) setTestCases(await res.json());
    } catch (error) {
      toast.error('Failed to load test cases');
    } finally {
      setLoading(false);
    }
  };

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newStatus = destination.droppableId;
    
    // Optimistic UI update
    const previousTestCases = [...testCases];
    setTestCases(prev => prev.map(tc => 
      tc.id === draggableId ? { ...tc, status: newStatus } : tc
    ));

    try {
      const res = await fetch(`/api/tech/test-cases/${draggableId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (!res.ok) throw new Error('Failed to update status');
      toast.success(`Test marked as ${newStatus}`);
    } catch (error) {
      toast.error('Failed to update status');
      setTestCases(previousTestCases); // Revert on failure
    }
  };

  if (loading) return <div className="flex justify-center p-8">Loading...</div>;

  return (
    <div className="overflow-x-auto pb-4">
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-6 min-w-max items-start">
          {STATUS_COLUMNS.map(column => {
            const columnTests = testCases.filter(tc => tc.status === column.id);
            
            return (
              <div key={column.id} className="w-80 bg-slate-50/50 rounded-2xl p-4 border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {column.icon}
                    <h3 className="font-semibold text-slate-800">{column.title}</h3>
                  </div>
                  <span className="text-xs font-medium bg-white px-2 py-1 rounded-full text-slate-500 border border-slate-200 shadow-sm">
                    {columnTests.length}
                  </span>
                </div>

                <Droppable droppableId={column.id}>
                  {(provided: any, snapshot: any) => (
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className={`min-h-[200px] transition-colors rounded-xl ${snapshot.isDraggingOver ? 'bg-slate-100' : ''}`}
                    >
                      {columnTests.map((tc, index) => (
                        <Draggable key={tc.id} draggableId={tc.id} index={index}>
                          {(provided: any, snapshot: any) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-3 group hover:border-blue-300 transition-all ${snapshot.isDragging ? 'shadow-md rotate-2 scale-105' : ''}`}
                            >
                              <h4 className="font-medium text-slate-800 mb-2">{tc.title}</h4>
                              <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                                {tc.description || 'No description provided.'}
                              </p>
                              <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                                  {tc.project?.name || 'General'}
                                </span>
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
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
}
