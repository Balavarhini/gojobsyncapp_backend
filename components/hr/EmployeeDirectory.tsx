'use client';

import React, { useState, useEffect } from 'react';
import { Mail, Phone, Building, Briefcase, Search } from 'lucide-react';

type Employee = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string;
  department: string | null;
  team: string | null;
  designation: string | null;
  avatar: string | null;
};

export default function EmployeeDirectory() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await fetch('/api/hr/employees');
        if (res.ok) {
          const data = await res.json();
          setEmployees(data);
        }
      } catch (error) {
        console.error('Failed to fetch employees', error);
      } finally {
        setLoading(false);
      }
    };
    fetchEmployees();
  }, []);

  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (emp.department && emp.department.toLowerCase().includes(searchTerm.toLowerCase())) ||
    emp.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading Directory...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="relative w-full max-w-md">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="Search employees by name, email, role or department..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredEmployees.map((emp) => (
          <div key={emp.id} className="group relative flex flex-col items-center rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm transition-all hover:border-blue-300 hover:shadow-md">
            <div className="mb-4 inline-flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 shadow-inner">
              {emp.avatar ? (
                <img src={emp.avatar} alt={emp.name} className="h-full w-full rounded-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-blue-700">{emp.name.charAt(0).toUpperCase()}</span>
              )}
            </div>
            
            <h3 className="mb-1 text-lg font-bold text-gray-900 group-hover:text-blue-700">{emp.name}</h3>
            
            <span className="mb-3 inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 capitalize">
              {emp.designation || (emp.role || 'employee').replace(/_/g, ' ')}
            </span>

            <div className="w-full space-y-2 border-t border-gray-100 pt-4 text-left text-sm text-gray-600">
              {emp.designation && (
                <div className="flex items-center">
                  <Briefcase className="mr-2 h-4 w-4 text-gray-400" />
                  <span className="truncate" title={emp.designation}>{emp.designation}</span>
                </div>
              )}
              {emp.department && (
                <div className="flex items-center">
                  <Building className="mr-2 h-4 w-4 text-gray-400" />
                  <span className="truncate" title={emp.department}>{emp.department}</span>
                </div>
              )}
              <div className="flex items-center">
                <Mail className="mr-2 h-4 w-4 text-gray-400" />
                <a href={`mailto:${emp.email}`} className="truncate hover:text-blue-600" title={emp.email}>{emp.email}</a>
              </div>
              {emp.phone && (
                <div className="flex items-center">
                  <Phone className="mr-2 h-4 w-4 text-gray-400" />
                  <a href={`tel:${emp.phone}`} className="hover:text-blue-600">{emp.phone}</a>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredEmployees.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 py-12">
          <Search className="mb-2 h-8 w-8 text-gray-400" />
          <p className="text-gray-500">No employees found matching "{searchTerm}"</p>
        </div>
      )}
    </div>
  );
}
