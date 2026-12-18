'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Plus, Check, Trash2, Clock, CheckCircle2, Circle } from 'lucide-react';
import toast from 'react-hot-toast';

type Task = {
  id: string;
  text: string;
  priority: string;
  completed: boolean;
  createdAt: string;
};

export default function TasksBoard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('medium');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (user) {
      fetchTasks();
    }
  }, [user]);

  const fetchTasks = async () => {
    try {
      const res = await fetch(`/api/user/tasks?userId=${user?.id}`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (error) {
      toast.error('Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;

    setIsAdding(true);
    try {
      const res = await fetch('/api/user/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          text: newTaskText,
          priority: newTaskPriority
        })
      });

      if (res.ok) {
        const newTask = await res.json();
        setTasks([newTask, ...tasks]);
        setNewTaskText('');
        toast.success('Task added');
      }
    } catch (error) {
      toast.error('Failed to add task');
    } finally {
      setIsAdding(false);
    }
  };

  const toggleTaskCompletion = async (task: Task) => {
    const updatedStatus = !task.completed;
    
    // Optimistic update
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, completed: updatedStatus } : t));

    try {
      await fetch('/api/user/tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: task.id,
          completed: updatedStatus
        })
      });
    } catch (error) {
      toast.error('Failed to update task');
      fetchTasks(); // Revert on failure
    }
  };

  const deleteTask = async (id: string) => {
    if (!confirm('Delete this task?')) return;
    
    // Optimistic delete
    setTasks(prev => prev.filter(t => t.id !== id));

    try {
      await fetch(`/api/user/tasks?id=${id}`, { method: 'DELETE' });
      toast.success('Task deleted');
    } catch (error) {
      toast.error('Failed to delete task');
      fetchTasks();
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  if (loading) return <div className="flex h-64 items-center justify-center">Loading Tasks...</div>;

  const incompleteTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Add Task Form */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <form onSubmit={handleAddTask} className="flex items-center gap-3">
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder="What needs to be done?"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            required
          />
          <select
            value={newTaskPriority}
            onChange={(e) => setNewTaskPriority(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <button
            type="submit"
            disabled={isAdding}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 disabled:opacity-50"
          >
            <Plus size={18} />
            Add
          </button>
        </form>
      </div>

      {/* Task List */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
          <h2 className="font-semibold text-gray-800">To-Do ({incompleteTasks.length})</h2>
        </div>
        <ul className="divide-y divide-gray-100">
          {incompleteTasks.length === 0 ? (
            <li className="p-8 text-center text-gray-500">You're all caught up!</li>
          ) : (
            incompleteTasks.map(task => (
              <li key={task.id} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors group">
                <div className="flex items-center gap-3 flex-1">
                  <button onClick={() => toggleTaskCompletion(task)} className="text-gray-300 hover:text-green-500 transition-colors">
                    <Circle size={22} />
                  </button>
                  <span className="text-gray-800 font-medium">{task.text}</span>
                  <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${getPriorityColor(task.priority)} uppercase`}>
                    {task.priority}
                  </span>
                </div>
                <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    <Clock size={14} />
                    {new Date(task.createdAt).toLocaleDateString()}
                  </span>
                  <button onClick={() => deleteTask(task.id)} className="text-gray-400 hover:text-red-500 p-1">
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>

      {/* Completed Tasks */}
      {completedTasks.length > 0 && (
        <div className="bg-gray-50 rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="font-semibold text-gray-600">Completed ({completedTasks.length})</h2>
          </div>
          <ul className="divide-y divide-gray-200 opacity-70">
            {completedTasks.map(task => (
              <li key={task.id} className="flex items-center justify-between p-4 group">
                <div className="flex items-center gap-3 flex-1">
                  <button onClick={() => toggleTaskCompletion(task)} className="text-green-500">
                    <CheckCircle2 size={22} />
                  </button>
                  <span className="text-gray-500 line-through font-medium">{task.text}</span>
                </div>
                <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => deleteTask(task.id)} className="text-gray-400 hover:text-red-500 p-1">
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
