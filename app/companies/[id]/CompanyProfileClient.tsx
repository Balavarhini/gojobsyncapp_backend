'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { MapPin, ExternalLink, Briefcase, BadgeCheck, ArrowLeft } from 'lucide-react';
import type { PublicCompanyDetail } from '@/lib/publicCompanies';

const ProfileLogo = ({ company }: { company: PublicCompanyDetail }) => {
  const [error, setError] = useState(false);

  if (!company.logoUrl || error) {
    return (
      <div className={`w-24 h-24 md:w-28 md:h-28 bg-gradient-to-br ${company.color} rounded-2xl flex items-center justify-center text-white text-4xl md:text-5xl font-extrabold shadow-inner`}>
        {company.initial}
      </div>
    );
  }

  return (
    <div className="w-24 h-24 md:w-28 md:h-28 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-gray-100 overflow-hidden p-2">
      <img
        src={company.logoUrl}
        alt={company.name}
        className="w-full h-full object-contain rounded-xl"
        onError={() => setError(true)}
      />
    </div>
  );
};

export default function CompanyProfileClient({ company }: { company: PublicCompanyDetail }) {
  const [activeTab, setActiveTab] = useState<'overview' | 'jobs'>('overview');

  return (
    <main className="min-h-screen bg-[#F8FAFC] font-sans pb-20 transition-colors duration-300">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28">
        <div className="mb-4">
          <Link href="/companies" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#4F46E5] transition-colors">
            <ArrowLeft size={15} /> Back to Companies
          </Link>
        </div>

        {/* TOP CARD */}
        <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 overflow-hidden mb-6">
          <div className="h-32 md:h-40 bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#4F46E5] w-full" />

          <div className="px-6 md:px-8 pb-0 relative">
            <div className="absolute -top-12 md:-top-16 left-6 md:left-8 bg-white p-1.5 rounded-3xl shadow-sm border border-gray-100">
              <ProfileLogo company={company} />
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between mt-16 md:mt-4 ml-0 md:ml-36">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-3xl font-extrabold text-[#0F172A]">{company.name}</h1>
                  {company.isVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      <BadgeCheck size={13} className="text-emerald-600" />
                      Verified Partner
                    </span>
                  )}
                </div>
                <p className="text-gray-500 mt-1 text-sm font-medium">{company.industry}</p>
                <div className="flex items-center gap-4 mt-2.5 text-xs font-semibold">
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <MapPin size={14} className="text-[#2563EB]" /> {company.location}
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <Briefcase size={14} className="text-[#4F46E5]" /> {company.jobsCount} Open {company.jobsCount === 1 ? 'Role' : 'Roles'}
                  </div>
                </div>
              </div>

              {company.website && (
                <div className="mt-6 md:mt-0 self-start md:self-center">
                  <a
                    href={`https://${company.website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Website <ExternalLink size={14} className="text-gray-400" />
                  </a>
                </div>
              )}
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-8 mt-8 border-b border-gray-100">
              <button
                onClick={() => setActiveTab('overview')}
                className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'overview'
                    ? 'text-[#4F46E5] border-[#4F46E5]'
                    : 'text-gray-500 hover:text-gray-700 border-transparent'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('jobs')}
                className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'jobs'
                    ? 'text-[#4F46E5] border-[#4F46E5]'
                    : 'text-gray-500 hover:text-gray-700 border-transparent'
                }`}
              >
                Open Jobs ({company.jobsList.length})
              </button>
            </div>
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="w-full lg:w-[65%] space-y-6">
              <div className="bg-white rounded-2xl p-6 md:p-8 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100">
                <h2 className="text-xl font-extrabold text-[#0F172A] mb-4">About {company.name}</h2>
                <p className="text-gray-600 leading-relaxed text-sm md:text-[15px] font-medium whitespace-pre-line">
                  {company.about}
                </p>
              </div>
            </div>

            <div className="w-full lg:w-[35%]">
              <div className="bg-white rounded-2xl p-6 md:p-8 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100">
                <h2 className="text-lg font-extrabold text-[#0F172A] mb-6">Company Details</h2>
                <div className="space-y-4 text-sm font-medium">
                  <div className="flex justify-between gap-4 border-b border-gray-100 pb-3">
                    <span className="text-gray-500">Industry</span>
                    <span className="font-bold text-[#0F172A] text-right">{company.industry}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-gray-100 pb-3">
                    <span className="text-gray-500">Location</span>
                    <span className="font-bold text-[#0F172A] text-right">{company.location}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-gray-100 pb-3">
                    <span className="text-gray-500">Active Openings</span>
                    <span className="font-bold text-[#4F46E5]">{company.jobsList.length}</span>
                  </div>
                  <div className="flex justify-between gap-4 pb-1">
                    <span className="text-gray-500">Partner Since</span>
                    <span className="font-bold text-[#0F172A]">{company.joinedYear}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Jobs Tab */}
        {activeTab === 'jobs' && (
          <div className="bg-white rounded-2xl p-6 md:p-8 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100">
            <h2 className="text-2xl font-extrabold text-[#0F172A] mb-6 flex items-center gap-2">
              Open Roles at {company.name}
            </h2>
            {company.jobsList.length === 0 ? (
              <div className="text-center py-12 text-slate-500 font-medium">
                No active job openings listed right now. Check back soon!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {company.jobsList.map((job) => (
                  <div key={job.id} className="border border-gray-100 rounded-2xl p-5 hover:border-[#6366F1] hover:shadow-md transition-all group">
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <h3 className="font-bold text-lg text-[#0F172A] group-hover:text-[#4F46E5] transition-colors">
                        {job.title}
                      </h3>
                      <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-md shrink-0">
                        Open
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm text-gray-500 mb-4 font-medium">
                      <span className="flex items-center gap-1.5"><Briefcase size={14} /> {job.jobType}</span>
                      <span className="flex items-center gap-1.5"><MapPin size={14} /> {job.location}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-4">
                      <span>Exp: {job.experience}</span>
                      <span>{job.salaryRange}</span>
                    </div>
                    <Link
                      href={`/careers/jobs/${job.id}`}
                      className="block text-center w-full py-2.5 bg-[#F8FAFC] text-[#0F172A] font-bold rounded-xl group-hover:bg-[#4F46E5] group-hover:text-white transition-colors"
                    >
                      View Details & Apply
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
