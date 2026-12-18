"use client";
import { useState } from "react";
import { Search, UserPlus, Users, Briefcase, Mail, Phone, ShieldBan, CheckCircle2 } from "lucide-react";
import { createEmployee, updateEmployeeStatus } from "./actions";
import { CRM_HIERARCHY } from "@/lib/crmHierarchy";
import ShiftConfigSelector from "@/components/crm/common/ShiftConfigSelector";

export default function EmployeeDatabaseClient({ employees }: { employees: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    designation: "",
    department: "",
    team: "",
    password: "",
    autoLogoutEnabled: true,
    autoLogoutMinutes: 2,
    shiftStartTime: "auto",
    shiftEndTime: "auto",
    gracePeriodMinutes: 15,
  });

  const filteredEmployees = employees.filter(e => 
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (e.designation || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (e.department || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await createEmployee(formData);
    setLoading(false);
    setShowForm(false);
    setFormData({
      name: "",
      email: "",
      phone: "",
      designation: "",
      department: "",
      team: "",
      password: "",
      autoLogoutEnabled: true,
      autoLogoutMinutes: 2,
      shiftStartTime: "auto",
      shiftEndTime: "auto",
      gracePeriodMinutes: 15,
    });
    window.location.reload();
  };

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    if (!confirm(`Are you sure you want to ${currentStatus ? 'Deactivate' : 'Activate'} this employee?`)) return;
    setLoadingId(id);
    await updateEmployeeStatus(id, !currentStatus);
    setLoadingId(null);
    window.location.reload();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="text-blue-600" /> Employee Database
          </h1>
          <p className="text-gray-500 mt-1">Manage all internal CRM users and staff members.</p>
        </div>
        
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search employees..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 w-64 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <button 
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2"
          >
            <UserPlus size={16} /> Add Employee
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex-1 overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-bold">Employee Name</th>
                <th className="px-6 py-4 font-bold">Role / Designation</th>
                <th className="px-6 py-4 font-bold">Department</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                    No employees found.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map(emp => (
                  <tr key={emp.id} className={`transition ${emp.isActive ? 'hover:bg-slate-50' : 'bg-slate-50 opacity-70'}`}>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800">{emp.name}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><Mail size={12} /> {emp.email}</span>
                        {emp.phone && <span className="flex items-center gap-1"><Phone size={12} /> {emp.phone}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-700">{emp.designation || "Not Assigned"}</p>
                      <p className="text-xs text-slate-500 mt-0.5">System Role: <span className="font-mono bg-slate-200 px-1 rounded">{emp.role}</span></p>
                    </td>
                    <td className="px-6 py-4 text-slate-600 flex items-center gap-2">
                      <Briefcase size={14} className="text-slate-400" /> {emp.department || "General"}
                    </td>
                    <td className="px-6 py-4">
                      {emp.isActive ? (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-emerald-100 text-emerald-700 flex items-center gap-1 w-max">
                          <CheckCircle2 size={12} /> Active
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-red-100 text-red-700 flex items-center gap-1 w-max">
                          <ShieldBan size={12} /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => toggleStatus(emp.id, emp.isActive)}
                        disabled={loadingId === emp.id}
                        className={`px-3 py-1.5 rounded text-xs font-bold transition disabled:opacity-50 ${
                          emp.isActive ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        }`}
                      >
                        {emp.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-[0_0_40px_rgba(0,180,255,0.15)] w-full max-w-[420px] overflow-hidden relative">
            <div className="p-8 pb-4">
              <h2 className="text-xl font-bold text-[#0a1930] flex items-center gap-2">
                <span className="text-xl font-normal">+</span> Add New Employee
              </h2>
            </div>
            <form onSubmit={handleCreate} className="px-8 pb-8 space-y-5">
              
              <div className="border-b border-transparent focus-within:border-blue-500 transition-colors">
                <input 
                  required 
                  type="text" 
                  placeholder="Full Name *"
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  className="w-full bg-transparent py-2 text-[#1e293b] placeholder:text-[#1e293b] text-[15px] focus:outline-none" 
                />
              </div>

              <div className="border-b border-transparent focus-within:border-blue-500 transition-colors">
                <input 
                  required 
                  type="email" 
                  placeholder="Email Address *"
                  value={formData.email} 
                  onChange={e => setFormData({...formData, email: e.target.value})} 
                  className="w-full bg-transparent py-2 text-[#1e293b] placeholder:text-[#1e293b] text-[15px] focus:outline-none" 
                />
              </div>

              <div className="border-b border-transparent focus-within:border-blue-500 transition-colors">
                <input 
                  required 
                  type="password" 
                  placeholder="Password *"
                  value={formData.password} 
                  onChange={e => setFormData({...formData, password: e.target.value})} 
                  className="w-full bg-transparent py-2 text-[#1e293b] placeholder:text-[#1e293b] text-[15px] focus:outline-none" 
                />
              </div>

              <div className="border-b border-transparent focus-within:border-blue-500 transition-colors pt-2">
                <label className="block text-[#1e293b] text-[15px] mb-1">Department / Workspace *</label>
                <select 
                  required
                  value={formData.department} 
                  onChange={e => setFormData({...formData, department: e.target.value, team: "", designation: ""})} 
                  className="w-full bg-transparent pb-2 text-[#1e293b] text-[15px] focus:outline-none cursor-pointer appearance-none"
                  style={{ backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%231e293b%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right .5rem top 50%', backgroundSize: '.65rem auto' }}
                >
                  <option value="">Select Department...</option>
                  {Object.values(CRM_HIERARCHY).map(dept => (
                    <option key={dept.label} value={dept.label}>{dept.label}</option>
                  ))}
                </select>
              </div>

              {formData.department && (
                <div className="border-b border-transparent focus-within:border-blue-500 transition-colors pt-2">
                  <select 
                    required
                    value={formData.team} 
                    onChange={e => setFormData({...formData, team: e.target.value, designation: ""})} 
                    className="w-full bg-transparent py-2 text-[#1e293b] text-[15px] focus:outline-none cursor-pointer appearance-none"
                    style={{ backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%231e293b%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right .5rem top 50%', backgroundSize: '.65rem auto' }}
                  >
                    <option value="">Team * Select Team...</option>
                    {Object.values(Object.values(CRM_HIERARCHY).find(d => d.label === formData.department)?.teams || {}).map(team => (
                      <option key={team.label} value={team.label}>{team.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {formData.team && (
                <div className="border-b border-transparent focus-within:border-blue-500 transition-colors pt-2">
                  <select 
                    required
                    value={formData.designation} 
                    onChange={e => setFormData({...formData, designation: e.target.value})} 
                    className="w-full bg-transparent py-2 text-[#1e293b] text-[15px] focus:outline-none cursor-pointer appearance-none"
                    style={{ backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%231e293b%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right .5rem top 50%', backgroundSize: '.65rem auto' }}
                  >
                    <option value="">Designation * Select Designation...</option>
                    {Object.values(Object.values(CRM_HIERARCHY).find(d => d.label === formData.department)?.teams || {}).find(t => t.label === formData.team)?.designations.map(desig => (
                      <option key={desig} value={desig}>{desig}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="border-b border-transparent focus-within:border-blue-500 transition-colors">
                <input 
                  type="tel" 
                  placeholder="Phone"
                  value={formData.phone} 
                  onChange={e => setFormData({...formData, phone: e.target.value})} 
                  className="w-full bg-transparent py-2 text-[#1e293b] placeholder:text-[#1e293b] text-[15px] focus:outline-none" 
                />
              </div>

              {/* Shift Timing & Grace Period */}
              <div className="mt-6">
                <ShiftConfigSelector
                  shiftStartTime={formData.shiftStartTime}
                  shiftEndTime={formData.shiftEndTime}
                  gracePeriodMinutes={formData.gracePeriodMinutes}
                  onChange={(updates) => setFormData({ ...formData, ...updates })}
                />
              </div>

              {/* Inactivity Auto Logout */}
              <div className="mt-4 border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-[14px] text-[#1e293b] font-medium">Inactivity Auto Logout</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formData.autoLogoutEnabled
                        ? `Auto logout after ${formData.autoLogoutMinutes || 2} min of inactivity`
                        : 'Inactivity auto logout disabled'}
                    </p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setFormData({ ...formData, autoLogoutEnabled: !formData.autoLogoutEnabled })}
                    className={`w-12 h-6 rounded-full transition-colors relative flex items-center ${formData.autoLogoutEnabled ? 'bg-[#1d4ed8]' : 'bg-slate-300'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full absolute shadow-sm transition-transform ${formData.autoLogoutEnabled ? 'translate-x-7' : 'translate-x-1'}`}></div>
                  </button>
                </div>

                {formData.autoLogoutEnabled && (
                  <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
                    <label className="text-xs font-semibold text-slate-700 shrink-0">Duration (mins):</label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={formData.autoLogoutMinutes || 2}
                      onChange={e => setFormData({ ...formData, autoLogoutMinutes: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                      className="w-20 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500"
                    />
                    <div className="flex items-center gap-1">
                      {[2, 5, 10, 15].map(m => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setFormData({ ...formData, autoLogoutMinutes: m })}
                          className={`px-2 py-1 text-[11px] rounded-lg font-bold border ${formData.autoLogoutMinutes === m ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                        >
                          {m}m
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-6 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setShowForm(false)} 
                  className="px-4 py-3 text-[15px] font-medium text-slate-500 hover:text-slate-800 transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={loading} 
                  className="flex-1 py-3.5 text-[16px] font-medium text-white bg-gradient-to-r from-[#031b4e] to-[#00a8e8] hover:opacity-90 transition disabled:opacity-50"
                >
                  {loading ? "Creating..." : "Create Employee Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
