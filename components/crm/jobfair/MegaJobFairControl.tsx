'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  MapPin,
  Users,
  Building2,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Download,
  ExternalLink,
  RefreshCw,
  Trash2,
  Briefcase,
  ShieldCheck,
  TrendingUp,
  Tag,
  Clock,
  FileSpreadsheet,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface MegaJobFairControlProps {
  isErpView?: boolean;
}

export default function MegaJobFairControl({ isErpView = false }: MegaJobFairControlProps) {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRegistrations: 0,
    totalCompanies: 0,
    totalCollections: 0,
    totalOpenings: 0,
  });

  // Action states
  const [concludeModalEvent, setConcludeModalEvent] = useState<any>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/jobfair/events');
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
        setStats({
          totalRegistrations: data.totalRegistrations || 0,
          totalCompanies: data.totalCompanies || 0,
          totalCollections: data.totalCollections || 0,
          totalOpenings: data.totalOpeningsCommitted || 0,
        });
      } else {
        toast.error('Failed to load job fair events');
      }
    } catch {
      toast.error('Connection error loading job fair data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleConcludeEvent = async (event: any) => {
    if (!event?.id) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/jobfair/events/${event.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      });
      const data = await res.json();
      if (data.success) {
        setEvents((prev) =>
          prev.map((e) => (e.id === event.id ? { ...e, status: 'completed' } : e))
        );
        setConcludeModalEvent(null);
        toast.success(
          `Event "${event.collegeName || event.title}" marked as COMPLETED! All gate tags expired.`
        );
      } else {
        toast.error(data.error || 'Failed to conclude event');
      }
    } catch (err: any) {
      toast.error('Error concluding event: ' + (err.message || 'Unknown error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopenEvent = async (event: any) => {
    if (
      !window.confirm(
        `Re-open event "${event.collegeName || event.title}"?\n\nThis will re-activate student tags and company stall credentials.`
      )
    ) {
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch(`/api/jobfair/events/${event.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'active' }),
      });
      const data = await res.json();
      if (data.success) {
        setEvents((prev) =>
          prev.map((e) => (e.id === event.id ? { ...e, status: 'active' } : e))
        );
        toast.success('Event re-opened! Tags are now active.');
      } else {
        toast.error(data.error || 'Failed to re-open event');
      }
    } catch (err: any) {
      toast.error('Error re-opening event: ' + (err.message || 'Unknown error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handlePurgeTrialRegistrations = async () => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/jobfair/registrations/purge-trial', {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        setShowPurgeModal(false);
        toast.success(data.message || 'Trial test registrations successfully purged!');
        fetchEvents();
      } else {
        toast.error(data.error || 'Failed to purge trial registrations');
      }
    } catch (err: any) {
      toast.error('Error purging trial records: ' + (err.message || 'Unknown error'));
    } finally {
      setActionLoading(false);
    }
  };

  const exportStudentsCSV = async (eventId: string, collegeName: string) => {
    setExportingId(eventId);
    try {
      const res = await fetch(`/api/jobfair/events/${eventId}/students`);
      if (!res.ok) throw new Error('Failed to fetch student records');
      const data = await res.json();
      const rows = data.registrations || [];

      if (rows.length === 0) {
        toast.error('No registered students found for this drive');
        return;
      }

      const headers = ['Tag Number', 'Candidate Name', 'Email', 'Phone', 'College', 'Department', 'Year of Passing', 'Amount', 'Payment Status', 'Registered At'];
      const csvLines = [headers.join(',')];

      rows.forEach((r: any) => {
        const safe = (val: any) => `"${(val || '').toString().replace(/"/g, '""')}"`;
        csvLines.push([
          safe(r.tagNumber),
          safe(r.candidateAccount?.name || r.name),
          safe(r.candidateAccount?.email || r.email),
          safe(r.candidateAccount?.phone || r.phone),
          safe(r.collegeName),
          safe(r.department),
          safe(r.yearOfPassing),
          safe(r.amount),
          safe(r.paymentStatus),
          safe(r.registeredAt ? new Date(r.registeredAt).toLocaleString() : '')
        ].join(','));
      });

      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `MegaJobFair_Students_${(collegeName || 'drive').replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${rows.length} student registrations!`);
    } catch (err: any) {
      toast.error('Export failed: ' + (err.message || 'Unknown error'));
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className={`space-y-6 font-sans ${isErpView ? 'p-6 md:p-8 bg-slate-50 min-h-screen' : 'w-full'}`}>
      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/25 shrink-0">
            <Briefcase size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Mega Job Fair Control Center
              </h1>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                Live Drive Control
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
              Drive Lifecycle Management • Gate Tag Expiration & Real-time Verification
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={fetchEvents}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-blue-600' : ''} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => setShowPurgeModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <Trash2 size={14} />
            <span>Purge ₹1 Test Registrations</span>
          </button>

          <Link
            href="/jobfair"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-blue-600/20 transition cursor-pointer"
          >
            <span>Open Coordinator Portal</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Scheduled Drives</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Calendar size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">{events.length}</div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block">
            {events.filter((e) => e.status === 'completed').length} Concluded •{' '}
            {events.filter((e) => e.status !== 'completed').length} Active
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Registered Students</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Users size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">{stats.totalRegistrations}</div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold block">
            Unique Candidate Tag Passes Issued
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Registered Companies</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Building2 size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">{stats.totalCompanies}</div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold block">
            {stats.totalOpenings > 0 ? `${stats.totalOpenings} Openings Committed` : 'Booth Passes Issued'}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total Fee Collections</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">
            ₹{stats.totalCollections.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block">
            Verified Razorpay Transactions
          </span>
        </div>
      </div>

      {/* Main Drives Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 flex-wrap gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Layers size={20} className="text-amber-600 dark:text-amber-400" />
              Active &amp; Completed Job Fair Drives
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click &quot;Mark Event Completed&quot; to instantly expire gate entry credentials when an event ends.
            </p>
          </div>

          <span className="text-xs font-bold px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg">
            Showing {events.length} drive(s)
          </span>
        </div>

        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3">
            <RefreshCw size={26} className="animate-spin text-blue-600" />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading Mega Job Fair drives &amp; telemetry...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-sm">
            No Job Fair events found. Create your first drive from the coordinator portal.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Drive &amp; College Venue</th>
                  <th className="py-3.5 px-4">Event Date</th>
                  <th className="py-3.5 px-4">Tag Code</th>
                  <th className="py-3.5 px-4 text-center">Registrations</th>
                  <th className="py-3.5 px-4 text-center">Drive Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-4">
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-900 dark:text-white text-sm block">
                          {ev.collegeName}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300 font-medium block">{ev.title}</span>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin size={11} className="text-rose-500" />
                          {ev.location}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
                        <Calendar size={13} className="text-blue-600" />
                        <span>{ev.eventDate}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-0.5">
                        {ev.eventTime || '09:00 AM - 05:00 PM'}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <span className="font-mono font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800 inline-block">
                        {ev.tagCode || 'MJF'}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <span className="font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full text-[11px]">
                          {ev._count?.registrations || 0} Students
                        </span>
                        <span className="font-extrabold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 rounded-full text-[11px]">
                          {ev._count?.companyRegistrations || 0} Companies
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-center whitespace-nowrap">
                      {ev.status === 'completed' ? (
                        <div className="inline-flex flex-col items-center gap-0.5">
                          <span className="text-[11px] font-black uppercase text-rose-800 dark:text-rose-200 bg-rose-100 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 px-3 py-1 rounded-full flex items-center gap-1">
                            🏁 Concluded
                          </span>
                          <span className="text-[9px] font-bold text-rose-600 dark:text-rose-400 uppercase">
                            Tags Expired
                          </span>
                        </div>
                      ) : ev.status === 'active' ? (
                        <span className="text-[11px] font-black uppercase text-emerald-800 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 px-3 py-1 rounded-full">
                          Live / Active
                        </span>
                      ) : (
                        <span className="text-[11px] font-black uppercase text-blue-800 dark:text-blue-200 bg-blue-100 dark:bg-blue-950/50 border border-blue-300 dark:border-blue-800 px-3 py-1 rounded-full">
                          Upcoming
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        {/* CSV Export Button */}
                        <button
                          type="button"
                          onClick={() => exportStudentsCSV(ev.id, ev.collegeName)}
                          disabled={exportingId === ev.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer disabled:opacity-50"
                          title="Export Registered Students CSV"
                        >
                          <FileSpreadsheet size={13} className="text-emerald-600" />
                          <span>{exportingId === ev.id ? 'Exporting...' : 'CSV'}</span>
                        </button>

                        {ev.status !== 'completed' ? (
                          <button
                            type="button"
                            onClick={() => setConcludeModalEvent(ev)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-rose-900 dark:bg-slate-800 dark:hover:bg-rose-900 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                          >
                            <CheckCircle size={13} className="text-emerald-400" />
                            <span>Mark Completed</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleReopenEvent(ev)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
                          >
                            <RotateCcw size={13} />
                            <span>Re-open</span>
                          </button>
                        )}

                        <Link
                          href={`/jobfair`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition"
                        >
                          <span>Portal</span>
                          <ExternalLink size={12} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= CONCLUDE EVENT CONFIRMATION MODAL ================= */}
      {concludeModalEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border-2 border-rose-300 dark:border-rose-800 space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="p-3 bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 rounded-2xl">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  Conclude Mega Job Fair &amp; Expire All Tags?
                </h2>
                <span className="text-xs text-rose-700 dark:text-rose-400 font-bold block mt-0.5">
                  SuperAdmin Action • Invalidate Gate Passes
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
              <p className="font-bold text-slate-900 dark:text-white text-sm">
                {concludeModalEvent.collegeName} — {concludeModalEvent.title}
              </p>
              <p className="leading-relaxed">
                You are about to mark this event as <strong>COMPLETED</strong>. This will execute the following:
              </p>
              <ul className="space-y-1.5 list-disc pl-4 text-slate-700 dark:text-slate-300">
                <li>
                  <strong>Expire Student Tags:</strong> Entry passes ({concludeModalEvent._count?.registrations || 0} candidates) will immediately become void and cannot be scanned at the gate.
                </li>
                <li>
                  <strong>Expire Company Passes:</strong> Stall delegate passes ({concludeModalEvent._count?.companyRegistrations || 0} employers) will be marked as expired.
                </li>
                <li>
                  <strong>Preserve Employer Benefits:</strong> The 2 Free Job Postings allocated to each registered company remain 100% active on their dashboard for 6 months.
                </li>
                <li>
                  <strong>Preserve Invoices:</strong> Invoices, Razorpay payment audit logs, and accounting summaries will remain permanently saved.
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setConcludeModalEvent(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleConcludeEvent(concludeModalEvent)}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white text-xs font-extrabold shadow-lg shadow-rose-600/30 cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
              >
                <CheckCircle size={15} />
                <span>{actionLoading ? 'Expiring Tags...' : '🏁 Yes, Conclude & Expire Tags'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= PURGE TRIAL MODAL ================= */}
      {showPurgeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border-2 border-rose-200 dark:border-rose-800 space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="p-3 bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 rounded-2xl">
                <Trash2 size={24} />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  Purge ₹1 Trial Test Registrations?
                </h2>
                <span className="text-xs text-rose-600 dark:text-rose-400 font-bold block mt-0.5">
                  Safe Cleanup of Payment Testing Data
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
              <p className="leading-relaxed">
                This will delete only registrations that were created with the <strong>₹1 Trial Pack</strong> (fee &le; ₹1).
              </p>
              <ul className="space-y-1.5 list-disc pl-4 text-slate-700 dark:text-slate-300">
                <li>
                  Deletes testing company registration records created during payment integration checks.
                </li>
                <li>
                  <strong>All genuine paid registrations (&ge; ₹99 and &ge; ₹589) will be 100% untouched and safe.</strong>
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setShowPurgeModal(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handlePurgeTrialRegistrations}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-lg shadow-rose-600/30 cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
              >
                <Trash2 size={15} />
                <span>{actionLoading ? 'Purging...' : 'Yes, Purge Test Records'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
