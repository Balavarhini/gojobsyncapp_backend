'use client';

import React, { useState, useEffect } from 'react';
import { Search, Building2, Phone, Mail, CheckCircle, XCircle, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';

type Employer = {
  id: string;
  companyName: string;
  contactPerson: string;
  contactPhone: string;
  email: string;
  industry: string;
  isVerified: boolean;
  createdAt: string;
  _count: { jobs: number };
};

export default function EmployerTable() {
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchEmployers();
  }, []);

  const fetchEmployers = async () => {
    try {
      const res = await fetch('/api/employers');
      if (res.ok) {
        const data = await res.json();
        setEmployers(data);
      }
    } catch (error) {
      toast.error('Failed to fetch employers');
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployers = employers.filter(emp => 
    emp.companyName.toLowerCase().includes(search.toLowerCase()) ||
    emp.contactPerson.toLowerCase().includes(search.toLowerCase()) ||
    emp.email.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading Employers...</div>;
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center">
          <Building2 className="mr-2 h-5 w-5 text-gray-500" />
          Employer Directory
        </h2>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search employers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64 rounded-md border border-gray-300 pl-9 pr-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600">
          <thead className="bg-gray-50 text-xs uppercase text-gray-700">
            <tr>
              <th className="px-6 py-4 font-medium">Company Details</th>
              <th className="px-6 py-4 font-medium">Contact Person</th>
              <th className="px-6 py-4 font-medium">Industry</th>
              <th className="px-6 py-4 font-medium text-center">Jobs Posted</th>
              <th className="px-6 py-4 font-medium text-center">Status</th>
              <th className="px-6 py-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredEmployers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                  No employers found matching "{search}"
                </td>
              </tr>
            ) : (
              filteredEmployers.map((emp) => (
                <tr key={emp.id} className="hover:bg-gray-50/50">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">{emp.companyName}</div>
                    <div className="mt-1 flex items-center text-xs text-gray-500">
                      <Mail className="mr-1 h-3 w-3" /> {emp.email}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-gray-900">{emp.contactPerson}</div>
                    <div className="mt-1 flex items-center text-xs text-gray-500">
                      <Phone className="mr-1 h-3 w-3" /> {emp.contactPhone}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                      {emp.industry}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center font-medium text-gray-900">
                      <Briefcase className="mr-1.5 h-4 w-4 text-gray-400" />
                      {emp._count.jobs}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {emp.isVerified ? (
                      <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                        <CheckCircle className="mr-1 h-3 w-3" /> Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-700">
                        <XCircle className="mr-1 h-3 w-3" /> Unverified
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-sm font-medium text-blue-600 hover:text-blue-800">
                      View Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
