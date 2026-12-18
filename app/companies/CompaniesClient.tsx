'use client';
import React, { useState, useMemo } from 'react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import Link from 'next/link';
import { ChevronDown, Search, MapPin, X, BadgeCheck } from 'lucide-react';
import type { PublicCompanyItem } from '@/lib/publicCompanies';

const CompanyLogo = ({ company }: { company: PublicCompanyItem }) => {
  const [error, setError] = useState(false);

  if (!company.logoUrl || error) {
    return (
      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${company.color} text-white font-extrabold flex items-center justify-center text-2xl mb-5 shadow-md group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}>
        {company.initial}
      </div>
    );
  }

  return (
    <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center mb-5 shadow-sm border border-gray-100 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 overflow-hidden p-1.5">
      <img
        src={company.logoUrl}
        alt={company.name}
        className="w-full h-full object-contain rounded-xl"
        onError={() => setError(true)}
      />
    </div>
  );
};

export default function CompaniesClient({ companies }: { companies: PublicCompanyItem[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [showIndustryDropdown, setShowIndustryDropdown] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const industries = useMemo(() => Array.from(new Set(companies.map(c => c.industry))).sort(), [companies]);
  const locations = useMemo(() => Array.from(new Set(companies.map(c => c.location))).sort(), [companies]);

  const filteredCompanies = useMemo(() => {
    return companies.filter(c => {
      const q = searchQuery.trim().toLowerCase();
      const matchesName = !q || c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q);
      const matchesIndustry = industry ? c.industry === industry : true;
      const matchesLocation = location ? c.location === location : true;
      return matchesName && matchesIndustry && matchesLocation;
    });
  }, [companies, searchQuery, industry, location]);

  const displayedCompanies = showAll ? filteredCompanies : filteredCompanies.slice(0, 12);

  return (
    <main className="min-h-screen bg-white dark:bg-[#0B0B14] font-sans overflow-x-hidden pt-20 transition-colors duration-300">
      <Navbar />

      {/* Hero Section */}
      <section className="bg-[#2563EB]/5 dark:bg-[#0E0E18] pt-16 pb-16 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="max-w-3xl mx-auto text-center mb-12">
            <div>
              <div className="text-[#2563EB] font-bold text-xs tracking-widest uppercase mb-4">
                COMPANIES ON GOJOBSYNC
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-[#10203A] dark:text-[#F8FAFC] leading-[1.1] mb-6">
                Where Talent Meets Industry
              </h1>
              <p className="text-gray-600 dark:text-[#94A3B8] text-lg mb-8 max-w-2xl mx-auto">
                Discover companies, explore their opportunities, and find where your career move could take you.
              </p>
              
              {/* Search Bar */}
              <div className="bg-white dark:bg-[#011a3b] rounded-full p-2 flex flex-col md:flex-row items-center gap-2 shadow-lg w-full max-w-3xl mx-auto relative text-left">
                <div className="flex-1 flex items-center px-4 py-2 border-b md:border-b-0 md:border-r border-gray-100 dark:border-white/10 w-full">
                  <Search className="w-5 h-5 text-gray-400 mr-2" />
                  <input 
                    type="text" 
                    placeholder="Search companies by name" 
                    className="w-full bg-transparent border-none focus:ring-0 text-sm text-gray-700 dark:text-gray-300 outline-none" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                
                {/* Industry Dropdown */}
                <div className="relative flex-1">
                  <div 
                    className="flex items-center justify-between px-4 py-2 border-b md:border-b-0 md:border-r border-gray-100 dark:border-white/10 w-full cursor-pointer"
                    onClick={() => { setShowIndustryDropdown(!showIndustryDropdown); setShowLocationDropdown(false); }}
                  >
                    <span className="text-sm text-gray-800 dark:text-gray-200 font-medium truncate">
                      {industry || 'Industry'}
                    </span>
                    {industry ? (
                      <X className="w-4 h-4 text-gray-400 hover:text-red-500 transition-colors" onClick={(e) => { e.stopPropagation(); setIndustry(''); }} />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  {showIndustryDropdown && (
                    <div className="absolute top-full left-0 mt-2 w-full bg-white dark:bg-[#011a3b] border border-gray-100 dark:border-white/10 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto">
                      <div 
                        className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer text-sm text-gray-700 dark:text-gray-300"
                        onClick={() => { setIndustry(''); setShowIndustryDropdown(false); }}
                      >
                        All Industries
                      </div>
                      {industries.map((ind) => (
                        <div 
                          key={ind}
                          className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer text-sm text-gray-700 dark:text-gray-300"
                          onClick={() => { setIndustry(ind); setShowIndustryDropdown(false); }}
                        >
                          {ind}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Location Dropdown */}
                <div className="relative flex-1">
                  <div 
                    className="flex items-center justify-between px-4 py-2 w-full cursor-pointer"
                    onClick={() => { setShowLocationDropdown(!showLocationDropdown); setShowIndustryDropdown(false); }}
                  >
                    <span className="text-sm text-gray-800 dark:text-gray-200 font-medium truncate">
                      {location || 'Location'}
                    </span>
                    {location ? (
                      <X className="w-4 h-4 text-gray-400 hover:text-red-500 transition-colors" onClick={(e) => { e.stopPropagation(); setLocation(''); }} />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  {showLocationDropdown && (
                    <div className="absolute top-full left-0 mt-2 w-full bg-white dark:bg-[#011a3b] border border-gray-100 dark:border-white/10 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto">
                      <div 
                        className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer text-sm text-gray-700 dark:text-gray-300"
                        onClick={() => { setLocation(''); setShowLocationDropdown(false); }}
                      >
                        All Locations
                      </div>
                      {locations.map((loc) => (
                        <div 
                          key={loc}
                          className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer text-sm text-gray-700 dark:text-gray-300"
                          onClick={() => { setLocation(loc); setShowLocationDropdown(false); }}
                        >
                          {loc}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => {
                    document.getElementById('companies-list')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="bg-[#2563EB] hover:bg-[#023E8A] text-white p-3 rounded-full md:rounded-[0.8rem] transition-colors w-full md:w-auto flex justify-center shadow-md cursor-pointer"
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
          
          {/* Bottom Banner */}
          <div className="mt-12 pb-16 border-b border-gray-200 dark:border-white/10 relative z-10">
            <div className="bg-gradient-to-r from-[#2563EB]/10 via-[#60A5FA]/10 to-[#2563EB]/10 dark:from-[#2563EB]/20 dark:via-[#60A5FA]/20 dark:to-[#2563EB]/20 rounded-[2rem] p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-8 border border-[#2563EB]/20 dark:border-[#2563EB]/40 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#60A5FA]/20 to-transparent rounded-full blur-3xl -z-10 transform translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-[#2563EB]/20 to-transparent rounded-full blur-3xl -z-10 transform -translate-x-1/2 translate-y-1/2"></div>
              
              <div className="flex flex-col md:flex-row items-start md:items-center gap-6 w-full z-10">
                <div className="bg-white dark:bg-[#12121E] p-5 rounded-2xl shadow-md border border-gray-100 dark:border-white/10 flex-shrink-0 relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-[#2563EB] to-[#60A5FA] opacity-10 rounded-2xl blur-sm"></div>
                  <svg className="w-10 h-10 text-[#2563EB] dark:text-[#60A5FA] relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-[#10203A] dark:text-[#F8FAFC] mb-2">Are you hiring?</h3>
                  <p className="text-gray-600 dark:text-[#94A3B8] text-base leading-relaxed max-w-2xl font-medium">
                    Find the right talent for your team. Post jobs, manage applications and build your employer brand on GoJobSync.
                  </p>
                </div>
              </div>
              <Link href="/post-job" className="flex-shrink-0 w-full md:w-auto z-10">
                <button className="w-full md:w-auto bg-gradient-to-r from-[#2563EB] to-[#60A5FA] hover:from-[#023E8A] hover:to-[#2563EB] text-white font-bold py-4 px-10 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 flex items-center justify-center gap-2 whitespace-nowrap">
                  Post a Job
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Partner Companies Section */}
      <section id="companies-list" className="bg-gray-50/50 dark:bg-[#0B0B14] py-16 transition-colors duration-300 relative" onClick={() => { setShowIndustryDropdown(false); setShowLocationDropdown(false); }}>
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-gray-200 dark:via-white/10 to-transparent"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-10 gap-4">
            <div>
              <span className="inline-block px-4 py-1.5 bg-[#2563EB]/10 text-[#2563EB] font-bold text-xs tracking-widest uppercase rounded-full mb-3">
                Partner Network
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#10203A]">
                {companies.length} Registered {companies.length === 1 ? 'Company' : 'Companies'}
              </h2>
            </div>
            {filteredCompanies.length > 12 && (
              <button
                type="button"
                onClick={() => setShowAll(!showAll)}
                className="text-sm font-bold text-[#4F46E5] hover:text-[#6366F1] flex items-center gap-1 group px-4 py-2 bg-white rounded-full shadow-sm hover:shadow-md transition-all border border-gray-200 cursor-pointer"
              >
                {showAll ? 'Show fewer' : `View all ${filteredCompanies.length} companies`} <span className="group-hover:translate-x-1 transition-transform">&rarr;</span>
              </button>
            )}
          </div>
          
          {filteredCompanies.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-gray-100">
              <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-[#10203A] mb-2">No companies found</h3>
              <p className="text-gray-500">Try adjusting your search criteria</p>
              <button 
                onClick={() => { setSearchQuery(''); setIndustry(''); setLocation(''); }}
                className="mt-6 bg-[#2563EB] text-white px-6 py-2 rounded-lg hover:bg-[#023E8A] transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {displayedCompanies.map((company) => (
                <div key={company.id} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-1.5 transition-all duration-300 group flex flex-col justify-between">
                  <div>
                    <CompanyLogo company={company} />
                    {company.isVerified && (
                      <div className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 mb-2">
                        <BadgeCheck size={13} className="text-emerald-600" />
                        Verified Partner
                      </div>
                    )}
                    <h3 className="text-xl font-extrabold text-[#10203A] leading-tight mb-1 group-hover:text-[#2563EB] transition-colors line-clamp-2">
                      {company.name}
                    </h3>
                    <p className="text-gray-500 text-sm mb-4 font-medium line-clamp-1">
                      {company.industry}
                    </p>
                    
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 mb-4 bg-gray-50 px-2.5 py-1.5 rounded-xl border border-gray-100 max-w-full">
                      <MapPin size={13} className="text-[#2563EB] shrink-0" />
                      <span className="truncate">{company.location}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-4 mt-2 border-t border-gray-100 text-sm font-bold">
                    <span className="text-[#2563EB] bg-[#2563EB]/10 px-3 py-1.5 rounded-lg">
                      {company.jobsCount} {company.jobsCount === 1 ? 'job' : 'jobs'}
                    </span>
                    <Link href={`/companies/${encodeURIComponent(company.id)}`} className="text-gray-500 hover:text-[#2563EB] transition-colors flex items-center gap-1">
                      Profile <span className="group-hover:translate-x-1 transition-transform">&rarr;</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
