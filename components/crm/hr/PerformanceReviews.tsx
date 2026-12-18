'use client';

import React, { useState, useEffect } from 'react';
import { Star, TrendingUp, Award, FileText, Search, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

type Employee = { id: string; name: string; email: string; department: string | null };
type Review = { id: string; employeeName: string; date: string; rating: number; status: string; reviewer: string };

const MOCK_REVIEWS: Review[] = [
  { id: '1', employeeName: 'Alice Johnson', date: '2023-12-01', rating: 4.5, status: 'Completed', reviewer: 'HR Manager' },
  { id: '2', employeeName: 'Bob Smith', date: '2024-06-15', rating: 3.8, status: 'In Progress', reviewer: 'Engineering Lead' },
];

export default function PerformanceReviews() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  
  useEffect(() => {
    fetch('/api/hr/employees').then(res => res.json()).then(setEmployees).catch(() => {});
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Overview Stats */}
      <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Star size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Average Rating</p>
            <h3 className="text-2xl font-bold text-slate-900">4.2 / 5.0</h3>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Reviews Completed</p>
            <h3 className="text-2xl font-bold text-slate-900">128</h3>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Award size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Top Performers</p>
            <h3 className="text-2xl font-bold text-slate-900">15%</h3>
          </div>
        </div>
      </div>

      {/* Main Reviews List */}
      <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden h-[600px] flex flex-col">
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center shrink-0">
          <h2 className="font-semibold text-gray-800">Recent Evaluations</h2>
          <button 
            onClick={() => toast.success('Scheduled a new review cycle')}
            className="flex items-center gap-2 bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus size={16} /> New Review
          </button>
        </div>
        
        <div className="flex-1 overflow-auto p-0">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b border-gray-100 sticky top-0">
              <tr>
                <th className="px-6 py-4 font-semibold">Employee</th>
                <th className="px-6 py-4 font-semibold">Review Date</th>
                <th className="px-6 py-4 font-semibold">Rating</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {MOCK_REVIEWS.map(review => (
                <tr key={review.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">{review.employeeName}</td>
                  <td className="px-6 py-4 text-slate-600">{review.date}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-amber-500">
                      <Star size={14} className="fill-current" />
                      <span className="font-medium text-slate-700 ml-1">{review.rating}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-semibold uppercase ${
                      review.status === 'Completed' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'
                    }`}>
                      {review.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-blue-600 hover:underline">View PDF</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-8 text-center text-slate-400 text-sm italic">
            Note: This module is currently using demonstration data until the Performance schema is added.
          </div>
        </div>
      </div>

      {/* Directory Side Panel */}
      <div className="lg:col-span-1 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden h-[600px] flex flex-col">
        <div className="p-4 border-b border-gray-100 bg-gray-50 shrink-0">
          <h3 className="font-semibold text-gray-800 mb-3">Employee Directory</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input 
              type="text" 
              placeholder="Search to add review..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>
        <div className="flex-1 overflow-auto">
          <ul className="divide-y divide-gray-100">
            {employees.filter(e => e.name.toLowerCase().includes(search.toLowerCase())).map(emp => (
              <li key={emp.id} className="p-3 hover:bg-slate-50 flex justify-between items-center group cursor-pointer transition-colors">
                <div>
                  <p className="text-sm font-medium text-slate-800">{emp.name}</p>
                  <p className="text-xs text-slate-500">{emp.department || 'No Dept'}</p>
                </div>
                <button 
                  title="Upload Review"
                  className="opacity-0 group-hover:opacity-100 p-1.5 bg-blue-50 text-blue-600 rounded transition-opacity hover:bg-blue-100"
                >
                  <FileText size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

    </div>
  );
}
