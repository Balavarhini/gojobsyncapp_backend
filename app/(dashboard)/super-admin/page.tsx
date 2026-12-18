'use client';

import { Crown, Building2, Users, Shield, Settings, BarChart3, Globe, Key, Database, FileText, Plus, RefreshCw, Clock, CheckCircle, Trash2, Calendar, Edit, X } from 'lucide-react';
import { ROLE_LABELS, ROLE_COLORS, UserRole } from '@/lib/types';
import { CRM_HIERARCHY, DESIGNATION_FEATURES } from '@/lib/crmHierarchy';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import EmployeeAttendanceModal from './EmployeeAttendanceModal';
import ShiftConfigSelector from '@/components/crm/common/ShiftConfigSelector';
import { formatShiftRange } from '@/lib/shiftConfig';

export default function SuperAdminPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'employees' | 'attendance' | 'leaves' | 'company' | 'master' | 'blogs'>('overview');
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam && ['overview', 'employees', 'attendance', 'leaves', 'company', 'master', 'blogs'].includes(tabParam)) {
        setActiveTab(tabParam as any);
        return;
      }
    }
    const saved = localStorage.getItem('super_admin_tab');
    if (saved) setActiveTab(saved as any);
  }, []);

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    localStorage.setItem('super_admin_tab', tab);
  };

  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Blog / CMS Management State (Home Page News & Blog)
  const [blogPosts, setBlogPosts] = useState<any[]>([]);
  const [blogLoading, setBlogLoading] = useState(false);
  const [showBlogModal, setShowBlogModal] = useState(false);
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogForm, setBlogForm] = useState({
    title: '',
    content: '',
    excerpt: '',
    author: 'GoJobSync Team',
    status: 'published',
    coverImage: ''
  });

  const fetchBlogPosts = async () => {
    try {
      setBlogLoading(true);
      const res = await fetch('/api/admin/blog');
      const data = await res.json();
      if (Array.isArray(data)) {
        setBlogPosts(data);
      }
    } catch (err) {
      console.error('Failed to fetch blog posts:', err);
    } finally {
      setBlogLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'blogs') {
      fetchBlogPosts();
    }
  }, [activeTab]);

  const openAddBlog = () => {
    setEditingBlogId(null);
    setBlogForm({
      title: '',
      content: '',
      excerpt: '',
      author: 'GoJobSync Team',
      status: 'published',
      coverImage: ''
    });
    setShowBlogModal(true);
  };

  const openEditBlog = (post: any) => {
    setEditingBlogId(post.id);
    setBlogForm({
      title: post.title || '',
      content: post.content || '',
      excerpt: post.excerpt || '',
      author: post.author || 'GoJobSync Team',
      status: post.status || 'published',
      coverImage: post.coverImage || ''
    });
    setShowBlogModal(true);
  };

  const handleBlogImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size should be under 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setBlogForm(prev => ({ ...prev, coverImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blogForm.title.trim()) {
      toast.error('Please enter a title');
      return;
    }
    try {
      const method = editingBlogId ? 'PUT' : 'POST';
      const body = editingBlogId ? { id: editingBlogId, ...blogForm } : blogForm;
      const res = await fetch('/api/admin/blog', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        toast.success(editingBlogId ? 'Blog & Image updated successfully!' : 'Blog created successfully!');
        setShowBlogModal(false);
        fetchBlogPosts();
      } else {
        toast.error('Failed to save blog post');
      }
    } catch (err) {
      toast.error('Something went wrong');
    }
  };

  const handleDeleteBlog = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this blog post?')) return;
    try {
      const res = await fetch('/api/admin/blog', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        toast.success('Blog deleted');
        fetchBlogPosts();
      }
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  // Employee Management State
  const [employees, setEmployees] = useState<any[]>([]);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'hr' as UserRole,
    phone: '',
    department: '',
    team: '',
    designation: '',
    autoLogoutEnabled: true,
    autoLogoutMinutes: 2,
    shiftStartTime: 'auto',
    shiftEndTime: 'auto',
    gracePeriodMinutes: 15,
  });

  const formatTime12h = (timeStr?: string) => {
    if (!timeStr) return '--:--';
    const [hRaw, mRaw] = timeStr.split(':').map(Number);
    if (isNaN(hRaw) || isNaN(mRaw)) return timeStr;
    const period = hRaw >= 12 ? 'PM' : 'AM';
    const displayH = hRaw % 12 === 0 ? 12 : hRaw % 12;
    return `${String(displayH).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${period}`;
  };

  const calculateCutoffTime12h = (startStr: string, graceMins: number) => {
    const [hRaw, mRaw] = (startStr || '09:30').split(':').map(Number);
    const startMins = (isNaN(hRaw) ? 9 : hRaw) * 60 + (isNaN(mRaw) ? 30 : mRaw);
    const totalCutoff = startMins + (Number(graceMins) || 0);
    const h = Math.floor(totalCutoff / 60) % 24;
    const m = totalCutoff % 60;
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    return `${String(displayH).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  };
  const [selectedEmployeeForAttendance, setSelectedEmployeeForAttendance] = useState<any>(null);
  
  // Edit Employee State
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [isUpdatingUser, setIsUpdatingUser] = useState(false);

  // Attendance State
  const [pendingAttendances, setPendingAttendances] = useState<any[]>([]);

  // Leaves State
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dashboard');
      if (res.ok) setStats((await res.json()).stats);
    } catch (error) {
      toast.error('Failed to load system stats');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) setEmployees(await res.json());
    } catch (error) {
      toast.error('Failed to load employees');
    }
  };

  const fetchPendingAttendances = async () => {
    try {
      const res = await fetch('/api/attendance?pending=true');
      if (res.ok) {
        setPendingAttendances(await res.json());
        toast.success('Refreshed successfully');
      }
    } catch (error) {
      toast.error('Failed to load attendance records');
    }
  };

  const fetchLeaveRequests = async () => {
    try {
      const res = await fetch('/api/leave?role=super_admin');
      if (res.ok) {
        setLeaveRequests(await res.json());
        toast.success('Refreshed successfully');
      }
    } catch (error) {
      toast.error('Failed to load leave requests');
    }
  };

  useEffect(() => {
    if (activeTab === 'overview') fetchStats();
    if (activeTab === 'employees') fetchEmployees();
    if (activeTab === 'attendance') fetchPendingAttendances();
    if (activeTab === 'leaves') fetchLeaveRequests();
  }, [activeTab]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingUser(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser)
      });
      if (res.ok) {
        toast.success('Employee account created successfully');
        setNewUser({
          name: '',
          email: '',
          password: '',
          role: 'hr',
          phone: '',
          department: '',
          team: '',
          designation: '',
          autoLogoutEnabled: true,
          autoLogoutMinutes: 2,
          shiftStartTime: 'auto',
          shiftEndTime: 'auto',
          gracePeriodMinutes: 15,
        });
        fetchEmployees();
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to create user');
      }
    } catch (error) {
      toast.error('Failed to create user');
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    
    setIsUpdatingUser(true);
    try {
      const res = await fetch(`/api/users/${editingEmployee.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingEmployee)
      });
      
      if (res.ok) {
        toast.success('Employee updated successfully');
        try {
          const stored = localStorage.getItem('crm_user');
          const parsed = stored ? JSON.parse(stored) : null;
          if (parsed?.id === editingEmployee.id) {
            const meRes = await fetch('/api/auth/me', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId: parsed.id }),
            });
            if (meRes.ok) {
              const meData = await meRes.json();
              if (meData?.user) {
                localStorage.setItem('crm_user', JSON.stringify({ ...parsed, ...meData.user }));
              }
            }
          }
        } catch {}
        setEditingEmployee(null);
        fetchEmployees();
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to update user');
      }
    } catch (error) {
      toast.error('Failed to update user');
    } finally {
      setIsUpdatingUser(false);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    if (!confirm('Are you sure you want to delete this employee?')) return;
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Employee deleted successfully');
        fetchEmployees();
      } else {
        toast.error('Failed to delete employee');
      }
    } catch (error) {
      toast.error('Error deleting employee');
    }
  };

  const handleApproveAttendance = async (id: string) => {
    try {
      const res = await fetch('/api/attendance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isApproved: true })
      });
      if (res.ok) {
        toast.success('Late login approved!');
        fetchPendingAttendances();
      } else {
        toast.error('Failed to approve');
      }
    } catch (error) {
      toast.error('Error approving');
    }
  };

  const handleUpdateLeaveStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/leave/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        toast.success(`Leave request ${status}`);
        fetchLeaveRequests();
      } else {
        toast.error('Failed to update leave request');
      }
    } catch (error) {
      toast.error('Error updating leave request');
    }
  };

  return (
    <div>
      <div className="animate-fade-in" style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Crown size={22} style={{ color: '#eab308' }} /> Super Admin Console
        </h1>
        <p style={{ color: 'var(--muted-foreground)', fontSize: '0.875rem' }}>Full system access and configuration</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Total Candidates', value: loading ? '...' : stats?.totalCandidates, icon: <Users size={18} />, color: '#0077B6' },
          { label: 'Active Clients', value: loading ? '...' : stats?.totalClients, icon: <Building2 size={18} />, color: '#22c55e' },
          { label: 'Total Placements', value: loading ? '...' : stats?.placements, icon: <BarChart3 size={18} />, color: '#f97316' },
          { label: 'Open Requirements', value: loading ? '...' : stats?.activeRequirements, icon: <Globe size={18} />, color: '#0077B6' },
        ].map((s, i) => (
          <div key={s.label} className={`stat-card animate-fade-in-up delay-${i + 1}`}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: `${s.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color, marginBottom: '0.75rem', border: `1px solid ${s.color}30` }}>{s.icon}</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.02em', lineHeight: 1.2 }}>{s.value}</div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--muted-foreground)', marginTop: '0.25rem' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div className="tab-list animate-fade-in delay-3" style={{ marginBottom: '1.25rem', width: 'fit-content' }}>
        {['overview', 'employees', 'attendance', 'leaves', 'blogs'].map(tab => (
          <button key={tab} className={`tab-item ${activeTab === tab ? 'active' : ''}`} onClick={() => handleTabChange(tab as typeof activeTab)}>
            {tab === 'blogs' ? '📰 Blog & CMS (Home Images)' : tab.charAt(0).toUpperCase() + tab.slice(1)} {tab === 'master' ? 'Data' : ''}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
          <div className="card animate-fade-in-up delay-1" style={{ padding: '1.25rem' }}>
            <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '1rem' }}>Quick Actions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[
                { label: 'Manage Employees', icon: <Users size={16} />, color: '#0077B6', onClick: () => setActiveTab('employees') },
                { label: 'Blog & CMS (Home Images)', icon: <FileText size={16} />, color: '#f59e0b', onClick: () => setActiveTab('blogs') },
                { label: 'Attendance', icon: <Clock size={16} />, color: '#8b5cf6', onClick: () => setActiveTab('attendance') },
                { label: 'Leave Requests', icon: <Calendar size={16} />, color: '#ec4899', onClick: () => setActiveTab('leaves') },
                { label: 'Permission Matrix', icon: <Key size={16} />, color: '#22c55e', onClick: () => toast('Permission Matrix is coming soon!', { icon: 'ℹ️' }) },
                { label: 'Database Management', icon: <Database size={16} />, color: '#0077B6', onClick: () => toast('Database Management is coming soon!', { icon: 'ℹ️' }) },
              ].map(action => (
                <button key={action.label} onClick={action.onClick} className="btn btn-secondary" style={{ justifyContent: 'flex-start', width: '100%' }}>
                  <span style={{ color: action.color }}>{action.icon}</span> {action.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'employees' && (
        <div className="animate-fade-in-up grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-lg">Employee Directory</h3>
              <button onClick={() => { fetchEmployees(); toast.success('Employees refreshed successfully'); }} className="btn-secondary btn-sm"><RefreshCw size={14}/> Refresh</button>
            </div>
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role / Designation</th>
                    <th>Email</th>
                    <th>Shift & Timing</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map(emp => (
                    <tr key={emp.id}>
                      <td className="font-medium cursor-pointer text-[#2563EB] hover:underline" onClick={() => setSelectedEmployeeForAttendance(emp)}>
                        {emp.name}
                      </td>
                      <td>
                        <span className="badge font-bold" style={{ background: `${ROLE_COLORS[emp.role as UserRole] || '#2563EB'}15`, color: ROLE_COLORS[emp.role as UserRole] || '#2563EB' }}>
                          {emp.designation || ROLE_LABELS[emp.role as UserRole] || emp.role}
                        </span>
                        {emp.designation && ROLE_LABELS[emp.role as UserRole] && emp.designation.toLowerCase() !== (ROLE_LABELS[emp.role as UserRole] || '').toLowerCase() && (
                          <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                            {ROLE_LABELS[emp.role as UserRole]}
                          </div>
                        )}
                      </td>
                      <td className="text-sm text-[var(--muted-foreground)]">{emp.email}</td>
                      <td>
                        <div className="text-xs font-bold text-slate-800">
                          {formatShiftRange(emp.shiftStartTime || '09:30', emp.shiftEndTime || '18:30')}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <span className="text-emerald-700 font-bold bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200">
                            +{emp.gracePeriodMinutes ?? 15}m grace
                          </span>
                          <span>•</span>
                          <span>{emp.autoLogoutEnabled ? `${emp.autoLogoutMinutes || 2}m idle` : 'No idle'}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${emp.isActive ? 'badge-success' : 'badge-error'}`}>
                          {emp.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <button onClick={() => setEditingEmployee(emp)} className="btn-ghost text-[#2563EB] hover:bg-[#2563EB]/10 p-2 rounded-lg transition-colors">
                            <Edit size={16} />
                          </button>
                          <button onClick={() => handleDeleteEmployee(emp.id)} className="btn-ghost text-red-500 hover:bg-red-500/10 p-2 rounded-lg transition-colors">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {employees.length === 0 && <tr><td colSpan={5} className="text-center py-4 text-[var(--muted)]">Loading employees...</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card p-5 h-fit">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2"><Plus size={18}/> Add New Employee</h3>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input type="text" className="form-input" required value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input type="email" className="form-input" required value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input type="text" className="form-input" required minLength={6} value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Department / Workspace *</label>
                <select className="form-input" required value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value as UserRole, team: '', designation: ''})}>
                  <optgroup label="CRM Workspaces (New)">
                    <option value="founder">Founder / CEO</option>
                    <option value="hr">Human Resources</option>
                    <option value="recruitment">Recruitment</option>
                    <option value="sales">Business & Sales</option>
                    <option value="tech">Technology</option>
                    <option value="marketing">Marketing</option>
                    <option value="campus">Campus Drive</option>
                    <option value="support">Support Operations</option>
                  </optgroup>
                  <optgroup label="Legacy & System Roles">
                    <option value="super_admin">Super Admin</option>
                    <option value="admin">Admin</option>
                    <option value="interviewer">Interviewer</option>
                    <option value="placement_coordinator">Placement Coordinator</option>
                    <option value="dms">DMS</option>
                    <option value="coordinator">Coordinator</option>
                    <option value="application_support">Application Support</option>
                    <option value="super_admin_erp">Super Admin ERP</option>
                    <option value="admin_erp">Admin ERP</option>
                    <option value="hr_operation">HR & Operations</option>
                    <option value="operation">Operations</option>
                    <option value="developer">Developer</option>
                    <option value="tester">Testing</option>
                  </optgroup>
                </select>
              </div>

              {/* Dynamic Cascading Dropdowns for CRM Roles */}
              {Object.keys(CRM_HIERARCHY).includes(newUser.role) ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Team *</label>
                    <select className="form-input" required value={newUser.team} onChange={e => setNewUser({...newUser, team: e.target.value, designation: ''})}>
                      <option value="">Select Team...</option>
                      {Object.entries(CRM_HIERARCHY[newUser.role as keyof typeof CRM_HIERARCHY].teams).map(([teamKey, teamObj]) => (
                        <option key={teamKey} value={teamKey}>{teamObj.label}</option>
                      ))}
                    </select>
                  </div>
                  
                  {newUser.team && (
                    <div className="form-group">
                      <label className="form-label">Designation *</label>
                      <select className="form-input" required value={newUser.designation} onChange={e => setNewUser({...newUser, designation: e.target.value})}>
                        <option value="">Select Designation...</option>
                        {((CRM_HIERARCHY[newUser.role as keyof typeof CRM_HIERARCHY].teams as any)[newUser.team])?.designations?.map((desig: string) => (
                          <option key={desig} value={desig}>{desig}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Feature Preview Panel */}
                  {newUser.designation && DESIGNATION_FEATURES[newUser.designation] && (
                    <div className="form-group animate-fade-in-up" style={{ marginTop: '1rem', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}>
                      <h4 style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#334155', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <CheckCircle size={14} style={{ color: '#10b981' }}/> Features & Access Preview:
                      </h4>
                      <ul style={{ fontSize: '0.75rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '0.375rem', paddingLeft: '0.25rem', marginBottom: '0.75rem' }}>
                        {DESIGNATION_FEATURES[newUser.designation].map(feature => (
                          <li key={feature} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.375rem' }}>
                            <span style={{ color: '#94a3b8', fontSize: '0.6rem', marginTop: '0.1rem' }}>▶</span> {feature}
                          </li>
                        ))}
                      </ul>
                      <div style={{ paddingTop: '0.75rem', borderTop: '1px dashed #cbd5e1', fontSize: '0.7rem', color: '#64748b' }}>
                        <strong>Common Modules Included:</strong> My Attendance, Leaves & Helpdesk, Profile Settings, Tasks & Notifications.
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="form-group">
                  <label className="form-label">Designation *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="e.g. Lead Developer, QA Tester, Operations Specialist"
                    value={newUser.designation}
                    onChange={e => setNewUser({ ...newUser, designation: e.target.value })}
                  />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="tel" className="form-input" value={newUser.phone} onChange={e => setNewUser({...newUser, phone: e.target.value})} />
              </div>
              {/* Work Shift & Login Timing */}
              <ShiftConfigSelector
                shiftStartTime={newUser.shiftStartTime}
                shiftEndTime={newUser.shiftEndTime}
                gracePeriodMinutes={newUser.gracePeriodMinutes ?? 15}
                onChange={(updates) => setNewUser({ ...newUser, ...updates })}
              />

              {/* Inactivity Auto Logout */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="form-label mb-0.5 text-slate-800">Inactivity Auto Logout</label>
                    <p className="text-xs text-slate-500">
                      {newUser.autoLogoutEnabled
                        ? `Auto logout after ${newUser.autoLogoutMinutes || 2} min of inactivity`
                        : 'Inactivity auto logout disabled'}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={newUser.autoLogoutEnabled}
                      onChange={e => setNewUser({ ...newUser, autoLogoutEnabled: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {newUser.autoLogoutEnabled && (
                  <div className="pt-2 border-t border-slate-200/70">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Inactivity Duration (Minutes)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        max="120"
                        className="form-input text-xs font-bold"
                        value={newUser.autoLogoutMinutes || 2}
                        onChange={e => setNewUser({ ...newUser, autoLogoutMinutes: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                        placeholder="2"
                      />
                      <div className="flex items-center gap-1">
                        {[2, 5, 10, 15].map(m => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setNewUser({ ...newUser, autoLogoutMinutes: m })}
                            className={`px-2 py-1 text-[11px] rounded-lg font-bold border ${newUser.autoLogoutMinutes === m ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                          >
                            {m}m
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <button type="submit" className="btn-primary w-full" disabled={isCreatingUser}>
                {isCreatingUser ? 'Creating...' : 'Create Employee Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="card p-5 animate-fade-in-up">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-lg flex items-center gap-2" style={{ color: 'var(--foreground)' }}><Clock size={18} className="text-amber-500" /> Late Login Approvals</h3>
            <button onClick={fetchPendingAttendances} className="btn-secondary btn-sm"><RefreshCw size={14}/> Refresh</button>
          </div>
          
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Login Attempt</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingAttendances.map(record => (
                  <tr key={record.id}>
                    <td>
                      <div className="font-medium">{record.user.name}</div>
                      <div className="text-xs text-[var(--muted-foreground)]">{ROLE_LABELS[record.user.role as UserRole]}</div>
                    </td>
                    <td>{record.date}</td>
                    <td className="text-red-500 font-medium">
                      {new Date(record.loginTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td><span className="badge badge-warning">Pending Approval</span></td>
                    <td>
                      <button onClick={() => handleApproveAttendance(record.id)} className="btn-primary btn-sm bg-emerald-600 hover:bg-emerald-700">
                        <CheckCircle size={14} /> Approve Access
                      </button>
                    </td>
                  </tr>
                ))}
                {pendingAttendances.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-8 text-[var(--muted)]">No pending approvals! Everyone logged in on time today.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'leaves' && (
        <div className="card p-5 animate-fade-in-up">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-lg flex items-center gap-2"><Calendar size={18} /> Leave Approvals</h3>
            <button onClick={fetchLeaveRequests} className="btn-secondary btn-sm"><RefreshCw size={14}/> Refresh</button>
          </div>
          
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Duration</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {leaveRequests.map(leave => (
                  <tr key={leave.id}>
                    <td>
                      <div className="font-medium">{leave.user?.name || 'Unknown'}</div>
                      <div className="text-[0.75rem] text-[var(--muted-foreground)] capitalize">{leave.user?.role?.replace('_', ' ')}</div>
                    </td>
                    <td className="whitespace-nowrap">
                      {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                    </td>
                    <td className="max-w-[250px] truncate" title={leave.reason}>{leave.reason}</td>
                    <td>
                      <span className={`badge ${
                        leave.status === 'approved' ? 'badge-success' : 
                        leave.status === 'rejected' ? 'badge-error' : 'badge-warning'
                      }`}>
                        {leave.status}
                      </span>
                    </td>
                    <td>
                      {leave.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button onClick={() => handleUpdateLeaveStatus(leave.id, 'approved')} className="btn-primary btn-sm bg-green-500 hover:bg-green-600 border-none">Approve</button>
                          <button onClick={() => handleUpdateLeaveStatus(leave.id, 'rejected')} className="btn-secondary btn-sm text-red-500 hover:bg-red-500/10 border-red-200">Reject</button>
                        </div>
                      ) : (
                        <span className="text-[0.75rem] text-[var(--muted-foreground)]">Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
                {leaveRequests.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-6 text-[var(--muted-foreground)]">No leave requests found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Blog & Home Page CMS Tab */}
      {activeTab === 'blogs' && (
        <div className="card p-6 animate-fade-in-up">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-bold text-xl text-slate-900 dark:text-white flex items-center gap-2">
                <FileText size={22} className="text-amber-500" />
                Home Page News &amp; Blog Management
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Upload cover images, update titles, authors, and publish blogs shown in the website landing page.
              </p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button onClick={fetchBlogPosts} className="btn-secondary btn-sm flex items-center gap-1.5 cursor-pointer">
                <RefreshCw size={14} className={blogLoading ? 'animate-spin' : ''} /> Refresh
              </button>
              <button onClick={openAddBlog} className="btn-primary btn-sm flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold cursor-pointer">
                <Plus size={16} /> New Blog Post
              </button>
            </div>
          </div>

          {blogLoading ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-slate-400" />
              Loading blog posts...
            </div>
          ) : blogPosts.length === 0 ? (
            <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <FileText size={40} className="mx-auto mb-3 text-slate-400" />
              <h4 className="font-bold text-slate-800 dark:text-slate-200 text-base mb-1">No Blog Posts Found</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Create your first blog post to show it on the Home Page.</p>
              <button onClick={openAddBlog} className="btn-primary btn-sm cursor-pointer">Create Post</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {blogPosts.map(p => (
                <div key={p.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group">
                  <div className="relative aspect-video w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    {p.coverImage ? (
                      <img src={p.coverImage} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1">
                        <FileText size={32} />
                        <span className="text-xs">No cover image</span>
                      </div>
                    )}
                    <span className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider backdrop-blur-md shadow-xs ${
                      p.status === 'published' ? 'bg-emerald-500/90 text-white' : 'bg-amber-500/90 text-white'
                    }`}>
                      {p.status}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-base line-clamp-2 mb-2">{p.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
                        {p.excerpt || p.content}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{p.author || 'GoJobSync Team'}</span>
                        <div className="text-[11px] text-slate-400">{new Date(p.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditBlog(p)}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Edit size={13} /> Change Image / Edit
                        </button>
                        <button
                          onClick={() => handleDeleteBlog(p.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Blog & Image Edit/Add Modal */}
      {showBlogModal && (
        <div className="modal-overlay fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="modal-content bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <FileText size={20} className="text-amber-500" />
                {editingBlogId ? 'Edit Blog Post & Cover Image' : 'New Blog Post'}
              </h3>
              <button onClick={() => setShowBlogModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveBlog} className="space-y-4">
              {/* Cover Image Upload - Highlighted */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-700/50">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  Cover Image (Home Page Visual)
                </label>
                {blogForm.coverImage ? (
                  <div className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 mb-3 bg-white dark:bg-slate-900 max-h-52 flex items-center justify-center">
                    <img src={blogForm.coverImage} alt="Cover Preview" className="max-h-52 w-auto object-contain rounded" />
                    <button
                      type="button"
                      onClick={() => setBlogForm(prev => ({ ...prev, coverImage: '' }))}
                      className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1.5 shadow-md hover:bg-red-700 transition cursor-pointer"
                      title="Remove Image"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : null}
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    id="blog-image-upload"
                    onChange={handleBlogImageUpload}
                    className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-400 hover:file:bg-blue-100 cursor-pointer"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                  📁 Click &quot;Choose File&quot; to select any image from your computer. It will automatically update the card image on the Home Page.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Post Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Top 10 Tips to Land Your Dream IT Job in 2026"
                  value={blogForm.title}
                  onChange={e => setBlogForm(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Author Name</label>
                  <input
                    type="text"
                    placeholder="GoJobSync Team"
                    value={blogForm.author}
                    onChange={e => setBlogForm(prev => ({ ...prev, author: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <select
                    value={blogForm.status}
                    onChange={e => setBlogForm(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="published">Published (Visible on Home Page)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Short Excerpt / Summary</label>
                <textarea
                  rows={2}
                  placeholder="Brief 1-2 sentence preview shown on the card..."
                  value={blogForm.excerpt}
                  onChange={e => setBlogForm(prev => ({ ...prev, excerpt: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Content</label>
                <textarea
                  rows={4}
                  placeholder="Full article content..."
                  value={blogForm.content}
                  onChange={e => setBlogForm(prev => ({ ...prev, content: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowBlogModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
                >
                  {editingBlogId ? 'Update Post & Image' : 'Publish Blog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* Modals */}
      {selectedEmployeeForAttendance && (
        <EmployeeAttendanceModal 
          employee={selectedEmployeeForAttendance} 
          onClose={() => setSelectedEmployeeForAttendance(null)} 
        />
      )}

      {/* Edit Employee Modal */}
      {editingEmployee && (
        <div className="modal-overlay">
          <div className="modal-content animate-fade-in-up" style={{ maxWidth: '500px' }}>
            <div className="modal-header flex justify-between items-center mb-4">
              <h3 className="font-semibold text-lg flex items-center gap-2"><Edit size={18}/> Edit Employee</h3>
              <button onClick={() => setEditingEmployee(null)} className="btn-ghost p-1 rounded-md hover:bg-slate-100"><X size={18}/></button>
            </div>
            <form onSubmit={handleUpdateUser} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input type="text" className="form-input" required value={editingEmployee.name} onChange={e => setEditingEmployee({...editingEmployee, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input type="email" className="form-input" required value={editingEmployee.email} onChange={e => setEditingEmployee({...editingEmployee, email: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select className="form-input" required value={editingEmployee.role} onChange={e => setEditingEmployee({...editingEmployee, role: e.target.value})}>
                  <optgroup label="Management & Leadership">
                    <option value="super_admin">Super Admin</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin_erp">Super Admin ERP</option>
                    <option value="admin_erp">Admin ERP</option>
                  </optgroup>
                  <optgroup label="Sales & Business Development">
                    <option value="dms">DMS</option>
                    <option value="coordinator">Coordinator</option>
                  </optgroup>
                  <optgroup label="Recruitment & Talent">
                    <option value="recruiter">Recruiter</option>
                    <option value="interviewer">Interviewer</option>
                  </optgroup>
                  <optgroup label="Campus Placements">
                    <option value="placement_coordinator">Placement Coordinator</option>
                  </optgroup>
                  <optgroup label="HR & Internal Operations">
                    <option value="hr">HR Professional</option>
                    <option value="hr_operation">HR & Operations</option>
                    <option value="operation">Operations</option>
                  </optgroup>
                  <optgroup label="Support & Tech">
                    <option value="application_support">Application Support</option>
                    <option value="developer">Developer</option>
                    <option value="tester">Testing</option>
                  </optgroup>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Designation</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Project Lead, Full Stack Developer, HR Specialist"
                  value={editingEmployee.designation || ''}
                  onChange={e => setEditingEmployee({ ...editingEmployee, designation: e.target.value })}
                />
              </div>
              {/* Shift Timing in Edit Modal */}
              <div className="space-y-2.5">
                <ShiftConfigSelector
                  shiftStartTime={editingEmployee.shiftStartTime || 'auto'}
                  shiftEndTime={editingEmployee.shiftEndTime || 'auto'}
                  gracePeriodMinutes={editingEmployee.gracePeriodMinutes ?? 15}
                  onChange={(updates) => setEditingEmployee({ ...editingEmployee, ...updates })}
                />
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Inactivity Timeout (mins)</label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={editingEmployee.autoLogoutMinutes ?? 2}
                      onChange={e => setEditingEmployee({ ...editingEmployee, autoLogoutMinutes: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                    <span className="text-xs font-semibold text-slate-700">Inactivity Auto-Logout</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={editingEmployee.autoLogoutEnabled !== false}
                        onChange={e => setEditingEmployee({ ...editingEmployee, autoLogoutEnabled: e.target.checked })}
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="flex items-center gap-2 mt-2">
                  <input type="checkbox" id="isActiveCheck" checked={editingEmployee.isActive} onChange={e => setEditingEmployee({...editingEmployee, isActive: e.target.checked})} className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
                  <label htmlFor="isActiveCheck" className="text-sm text-slate-700">Account is Active</label>
                </div>
              </div>
              <button type="submit" disabled={isUpdatingUser} className="btn-primary w-full mt-6 flex justify-center py-2.5">
                {isUpdatingUser ? 'Saving Changes...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
