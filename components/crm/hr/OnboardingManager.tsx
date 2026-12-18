'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Activity, Plus, CheckCircle2, User, PlayCircle, Settings, Mail } from 'lucide-react';
import toast from 'react-hot-toast';

const DEFAULT_ONBOARDING_TASKS = [
  'Set up company email account',
  'Provide access to internal tools (CRM, Slack, etc.)',
  'Schedule HR induction meeting',
  'Issue company laptop and hardware',
  'Complete compliance and payroll forms'
];

type Employee = { id: string; name: string; email: string };
type OnboardingTask = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
  assignee: { name: string; email: string };
  creator: { name: string };
};

export default function OnboardingManager() {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tasks, setTasks] = useState<OnboardingTask[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [empRes, taskRes] = await Promise.all([
        fetch('/api/hr/employees'),
        fetch('/api/hr/onboarding')
      ]);
      
      if (empRes.ok) setEmployees(await empRes.json());
      if (taskRes.ok) setTasks(await taskRes.json());
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const assignChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) {
      toast.error('Please select an employee');
      return;
    }

    setIsAssigning(true);
    try {
      const res = await fetch('/api/hr/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creatorId: user?.id,
          assigneeId: selectedEmployee,
          taskList: DEFAULT_ONBOARDING_TASKS
        })
      });

      if (res.ok) {
        toast.success('Onboarding checklist assigned');
        setSelectedEmployee('');
        fetchData(); // refresh tasks
      } else {
        toast.error('Failed to assign checklist');
      }
    } catch (error) {
      toast.error('Error assigning checklist');
    } finally {
      setIsAssigning(false);
    }
  };

  // Group tasks by assignee
  const groupedTasks = tasks.reduce((acc, task) => {
    const key = task.assignee.email;
    if (!acc[key]) {
      acc[key] = {
        name: task.assignee.name,
        email: task.assignee.email,
        items: []
      };
    }
    acc[key].items.push(task);
    return acc;
  }, {} as Record<string, { name: string; email: string; items: OnboardingTask[] }>);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Assign Panel */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-4">
            <PlayCircle size={18} className="text-blue-500" />
            Start Onboarding
          </h3>
          <p className="text-sm text-slate-500 mb-6">Assign the standard 5-step onboarding checklist to a new hire.</p>
          
          <form onSubmit={assignChecklist} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Select Employee</label>
              <select 
                value={selectedEmployee} 
                onChange={e => setSelectedEmployee(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-sm"
              >
                <option value="">-- Choose Employee --</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.name} ({emp.email})</option>
                ))}
              </select>
            </div>
            <button 
              type="submit" 
              disabled={isAssigning || !selectedEmployee}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isAssigning ? 'Assigning...' : <><Plus size={18} /> Assign Checklist</>}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-100">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Standard Checklist</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              {DEFAULT_ONBOARDING_TASKS.map((t, i) => (
                <li key={i} className="flex gap-2 items-start">
                  <CheckCircle2 size={16} className="text-slate-300 shrink-0 mt-0.5" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Tracking Panel */}
      <div className="lg:col-span-2">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden h-[700px] flex flex-col">
          <div className="p-4 border-b border-gray-100 bg-gray-50 shrink-0">
            <h2 className="font-semibold text-gray-800 flex items-center gap-2">
              <Activity size={18} className="text-slate-500" />
              Active Onboardings
            </h2>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {loading ? (
              <div className="flex justify-center items-center h-full text-slate-500">Loading onboardings...</div>
            ) : Object.keys(groupedTasks).length === 0 ? (
              <div className="flex justify-center items-center h-full text-slate-500 flex-col">
                <Activity size={48} className="text-slate-200 mb-4" />
                <p>No active onboardings found.</p>
              </div>
            ) : (
              Object.values(groupedTasks).map((group, idx) => {
                const total = group.items.length;
                const completed = group.items.filter(t => t.completed).length;
                const progress = Math.round((completed / total) * 100);

                return (
                  <div key={idx} className="border border-gray-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 p-4 border-b border-gray-200 flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                          {group.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{group.name}</p>
                          <p className="text-xs text-slate-500">{group.email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-medium text-slate-500">Progress</span>
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500" style={{ width: `${progress}%` }}></div>
                          </div>
                          <span className="text-sm font-bold text-slate-700">{progress}%</span>
                        </div>
                      </div>
                    </div>
                    <ul className="divide-y divide-gray-100">
                      {group.items.map(task => (
                        <li key={task.id} className="p-3 px-4 flex items-center gap-3 hover:bg-slate-50">
                          {task.completed ? (
                            <CheckCircle2 size={18} className="text-green-500 shrink-0" />
                          ) : (
                            <div className="w-[18px] h-[18px] rounded-full border-2 border-slate-300 shrink-0"></div>
                          )}
                          <span className={`text-sm ${task.completed ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                            {task.text.replace('[ONBOARDING] ', '')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
      
    </div>
  );
}
