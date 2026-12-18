"use client";
import { useState } from "react";
import { ClipboardList, UserCircle, CheckCircle2, Circle, Plus, Briefcase, Pencil, Trash2, X, Check } from "lucide-react";
import { toggleTaskComplete, addTask, editTask, deleteTask } from "./actions";

export default function OnboardingClient({ employees }: { employees: any[] }) {
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [newTaskName, setNewTaskName] = useState("");
  
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskNameValue, setEditTaskNameValue] = useState("");

  // Only show employees that have tasks (i.e., are in the onboarding phase)
  const onboardingEmployees = employees.filter(e => e.onboardingTasks?.length > 0);

  const handleToggle = async (taskId: string, isCompleted: boolean) => {
    setLoadingId(taskId);
    await toggleTaskComplete(taskId, isCompleted);
    setLoadingId(null);
    window.location.reload();
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskName.trim() || !selectedEmployee) return;
    
    setLoadingId("new-task");
    await addTask(selectedEmployee.id, newTaskName);
    setLoadingId(null);
    setNewTaskName("");
    window.location.reload();
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Are you sure you want to delete this task?")) return;
    setLoadingId(taskId);
    await deleteTask(taskId);
    setLoadingId(null);
    window.location.reload();
  };

  const handleStartEdit = (task: any) => {
    setEditingTaskId(task.id);
    setEditTaskNameValue(task.taskName);
  };

  const handleSaveEdit = async (taskId: string) => {
    if (!editTaskNameValue.trim()) return;
    setLoadingId(taskId);
    await editTask(taskId, editTaskNameValue);
    setEditingTaskId(null);
    setLoadingId(null);
    window.location.reload();
  };

  // Re-sync selected employee data after reload by finding them again
  const currentSelectedEmployee = selectedEmployee 
    ? onboardingEmployees.find(e => e.id === selectedEmployee.id) 
    : null;

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ClipboardList className="text-blue-600" /> Employee Onboarding
          </h1>
          <p className="text-gray-500 mt-1">Manage onboarding checklists for new hires.</p>
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        {/* Left Pane */}
        <div className="w-full md:w-1/3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-700">
            Active Onboardings
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {onboardingEmployees.length === 0 ? (
              <p className="text-center text-slate-500 text-sm mt-10">No active onboardings.</p>
            ) : (
              onboardingEmployees.map(emp => {
                const total = emp.onboardingTasks.length;
                const completed = emp.onboardingTasks.filter((t: any) => t.isCompleted).length;
                const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

                return (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedEmployee(emp)}
                    className={`w-full text-left p-4 rounded-xl border transition ${currentSelectedEmployee?.id === emp.id ? 'border-blue-300 bg-blue-50' : 'border-transparent hover:bg-slate-50'}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-slate-800 text-sm truncate">{emp.name}</h3>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${progress === 100 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {progress}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 mb-2">
                      <div className={`h-1.5 rounded-full ${progress === 100 ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${progress}%` }}></div>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <Briefcase size={12} /> {emp.designation}
                    </p>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Right Pane */}
        <div className="hidden md:flex flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex-col overflow-hidden">
          {currentSelectedEmployee ? (
            <div className="flex-1 overflow-y-auto flex flex-col">
              <div className="p-8 border-b border-slate-100 bg-gradient-to-br from-slate-50 to-white flex gap-4 items-center">
                <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                  <UserCircle size={32} className="text-blue-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">{currentSelectedEmployee.name}</h2>
                  <p className="text-slate-500 mt-1">{currentSelectedEmployee.email}</p>
                  <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-slate-200 text-slate-700">
                    {currentSelectedEmployee.department || "General Dept"}
                  </span>
                </div>
              </div>

              <div className="p-8 flex-1 bg-slate-50">
                <h3 className="font-bold text-slate-800 mb-4">Onboarding Checklist</h3>
                
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
                  {currentSelectedEmployee.onboardingTasks.map((task: any) => (
                    <div key={task.id} className="flex items-center justify-between p-4 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition group">
                      {editingTaskId === task.id ? (
                        <div className="flex-1 flex items-center gap-2">
                          <input 
                            type="text" 
                            value={editTaskNameValue}
                            onChange={(e) => setEditTaskNameValue(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(task.id)}
                            className="flex-1 border border-slate-300 rounded px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            autoFocus
                          />
                          <button onClick={() => handleSaveEdit(task.id)} disabled={loadingId === task.id} className="p-1.5 text-emerald-600 hover:bg-emerald-100 rounded">
                            <Check size={16} />
                          </button>
                          <button onClick={() => setEditingTaskId(null)} disabled={loadingId === task.id} className="p-1.5 text-slate-400 hover:bg-slate-200 rounded">
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-3">
                            <button 
                              onClick={() => handleToggle(task.id, task.isCompleted)}
                              disabled={loadingId === task.id}
                              className="text-slate-400 hover:text-blue-600 transition disabled:opacity-50"
                            >
                              {task.isCompleted ? <CheckCircle2 className="text-emerald-500" /> : <Circle />}
                            </button>
                            <span className={`text-sm ${task.isCompleted ? 'text-slate-400 line-through' : 'text-slate-700 font-medium'}`}>
                              {task.taskName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {task.isCompleted && task.completedAt && (
                              <span className="text-xs text-slate-400 mr-2">
                                {new Date(task.completedAt).toLocaleDateString()}
                              </span>
                            )}
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                              <button 
                                onClick={() => handleStartEdit(task)}
                                disabled={loadingId === task.id}
                                className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-lg transition"
                                title="Edit Task"
                              >
                                <Pencil size={14} />
                              </button>
                              <button 
                                onClick={() => handleDeleteTask(task.id)}
                                disabled={loadingId === task.id}
                                className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition"
                                title="Delete Task"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddTask} className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Add a new onboarding task..." 
                    value={newTaskName}
                    onChange={(e) => setNewTaskName(e.target.value)}
                    className="flex-1 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                  />
                  <button 
                    type="submit"
                    disabled={loadingId === "new-task" || !newTaskName.trim()}
                    className="bg-slate-800 text-white hover:bg-slate-900 px-4 py-2 rounded-lg font-bold transition flex items-center gap-2 disabled:opacity-50"
                  >
                    <Plus size={16} /> Add Task
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <ClipboardList size={48} className="mb-4 text-slate-200" />
              <p>Select an employee to view their onboarding checklist</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
