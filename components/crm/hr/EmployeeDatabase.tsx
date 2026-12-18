'use client';

import React, { useState, useEffect } from 'react';
import { Search, UserCog, UserMinus, UserCheck, Shield, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

type Employee = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string;
  department: string | null;
  designation: string | null;
  isActive: boolean;
  createdAt: string;
};

export default function EmployeeDatabase() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchEmployees();
  }, [search]);

  const fetchEmployees = async () => {
    try {
      const res = await fetch(`/api/hr/employees?search=${search}`);
      if (res.ok) {
        setEmployees(await res.json());
      }
    } catch (error) {
      toast.error('Failed to fetch employees');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id: string, action: string, role?: string) => {
    if (action === 'deactivate' && !window.confirm('Are you sure you want to deactivate this account?')) return;
    
    try {
      const res = await fetch('/api/hr/employees', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: id, action, role })
      });

      if (res.ok) {
        toast.success(`Employee ${action}d successfully`);
        fetchEmployees();
      } else {
        toast.error('Failed to update employee');
      }
    } catch (error) {
      toast.error('Failed to process action');
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[700px]">
      <div className="p-4 border-b border-gray-100 bg-gray-50 shrink-0 flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="font-semibold text-gray-800">Employee Directory</h2>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text" 
            placeholder="Search by name, email, or role..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>
      
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex justify-center items-center h-64 text-slate-500">Loading directory...</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b border-gray-100 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-4 font-semibold">Employee</th>
                <th className="px-6 py-4 font-semibold">Role</th>
                <th className="px-6 py-4 font-semibold">Department</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">No employees found.</td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                          {emp.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{emp.name}</p>
                          <p className="text-xs text-slate-500">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <Shield size={14} className="text-slate-400" />
                        <span className="capitalize">{emp.role.replace('_', ' ')}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {emp.designation ? `${emp.designation} (${emp.department || 'N/A'})` : '-'}
                    </td>
                    <td className="px-6 py-4">
                      {emp.isActive ? (
                        <span className="px-2 py-1 bg-green-50 text-green-700 rounded text-xs font-semibold uppercase">Active</span>
                      ) : (
                        <span className="px-2 py-1 bg-red-50 text-red-700 rounded text-xs font-semibold uppercase">Inactive</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {emp.isActive ? (
                        <button 
                          onClick={() => handleAction(emp.id, 'deactivate')}
                          className="text-red-600 hover:bg-red-50 p-2 rounded-md transition-colors"
                          title="Deactivate Account"
                        >
                          <UserMinus size={18} />
                        </button>
                      ) : (
                        <button 
                          onClick={() => handleAction(emp.id, 'activate')}
                          className="text-green-600 hover:bg-green-50 p-2 rounded-md transition-colors"
                          title="Activate Account"
                        >
                          <UserCheck size={18} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
