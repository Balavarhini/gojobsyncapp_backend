'use client';

import React, { useState, useEffect } from 'react';
import { GraduationCap, MapPin, Phone, Mail, User, Building, Search } from 'lucide-react';
import toast from 'react-hot-toast';

type College = {
  id: string;
  name: string;
  location: string;
  contactPerson: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  tier: string;
  status: string;
  _count: {
    drives: number;
  };
};

export default function CollegeDirectory() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchColleges();
  }, []);

  const fetchColleges = async () => {
    try {
      const res = await fetch('/api/campus/colleges');
      if (res.ok) {
        const data = await res.json();
        setColleges(data);
      }
    } catch (error) {
      toast.error('Failed to fetch colleges');
    } finally {
      setLoading(false);
    }
  };

  const filteredColleges = colleges.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading Colleges...</div>;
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
            placeholder="Search colleges by name or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredColleges.map((college) => (
          <div key={college.id} className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden hover:shadow-md transition-shadow">
            <div className="p-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Building className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-gray-900 truncate" title={college.name}>
                    {college.name}
                  </h3>
                  <div className="flex items-center text-sm text-gray-500 mt-1">
                    <MapPin className="mr-1 h-3.5 w-3.5" />
                    <span className="truncate">{college.location}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-3 rounded-lg bg-gray-50 p-4 border border-gray-100">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 font-medium">Placement Tier</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${
                    college.tier === 'Tier 1' ? 'bg-purple-100 text-purple-700' :
                    college.tier === 'Tier 2' ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-700'
                  }`}>
                    {college.tier}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm border-t border-gray-200/60 pt-3">
                  <span className="text-gray-500 font-medium">Drives Conducted</span>
                  <span className="font-semibold text-gray-900 flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-gray-400" />
                    {college._count.drives}
                  </span>
                </div>
              </div>

              <div className="mt-5 border-t border-gray-100 pt-4">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Placement Coordinator</h4>
                {college.contactPerson ? (
                  <div className="space-y-2">
                    <div className="flex items-center text-sm font-medium text-gray-900">
                      <User className="mr-2 h-4 w-4 text-gray-400" />
                      {college.contactPerson}
                    </div>
                    {college.contactPhone && (
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="mr-2 h-4 w-4 text-gray-400" />
                        {college.contactPhone}
                      </div>
                    )}
                    {college.contactEmail && (
                      <div className="flex items-center text-sm text-gray-600 truncate">
                        <Mail className="mr-2 h-4 w-4 text-gray-400" />
                        <a href={`mailto:${college.contactEmail}`} className="hover:text-blue-600 truncate">{college.contactEmail}</a>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 italic">No contact details added.</p>
                )}
              </div>
            </div>
          </div>
        ))}

        {filteredColleges.length === 0 && (
          <div className="col-span-full py-12 text-center border-2 border-dashed border-gray-200 rounded-xl">
            <Building className="mx-auto h-12 w-12 text-gray-300" />
            <h3 className="mt-2 text-sm font-semibold text-gray-900">No colleges found</h3>
            <p className="mt-1 text-sm text-gray-500">Add a new college to start planning drives.</p>
          </div>
        )}
      </div>
    </div>
  );
}
