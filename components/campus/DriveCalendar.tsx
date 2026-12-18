'use client';

import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Users, Building, FileText, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

type Drive = {
  id: string;
  collegeId: string;
  date: string;
  status: string;
  expectedStudents: number;
  actualStudents: number | null;
  notes: string | null;
  requirements: string;
  college: {
    name: string;
    location: string;
    tier: string;
  };
};

export default function DriveCalendar() {
  const [drives, setDrives] = useState<Drive[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDrives();
  }, []);

  const fetchDrives = async () => {
    try {
      const res = await fetch('/api/campus/drives');
      if (res.ok) {
        const data = await res.json();
        setDrives(data);
      }
    } catch (error) {
      toast.error('Failed to fetch drives');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) return <div className="flex h-64 items-center justify-center">Loading Drives...</div>;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        {drives.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <CalendarIcon className="h-10 w-10 text-gray-300 mb-3" />
            <h3 className="text-lg font-medium text-gray-900">No Drives Scheduled</h3>
            <p className="text-sm text-gray-500">Plan a campus recruitment drive to start finding fresh talent.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50/80 text-xs font-semibold uppercase text-gray-500 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">College</th>
                  <th className="px-6 py-4">Students (Exp/Act)</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {drives.map((drive) => (
                  <tr key={drive.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center font-medium text-gray-900">
                        <CalendarIcon className="mr-2 h-4 w-4 text-blue-500" />
                        {new Date(drive.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-900">{drive.college.name}</span>
                        <div className="flex items-center text-xs text-gray-500 mt-1 gap-2">
                          <span className="flex items-center"><Building className="mr-1 h-3 w-3" />{drive.college.location}</span>
                          <span className="bg-gray-100 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold">{drive.college.tier}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-center justify-center bg-gray-50 border border-gray-200 rounded px-3 py-1">
                          <span className="text-xs text-gray-400 font-medium">Expected</span>
                          <span className="font-bold text-gray-700">{drive.expectedStudents}</span>
                        </div>
                        {drive.status === 'completed' && drive.actualStudents !== null && (
                          <div className="flex flex-col items-center justify-center bg-emerald-50 border border-emerald-200 rounded px-3 py-1">
                            <span className="text-xs text-emerald-600 font-medium">Turnout</span>
                            <span className="font-bold text-emerald-700">{drive.actualStudents}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusColor(drive.status)} capitalize flex items-center w-max`}>
                        {drive.status === 'completed' && <CheckCircle2 className="mr-1 h-3 w-3" />}
                        {drive.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 max-w-[200px] truncate">
                      {drive.notes ? (
                        <div className="flex items-center text-gray-600" title={drive.notes}>
                          <FileText className="mr-1.5 h-4 w-4 text-gray-400 flex-shrink-0" />
                          <span className="truncate">{drive.notes}</span>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic text-xs">No notes</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
