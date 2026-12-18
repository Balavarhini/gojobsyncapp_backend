"use client";

import React, { useState, useEffect } from 'react';
import { ListTodo, CheckCircle2, Circle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

type Task = {
  id: string;
  title: string;
  status: string;
  priority: string;
  project?: { name: string };
};

export default function AssignedTasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tech/tasks');
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      setTasks(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t));
      const res = await fetch(`/api/tech/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error();
      toast.success('Task updated');
    } catch (error) {
      toast.error('Update failed');
      fetchTasks();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar bg-slate-50/50">
      <div className="p-4 md:p-6">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
            <ListTodo size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Assigned Tasks</h1>
            <p className="text-sm text-slate-500">Manage and update your daily tasks</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-12 text-slate-500">Loading your tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center max-w-2xl mx-auto">
            <ListTodo className="mx-auto text-slate-300 mb-4" size={48} />
            <h2 className="text-xl font-semibold text-slate-700">No Tasks Assigned</h2>
            <p className="text-slate-500 mt-2">You currently have no active tasks on your plate.</p>
          </div>
        ) : (
          <div className="grid gap-4 max-w-4xl mx-auto">
            {tasks.map(task => (
              <div key={task.id} className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4">
                  <button onClick={() => updateStatus(task.id, task.status === 'done' ? 'todo' : 'done')} className="text-slate-400 hover:text-emerald-500 transition-colors">
                    {task.status === 'done' ? <CheckCircle2 className="text-emerald-500" size={24} /> : <Circle size={24} />}
                  </button>
                  <div>
                    <h3 className={`font-medium ${task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{task.title}</h3>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 font-medium">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600">{task.project?.name || 'No Project'}</span>
                      <span className="uppercase text-[10px] tracking-wider">{task.priority} Priority</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <select 
                    value={task.status} 
                    onChange={(e) => updateStatus(task.id, e.target.value)}
                    className="text-sm border-slate-200 rounded-lg text-slate-600 focus:ring-blue-500 py-1.5"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
