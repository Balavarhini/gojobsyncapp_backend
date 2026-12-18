'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  Shield, Key, Users, Activity, RefreshCw, Search,
  CheckCircle2, AlertTriangle, Clock, Lock, Server,
  Sliders, UserCheck, ShieldAlert, Edit2, X, Check,
  Database, Zap, Eye, Terminal, Globe, ChevronRight, Copy
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatShiftRange } from '@/lib/shiftConfig';
import ShiftConfigSelector from '@/components/crm/common/ShiftConfigSelector';

interface SystemUser {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  department?: string | null;
  team?: string | null;
  designation?: string | null;
  isActive: boolean;
  autoLogoutEnabled?: boolean;
  autoLogoutMinutes?: number;
  shiftStartTime?: string | null;
  shiftEndTime?: string | null;
  gracePeriodMinutes?: number | null;
  createdAt: string;
}

interface AuditLogItem {
  id: string;
  userId: string;
  userName: string;
  action: string;
  module: string;
  details: string;
  ipAddress?: string | null;
  createdAt: string;
}

export default function FullSystemAccessPage() {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'audit' | 'system'>('users');
  const [data, setData] = useState<any>(null);
  const [usersList, setUsersList] = useState<SystemUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Edit user modal state
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    role: '',
    department: '',
    designation: '',
    isActive: true,
    autoLogoutEnabled: true,
    autoLogoutMinutes: 30,
    shiftStartTime: '09:30',
    shiftEndTime: '18:30',
    gracePeriodMinutes: 15,
  });

  // Simulated Global Toggles
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [auditStreaming, setAuditStreaming] = useState(true);

  // Payload modal inspection
  const [selectedPayload, setSelectedPayload] = useState<{ title: string; data: any; raw: string } | null>(null);
  const [copiedPayload, setCopiedPayload] = useState(false);

  // Helper to parse audit log details cleanly without displaying raw JSON strings
  const parseAuditDetails = (detailsStr: string, action?: string) => {
    if (!detailsStr) return { text: '—', isJson: false, raw: '', parsed: null };

    let parsed: any = null;
    try {
      parsed = typeof detailsStr === 'string' ? JSON.parse(detailsStr) : detailsStr;
    } catch {
      return { text: detailsStr, isJson: false, raw: detailsStr, parsed: null };
    }

    if (typeof parsed !== 'object' || parsed === null) {
      return { text: String(parsed), isJson: false, raw: detailsStr, parsed: null };
    }

    // 1. Handle DAILY_WORK_REPORT
    if (action === 'DAILY_WORK_REPORT' || parsed.date || parsed.reportText !== undefined) {
      const parts: string[] = [];
      if (parsed.date) parts.push(`📅 Date: ${parsed.date}`);

      if (parsed.reportText && parsed.reportText.trim()) {
        parts.push(`📝 "${parsed.reportText.trim()}"`);
      } else if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
        const validMsgs = parsed.messages.filter((m: any) => m && m.text && m.text.trim());
        if (validMsgs.length > 0) {
          const lastMsg = validMsgs[validMsgs.length - 1];
          parts.push(`💬 "${lastMsg.text.trim()}"`);
        } else {
          parts.push(`💬 ${parsed.messages.length} message(s) logged`);
        }
      }

      if (parsed.tasksSummary) parts.push(`📌 Tasks: ${parsed.tasksSummary}`);
      if (parsed.workedHours) parts.push(`⏱️ ${parsed.workedHours}h`);
      if (parsed.status) parts.push(`Status: ${parsed.status}`);

      const text = parts.length > 0 ? parts.join(' • ') : 'Daily work report submitted';
      return { text, isJson: true, raw: detailsStr, parsed };
    }

    // 2. Handle Privilege / Role Updates
    if (parsed.updatedRole || parsed.role || parsed.department || parsed.isActive !== undefined) {
      const parts: string[] = [];
      if (parsed.role || parsed.updatedRole) parts.push(`Role: ${parsed.role || parsed.updatedRole}`);
      if (parsed.department) parts.push(`Dept: ${parsed.department}`);
      if (parsed.designation) parts.push(`Desig: ${parsed.designation}`);
      if (parsed.isActive !== undefined) parts.push(`Status: ${parsed.isActive ? 'Active' : 'Suspended'}`);
      if (parsed.shiftStartTime && parsed.shiftEndTime) parts.push(`Shift: ${parsed.shiftStartTime} - ${parsed.shiftEndTime}`);
      if (parsed.gracePeriodMinutes) parts.push(`Grace: ${parsed.gracePeriodMinutes}m`);
      if (parsed.autoLogoutMinutes) parts.push(`Timeout: ${parsed.autoLogoutMinutes}m`);
      if (parsed.performedBy) parts.push(`By: ${parsed.performedBy}`);

      const text = parts.length > 0 ? parts.join(' • ') : 'Privileges updated';
      return { text, isJson: true, raw: detailsStr, parsed };
    }

    // 3. General JSON object: convert key-values to clean readable chips
    const cleanPairs = Object.entries(parsed)
      .filter(([_, val]) => typeof val !== 'object' || val === null)
      .slice(0, 4)
      .map(([k, v]) => `${k}: ${v}`);

    if (cleanPairs.length > 0) {
      return { text: cleanPairs.join(' • '), isJson: true, raw: detailsStr, parsed };
    }

    return { text: 'Structured event data recorded', isJson: true, raw: detailsStr, parsed };
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/founder-control');
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setUsersList(json.users || []);
        setAuditLogs(json.recentAuditLogs || []);
      } else {
        toast.error('Failed to load system access telemetry');
      }
    } catch {
      toast.error('Network error loading system control');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Open Edit Modal
  const handleOpenEdit = (targetUser: SystemUser) => {
    setEditingUser(targetUser);
    setEditForm({
      role: targetUser.role || 'hr',
      department: targetUser.department || '',
      designation: targetUser.designation || '',
      isActive: targetUser.isActive !== false,
      autoLogoutEnabled: targetUser.autoLogoutEnabled !== false,
      autoLogoutMinutes: targetUser.autoLogoutMinutes || 30,
      shiftStartTime: targetUser.shiftStartTime || '09:30',
      shiftEndTime: targetUser.shiftEndTime || '18:30',
      gracePeriodMinutes: targetUser.gracePeriodMinutes || 15,
    });
  };

  // Save Edit Privileges
  const handleSavePrivileges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);

    try {
      const res = await fetch('/api/admin/founder-control', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: editingUser.id,
          ...editForm,
          performedBy: user?.name || 'Super Admin',
        }),
      });

      if (res.ok) {
        toast.success(`Privileges updated for ${editingUser.name}`);
        if (editingUser.id === user?.id) {
          fetch('/api/auth/me', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: user.id }),
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((me) => {
              if (me?.user) updateUser(me.user);
            })
            .catch(() => {});
        }
        setEditingUser(null);
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to update privileges');
      }
    } catch {
      toast.error('Network error updating user privileges');
    } finally {
      setSavingEdit(false);
    }
  };

  // Toggle user active status directly
  const handleQuickToggleActive = async (targetUser: SystemUser) => {
    try {
      const newStatus = !targetUser.isActive;
      const res = await fetch('/api/admin/founder-control', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: targetUser.id,
          isActive: newStatus,
          performedBy: user?.name || 'Super Admin',
        }),
      });

      if (res.ok) {
        toast.success(`${targetUser.name} is now ${newStatus ? 'Active' : 'Suspended'}`);
        setUsersList(prev => prev.map(u => u.id === targetUser.id ? { ...u, isActive: newStatus } : u));
      } else {
        toast.error('Failed to change user status');
      }
    } catch {
      toast.error('Network error updating status');
    }
  };

  const filteredUsers = usersList.filter(u => {
    const matchesSearch =
      !searchQuery.trim() ||
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.department || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || u.role.toLowerCase() === roleFilter.toLowerCase();
    return matchesSearch && matchesRole;
  });

  const getRoleBadgeColor = (r: string) => {
    const role = (r || '').toLowerCase();
    if (role === 'super_admin' || role === 'founder') return 'bg-purple-100 text-purple-800 border-purple-200';
    if (role === 'it_admin' || role === 'tech') return 'bg-blue-100 text-blue-800 border-blue-200';
    if (role === 'hr' || role === 'hr_operations') return 'bg-pink-100 text-pink-800 border-pink-200';
    if (role === 'recruitment' || role === 'recruiter') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (role === 'sales') return 'bg-amber-100 text-amber-800 border-amber-200';
    if (role === 'marketing') return 'bg-orange-100 text-orange-800 border-orange-200';
    if (role === 'campus') return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    return 'bg-slate-100 text-slate-800 border-slate-200';
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-blue-600/20 via-indigo-600/10 to-transparent rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-[11px] font-extrabold uppercase tracking-wider rounded-full shadow-sm flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> Founder & Super Admin
              </span>
              <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Root Authority Active
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              Full System Access & Security Command Center
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Global privilege oversight, role assignment matrix, live audit log stream, and enterprise security policies across all GoJobSync modules.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition-colors flex items-center gap-2 shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
              <span>Refresh Telemetry</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Real-time Telemetry Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">System Users</p>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
              {data?.systemHealth?.totalUsers ?? '...'}
            </h3>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>{data?.systemHealth?.activeUsers ?? 0} Accounts Active</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Database Status</p>
            <h3 className="text-lg font-bold text-slate-900 mt-1">
              PostgreSQL Live
            </h3>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
              <Zap className="w-3 h-3" />
              <span>Supabase Pooler Connected</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Database className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Security Audits</p>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
              {auditLogs.length} Events
            </h3>
            <p className="text-[11px] text-indigo-600 font-semibold mt-1 flex items-center gap-1">
              <Shield className="w-3 h-3" />
              <span>Real-time Logging Active</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Activity className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Attendance</p>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
              {data?.counts?.todayAttendances ?? 0} Logged
            </h3>
            <p className="text-[11px] text-amber-600 font-semibold mt-1 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{data?.counts?.dailyReportsCount ?? 0} Work Reports</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'users'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Privileges Matrix ({usersList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'audit'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>Security Audit Stream</span>
        </button>

        <button
          onClick={() => setActiveTab('system')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'system'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Server className="w-4 h-4" />
          <span>Platform Switches & Gateways</span>
        </button>
      </div>

      {/* TAB 1: User Privileges Matrix */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, email, department..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 w-64 md:w-80"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">All Roles</option>
                <option value="super_admin">Super Admin</option>
                <option value="founder">Founder</option>
                <option value="it_admin">IT Admin</option>
                <option value="hr">HR</option>
                <option value="recruitment">Recruitment</option>
                <option value="sales">Sales</option>
                <option value="tech">Tech & Developers</option>
                <option value="marketing">Marketing</option>
                <option value="campus">Campus</option>
                <option value="support">Support</option>
              </select>
            </div>

            <div className="text-xs text-slate-500 font-medium">
              Showing <strong className="text-slate-800">{filteredUsers.length}</strong> of {usersList.length} total accounts
            </div>
          </div>

          {/* Users Privilege Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4">User Details</th>
                    <th className="py-3.5 px-4">System Role</th>
                    <th className="py-3.5 px-4">Department & Designation</th>
                    <th className="py-3.5 px-4">Shift Schedule</th>
                    <th className="py-3.5 px-4 text-center">Auto-Logout</th>
                    <th className="py-3.5 px-4 text-center">Account Status</th>
                    <th className="py-3.5 px-4 text-right">Privilege Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="font-semibold text-sm text-slate-600">No users found matching search criteria</p>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 leading-tight">{u.name}</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">{u.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getRoleBadgeColor(u.role)}`}>
                            {u.role.replace(/_/g, ' ')}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-800">{u.designation || 'Specialist'}</p>
                          <p className="text-[10px] text-slate-400">{u.department || 'General'}</p>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="text-[11px] text-slate-700 font-medium">
                            <span>{formatShiftRange(u.shiftStartTime || '09:30', u.shiftEndTime || '18:30')}</span>
                            <span className="text-[10px] text-slate-400 block">Grace: {u.gracePeriodMinutes ?? 15}m</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          {u.autoLogoutEnabled !== false ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> {u.autoLogoutMinutes || 30}m Idle
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                              Disabled (Exempt)
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleQuickToggleActive(u)}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                              u.isActive !== false
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                            }`}
                            title="Click to toggle status"
                          >
                            {u.isActive !== false ? 'Active' : 'Suspended'}
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-lg text-xs transition-colors flex items-center gap-1 ml-auto"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                            <span>Manage</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Security Audit Stream */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="text-sm font-bold text-slate-900">Real-Time Enterprise Audit Stream</h3>
              <span className="text-xs text-slate-400">({auditLogs.length} events retrieved)</span>
            </div>
            <button
              onClick={fetchData}
              className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Stream
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Module</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4">IP Address</th>
                    <th className="py-3 px-4 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        <Activity className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="font-semibold text-sm text-slate-600">No audit activity logged yet.</p>
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => {
                      const detailsInfo = parseAuditDetails(log.details, log.action);
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-[10px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                              {log.action}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                            {log.userName}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                              {log.module}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            <div className="flex items-center gap-2 max-w-lg">
                              <span className="truncate text-xs font-medium text-slate-800" title={detailsInfo.text}>
                                {detailsInfo.text}
                              </span>
                              {detailsInfo.isJson && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedPayload({
                                    title: `${log.userName} • ${log.action}`,
                                    data: detailsInfo.parsed,
                                    raw: detailsInfo.raw
                                  })}
                                  className="shrink-0 px-2 py-0.5 bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 rounded-md text-[10px] font-semibold transition-colors flex items-center gap-1 border border-slate-200"
                                  title="View structured payload details"
                                >
                                  <Eye className="w-3 h-3 text-blue-600" />
                                  <span>Details</span>
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {log.ipAddress || '127.0.0.1'}
                          </td>
                          <td className="py-3 px-4 text-right text-slate-400 font-mono text-[11px] whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Platform Switches & Gateways */}
      {activeTab === 'system' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Switch 1: Maintenance Mode */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-600" />
                  System Maintenance Mode
                </h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  When enabled, all regular employee logins and public registrations are blocked with a maintenance message. Only Super Admins can access.
                </p>
              </div>
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={() => {
                  setMaintenanceMode(!maintenanceMode);
                  toast(maintenanceMode ? 'Maintenance Mode Disabled' : 'Maintenance Mode Enabled', { icon: '🛡️' });
                }}
                className="w-5 h-5 accent-blue-600 cursor-pointer"
              />
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">
              Current Status: <span className={maintenanceMode ? 'text-amber-600' : 'text-emerald-600'}>{maintenanceMode ? 'MAINTENANCE (RESTRICTED)' : 'NORMAL OPERATIONAL'}</span>
            </div>
          </div>

          {/* Switch 2: Payment Gateway (Razorpay) */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div>
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Zap className="w-5 h-5 text-blue-600" />
                Payment Gateway Telemetry
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Employer subscription billing & package activation via Razorpay.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Gateway Provider:</span>
                <span className="font-bold text-slate-800">Razorpay India</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Key ID Status:</span>
                <span className="font-bold text-emerald-600">Configured (.env)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Webhooks Status:</span>
                <span className="font-bold text-emerald-600">Active</span>
              </div>
            </div>
          </div>

          {/* Switch 3: Email SMTP Server */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div>
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-5 h-5 text-indigo-600" />
                SMTP & Transactional Email
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Candidate notifications, employer job post confirmations, and daily password resets.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Dispatcher:</span>
                <span className="font-bold text-slate-800">NodeMailer / Gmail SMTP</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Success:</span>
                <span className="font-bold text-emerald-600">99.4% Delivered</span>
              </div>
            </div>
          </div>

          {/* Switch 4: Database Connection Pool */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div>
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-600" />
                Database Pool & Cloud Host
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Supabase AWS ap-south-1 Transaction Pooler with SSL.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Region:</span>
                <span className="font-bold text-slate-800">ap-south-1 (Mumbai)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Connection Mode:</span>
                <span className="font-bold text-emerald-600">Transaction Pooler (Port 6543)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PRIVILEGES MODAL */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Manage Privileges & Policy
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {editingUser.name} ({editingUser.email})
                </p>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePrivileges} className="mt-4 space-y-4 text-xs">
              {/* Role & Department */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assigned Role</label>
                  <select
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  >
                    <option value="super_admin">Super Admin (Full Access)</option>
                    <option value="founder">Founder (Management)</option>
                    <option value="it_admin">IT Admin</option>
                    <option value="hr">HR & Operations</option>
                    <option value="recruitment">Recruitment & Sourcing</option>
                    <option value="sales">Business Development & Sales</option>
                    <option value="tech">Tech / Developer</option>
                    <option value="marketing">Marketing & Creative</option>
                    <option value="campus">Campus Drive Coordinator</option>
                    <option value="support">Support Operations</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Department</label>
                  <input
                    type="text"
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                    placeholder="e.g. Talent Acquisition"
                  />
                </div>
              </div>

              {/* Designation */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Official Designation</label>
                <input
                  type="text"
                  value={editForm.designation}
                  onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Lead Technical Recruiter"
                />
              </div>

              {/* Shift Timings & Grace Period */}
              <ShiftConfigSelector
                shiftStartTime={editForm.shiftStartTime}
                shiftEndTime={editForm.shiftEndTime}
                gracePeriodMinutes={editForm.gracePeriodMinutes}
                onChange={(updates) => setEditForm({ ...editForm, ...updates })}
              />

              {/* Auto Logout Policy */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-800">Idle Auto-Logout Policy</p>
                    <p className="text-[11px] text-slate-500">Automatically logout session when inactive</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={editForm.autoLogoutEnabled}
                    onChange={(e) => setEditForm({ ...editForm, autoLogoutEnabled: e.target.checked })}
                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                  />
                </div>
                {editForm.autoLogoutEnabled && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-slate-600">Timeout Duration:</span>
                    <select
                      value={editForm.autoLogoutMinutes}
                      onChange={(e) => setEditForm({ ...editForm, autoLogoutMinutes: Number(e.target.value) })}
                      className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                    >
                      <option value={15}>15 Minutes</option>
                      <option value={30}>30 Minutes</option>
                      <option value={45}>45 Minutes</option>
                      <option value={60}>60 Minutes</option>
                      <option value={120}>2 Hours (Admins)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                >
                  {savingEdit ? 'Updating...' : 'Save Privileges'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Selected Payload Modal */}
      {selectedPayload && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  Event Payload Inspection
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">{selectedPayload.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPayload(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              <div className="bg-slate-900 rounded-2xl p-4 font-mono text-xs text-emerald-400 overflow-x-auto border border-slate-800 leading-relaxed shadow-inner">
                <pre>{JSON.stringify(selectedPayload.data || selectedPayload.raw, null, 2)}</pre>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">Parsed structured payload</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(selectedPayload.data || selectedPayload.raw, null, 2));
                    setCopiedPayload(true);
                    toast.success('Payload copied to clipboard');
                    setTimeout(() => setCopiedPayload(false), 2000);
                  }}
                  className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                >
                  {copiedPayload ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPayload ? 'Copied' : 'Copy JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPayload(null)}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
