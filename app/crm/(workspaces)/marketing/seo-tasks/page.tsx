'use client';

import { useState, useEffect } from 'react';
import { CheckSquare, Plus, Trash2, Edit2, Loader2, X } from 'lucide-react';

type SeoTask = {
  id: string;
  title: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Done';
};

const STATUS_COLOR: Record<string, string> = {
  'Done': 'bg-emerald-100 text-emerald-700',
  'In Progress': 'bg-blue-100 text-blue-700',
  'Pending': 'bg-slate-100 text-slate-600',
};

const PRIORITY_COLOR: Record<string, string> = {
  'High': 'text-red-600',
  'Medium': 'text-orange-500',
  'Low': 'text-slate-400',
};

export default function SEOTasksPage() {
  const [tasks, setTasks] = useState<SeoTask[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/marketing/seo-tasks');
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (error) {
      console.error('Failed to fetch tasks', error);
    } finally {
      setLoading(false);
    }
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/marketing/seo-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTaskTitle, priority: newTaskPriority, status: 'Pending' }),
      });
      if (res.ok) {
        const createdTask = await res.json();
        setTasks([createdTask, ...tasks]);
        setNewTaskTitle('');
        setShowForm(false);
      }
    } catch (error) {
      console.error('Failed to add task', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleStatus = async (task: SeoTask) => {
    const newStatus = task.status === 'Done' ? 'Pending' : 'Done';
    // Optimistic UI update
    setTasks(tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    
    try {
      await fetch(`/api/marketing/seo-tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (error) {
      console.error('Failed to update status', error);
      fetchTasks(); // Revert on failure
    }
  };

  const cyclePriority = async (task: SeoTask) => {
    const priorities: ('High' | 'Medium' | 'Low')[] = ['High', 'Medium', 'Low'];
    const currentIndex = priorities.indexOf(task.priority);
    const newPriority = priorities[(currentIndex + 1) % priorities.length];
    
    setTasks(tasks.map(t => t.id === task.id ? { ...t, priority: newPriority } : t));

    try {
      await fetch(`/api/marketing/seo-tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: newPriority }),
      });
    } catch (error) {
      console.error('Failed to update priority', error);
    }
  };

  const deleteTask = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    setTasks(tasks.filter(t => t.id !== id));
    try {
      await fetch(`/api/marketing/seo-tasks/${id}`, { method: 'DELETE' });
    } catch (error) {
      console.error('Failed to delete', error);
      fetchTasks();
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">SEO Tasks</h1>
          <p className="text-gray-500">Track and manage your SEO optimization tasks.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-medium transition-colors"
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
          {showForm ? 'Cancel' : 'New Task'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={addTask} className="bg-white p-5 rounded-2xl border border-blue-100 shadow-sm flex items-end gap-4 animate-in fade-in slide-in-from-top-4">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Task Title</label>
            <input 
              type="text"
              value={newTaskTitle}
              onChange={e => setNewTaskTitle(e.target.value)}
              placeholder="e.g., Update meta tags for homepage"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="w-48 space-y-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Priority</label>
            <select 
              value={newTaskPriority}
              onChange={e => setNewTaskPriority(e.target.value as any)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : 'Save Task'}
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <CheckSquare size={18} className="text-indigo-500" />
          <h2 className="text-base font-semibold text-slate-800">Task List</h2>
          {loading && <Loader2 size={16} className="ml-2 animate-spin text-slate-400" />}
        </div>
        
        {tasks.length === 0 && !loading ? (
          <div className="p-8 text-center text-slate-500">
            No tasks yet. Click "New Task" to get started!
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors group">
                <div className="flex items-center gap-4 flex-1 cursor-pointer" onClick={() => toggleStatus(task)}>
                  <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${task.status === 'Done' ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300 group-hover:border-blue-400'}`}>
                    {task.status === 'Done' && <CheckSquare size={14} className="text-white" />}
                  </div>
                  <span className={`text-sm font-medium transition-all ${task.status === 'Done' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                    {task.title}
                  </span>
                </div>
                
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => cyclePriority(task)}
                    className={`text-xs font-semibold px-2 py-1 rounded-md hover:bg-slate-100 transition-colors ${PRIORITY_COLOR[task.priority]}`}
                    title="Click to change priority"
                  >
                    {task.priority}
                  </button>
                  <span 
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer hover:opacity-80 transition-opacity ${STATUS_COLOR[task.status]}`}
                    onClick={() => toggleStatus(task)}
                  >
                    {task.status}
                  </span>
                  <button 
                    onClick={() => deleteTask(task.id)}
                    className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
