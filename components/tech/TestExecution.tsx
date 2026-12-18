'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  PlayCircle, CheckCircle2, XCircle, AlertTriangle, SkipForward, RotateCcw, 
  Search, Filter, Bug, Check, ArrowRight, Layers, FileText, CheckCircle, 
  HelpCircle, AlertCircle, X, ShieldAlert, Crown, Code, UserCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { 
  parseTestCaseDetails, 
  serializeTestCaseDetails, 
  parseBugDetails, 
  serializeBugDetails,
  RichTestCaseDetails 
} from '@/lib/qaHelpers';

type TestCase = {
  id: string;
  projectId: string | null;
  title: string;
  description: string | null;
  status: string;
  severity: string;
  authorId: string | null;
  project: { id?: string; name: string } | null;
  createdAt: string;
};

interface ProjectData {
  id: string;
  name: string;
}

interface EmployeeData {
  id: string;
  name: string;
  email?: string;
  role?: string;
  designation?: string;
}

export default function TestExecution() {
  const { user } = useAuth();
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [employees, setEmployees] = useState<EmployeeData[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all'); // all, pending, passed, failed, blocked, skipped

  // Actual result draft map [testCaseId -> string]
  const [actualResults, setActualResults] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  // Defect logging modal state
  const [bugModalOpen, setBugModalOpen] = useState(false);
  const [bugFromTest, setBugFromTest] = useState<{
    testCaseId: string;
    tcIdStr: string;
    projectId: string;
    projectName: string;
    module: string;
    title: string;
    description: string;
    expectedResult: string;
    actualResult: string;
    severity: string;
    priority: string;
    assigneeId: string;
  } | null>(null);
  const [isSubmittingBug, setIsSubmittingBug] = useState(false);

  useEffect(() => {
    fetchTestCases();
    fetchProjects();
    fetchEmployees();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/tech/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(Array.isArray(data) ? data : []);
      }
    } catch (e) {}
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch('/api/admin/employees?role=developer,tester,tech,admin');
      if (res.ok) {
        const data = await res.json();
        setEmployees(Array.isArray(data) ? data : []);
      }
    } catch (e) {}
  };

  const fetchTestCases = async () => {
    try {
      const res = await fetch('/api/tech/test-cases');
      if (res.ok) {
        const data: TestCase[] = await res.json();
        setTestCases(Array.isArray(data) ? data : []);
        
        // Initialize actual results map from stored metadata
        const initialDrafts: Record<string, string> = {};
        for (const tc of data) {
          const parsed = parseTestCaseDetails(tc.description);
          if (parsed.actualResult) {
            initialDrafts[tc.id] = parsed.actualResult;
          }
        }
        setActualResults(initialDrafts);
      }
    } catch (error) {
      toast.error('Failed to load test cases');
    } finally {
      setLoading(false);
    }
  };

  // Unique modules list for filter dropdown
  const moduleList = useMemo(() => {
    const set = new Set<string>();
    testCases.forEach(tc => {
      const details = parseTestCaseDetails(tc.description);
      if (details.module) set.add(details.module);
    });
    return Array.from(set).sort();
  }, [testCases]);

  // Filtered test cases
  const filteredTestCases = useMemo(() => {
    return testCases.filter(tc => {
      const details = parseTestCaseDetails(tc.description);
      const matchesSearch = 
        tc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (details.testCaseId && details.testCaseId.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (details.testScenario && details.testScenario.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (details.module && details.module.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesProject = selectedProjectId === 'all' || tc.projectId === selectedProjectId;
      const matchesModule = selectedModule === 'all' || details.module === selectedModule;

      const normStatus = tc.status.toLowerCase();
      let matchesStatus = true;
      if (statusFilter === 'pending') {
        matchesStatus = normStatus === 'pending' || normStatus === 'not executed' || !normStatus;
      } else if (statusFilter === 'passed') {
        matchesStatus = normStatus === 'passed';
      } else if (statusFilter === 'failed') {
        matchesStatus = normStatus === 'failed';
      } else if (statusFilter === 'blocked') {
        matchesStatus = normStatus === 'blocked';
      } else if (statusFilter === 'skipped') {
        matchesStatus = normStatus === 'skipped';
      }

      return matchesSearch && matchesProject && matchesModule && matchesStatus;
    });
  }, [testCases, searchTerm, selectedProjectId, selectedModule, statusFilter]);

  // Counts summary
  const counts = useMemo(() => {
    let pending = 0, passed = 0, failed = 0, blocked = 0, skipped = 0;
    testCases.forEach(tc => {
      const s = tc.status.toLowerCase();
      if (s === 'passed') passed++;
      else if (s === 'failed') failed++;
      else if (s === 'blocked') blocked++;
      else if (s === 'skipped') skipped++;
      else pending++;
    });
    return { total: testCases.length, pending, passed, failed, blocked, skipped };
  }, [testCases]);

  // Execute test case status update
  const executeTestCase = async (tc: TestCase, newStatus: 'passed' | 'failed' | 'blocked' | 'skipped' | 'pending') => {
    setSavingId(tc.id);
    const existingDetails = parseTestCaseDetails(tc.description);
    const actualRes = actualResults[tc.id] || (newStatus === 'passed' ? 'As expected' : '');

    const updatedDetails: RichTestCaseDetails = {
      ...existingDetails,
      actualResult: actualRes,
      executionStatus: newStatus.charAt(0).toUpperCase() + newStatus.slice(1),
      executedAt: new Date().toISOString(),
      executedBy: user?.name || 'QA Tester'
    };

    const newDescription = serializeTestCaseDetails(updatedDetails);

    // Optimistic update
    setTestCases(prev => prev.map(item => item.id === tc.id ? { ...item, status: newStatus, description: newDescription } : item));

    try {
      const res = await fetch(`/api/tech/test-cases/${tc.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status: newStatus,
          description: newDescription
        })
      });

      if (!res.ok) throw new Error('Failed to update status');

      if (newStatus === 'passed') toast.success(`Marked as Passed`);
      else if (newStatus === 'failed') toast.error(`Marked as Failed`);
      else if (newStatus === 'blocked') toast('Marked as Blocked', { icon: '⚠️' });
      else if (newStatus === 'skipped') toast('Marked as Skipped', { icon: '⏭️' });
      else toast('Reset to Pending', { icon: '🔄' });
    } catch (error) {
      toast.error('Failed to update test case');
      fetchTestCases();
    } finally {
      setSavingId(null);
    }
  };

  // Open Log Bug modal from failed test case
  const handleOpenBugModal = (tc: TestCase) => {
    const details = parseTestCaseDetails(tc.description);
    const actual = actualResults[tc.id] || details.actualResult || 'Observed failure during execution';
    const tcCode = details.testCaseId || `TC-${tc.id.slice(-4).toUpperCase()}`;

    // Auto find developer for this project
    let suggestedAssignee = '';
    const proj = projects.find(p => p.id === tc.projectId);
    if (employees.length > 0) {
      const dev = employees.find(e => e.role === 'developer' || (e.designation || '').toLowerCase().includes('dev'));
      if (dev) suggestedAssignee = dev.id;
    }

    setBugFromTest({
      testCaseId: tc.id,
      tcIdStr: tcCode,
      projectId: tc.projectId || projects[0]?.id || '',
      projectName: tc.project?.name || proj?.name || 'General Platform',
      module: details.module || 'General',
      title: `[${tcCode}] Defect in ${tc.title}`,
      description: `Steps to Reproduce:\n${details.testSteps || 'Refer to test case steps.'}\n\nPreconditions:\n${details.precondition || 'None'}\n\nTest Data:\n${details.testData || 'N/A'}`,
      expectedResult: details.expectedResult || 'Should work as specified.',
      actualResult: actual,
      severity: tc.severity || 'high',
      priority: 'P2 - High',
      assigneeId: suggestedAssignee
    });

    setBugModalOpen(true);
  };

  // Submit Bug directly from test case failure
  const handleSubmitBug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bugFromTest) return;
    if (!bugFromTest.projectId) return toast.error('Please select target project');
    if (!bugFromTest.title) return toast.error('Title is required');

    setIsSubmittingBug(true);
    try {
      const richDetails = {
        bugId: `BUG-${bugFromTest.tcIdStr.replace('TC-', '')}`,
        module: bugFromTest.module,
        defectDescription: bugFromTest.description,
        expectedResult: bugFromTest.expectedResult,
        actualResult: bugFromTest.actualResult,
        priority: bugFromTest.priority,
        linkedTestCaseId: bugFromTest.testCaseId,
        rawText: bugFromTest.description
      };

      const res = await fetch('/api/tech/bugs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: bugFromTest.title,
          description: serializeBugDetails(richDetails),
          severity: bugFromTest.severity,
          projectId: bugFromTest.projectId,
          assigneeId: bugFromTest.assigneeId || null,
          reporterId: user?.id || null,
          status: 'open'
        })
      });

      if (!res.ok) throw new Error('Failed to create bug');

      // Also ensure test case is marked failed with this actual result
      const targetTc = testCases.find(t => t.id === bugFromTest.testCaseId);
      if (targetTc && targetTc.status !== 'failed') {
        await executeTestCase(targetTc, 'failed');
      }

      toast.success('Defect successfully logged & assigned to developer!');
      setBugModalOpen(false);
      setBugFromTest(null);
    } catch (error) {
      toast.error('Failed to log bug from test');
    } finally {
      setIsSubmittingBug(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    switch (s) {
      case 'passed':
        return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">🟢 Passed</span>;
      case 'failed':
        return <span className="bg-red-50 text-red-700 border border-red-200 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">🔴 Failed</span>;
      case 'blocked':
        return <span className="bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">🟠 Blocked</span>;
      case 'skipped':
        return <span className="bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">⚪ Skipped</span>;
      default:
        return <span className="bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">⏳ Not Executed</span>;
    }
  };

  const getSeverityBadge = (severity: string) => {
    const s = (severity || 'medium').toLowerCase();
    switch (s) {
      case 'critical':
      case 'blocker':
        return <span className="bg-red-50 text-red-700 border border-red-200 text-[11px] font-extrabold px-2 py-0.5 rounded uppercase">Critical</span>;
      case 'high':
      case 'major':
        return <span className="bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-bold px-2 py-0.5 rounded uppercase">High</span>;
      case 'low':
      case 'minor':
      case 'trivial':
        return <span className="bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold px-2 py-0.5 rounded uppercase">Low</span>;
      default:
        return <span className="bg-yellow-50 text-yellow-800 border border-yellow-200 text-[11px] font-semibold px-2 py-0.5 rounded uppercase">Medium</span>;
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-xs font-bold text-slate-500">Loading Test Execution Queue...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Metrics Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <PlayCircle className="text-blue-600" size={24} />
              <h1 className="text-lg font-extrabold text-slate-900">Test Execution Queue</h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Execute test cases step-by-step, capture actual results, and log 1-click defects for developers.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-slate-100 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200">
              Total: {counts.total}
            </span>
            <span className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-xl text-xs font-bold border border-blue-200">
              Pending: {counts.pending}
            </span>
            <span className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl text-xs font-bold border border-emerald-200">
              Passed: {counts.passed}
            </span>
            <span className="bg-red-50 text-red-700 px-3 py-1.5 rounded-xl text-xs font-bold border border-red-200">
              Failed: {counts.failed}
            </span>
            <span className="bg-amber-50 text-amber-700 px-3 py-1.5 rounded-xl text-xs font-bold border border-amber-200">
              Blocked: {counts.blocked}
            </span>
            <span className="bg-slate-50 text-slate-600 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200">
              Skipped: {counts.skipped}
            </span>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search by ID, title, scenario, or module..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:bg-white outline-none"
            >
              <option value="all">📁 All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:bg-white outline-none"
            >
              <option value="all">🧩 All Modules</option>
              {moduleList.map(mod => (
                <option key={mod} value={mod}>{mod}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="mt-3 flex flex-wrap gap-1.5 pt-2">
          {[
            { id: 'all', label: 'All Tests' },
            { id: 'pending', label: 'To Execute (Pending)' },
            { id: 'passed', label: 'Passed' },
            { id: 'failed', label: 'Failed' },
            { id: 'blocked', label: 'Blocked' },
            { id: 'skipped', label: 'Skipped' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Test Execution Cards List */}
      {filteredTestCases.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <CheckCircle className="mx-auto h-12 w-12 text-emerald-400 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No test cases matching filter</h3>
          <p className="text-xs text-slate-500 mt-1">Try resetting the search or status filters above.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTestCases.map(tc => {
            const details = parseTestCaseDetails(tc.description);
            const tcId = details.testCaseId || `TC-${tc.id.slice(-4).toUpperCase()}`;
            const isSaving = savingId === tc.id;
            const currentActual = actualResults[tc.id] ?? details.actualResult ?? '';

            return (
              <div 
                key={tc.id} 
                className={`bg-white rounded-2xl border transition-all p-5 shadow-xs ${
                  tc.status === 'failed' ? 'border-red-200 hover:border-red-300 bg-red-50/20' :
                  tc.status === 'passed' ? 'border-emerald-200 hover:border-emerald-300' :
                  tc.status === 'blocked' ? 'border-amber-200 hover:border-amber-300' :
                  'border-slate-200 hover:border-blue-300'
                }`}
              >
                {/* Header row: ID, Module, Project, Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold bg-blue-100 text-blue-800 px-2.5 py-1 rounded-lg">
                      {tcId}
                    </span>
                    <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                      {details.module || 'General'}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      • {tc.project?.name || 'General Platform'}
                    </span>
                    {getSeverityBadge(tc.severity)}
                  </div>

                  <div className="flex items-center gap-2">
                    {getStatusBadge(tc.status)}
                    {details.executedAt && (
                      <span className="text-[11px] text-slate-400 hidden sm:inline">
                        Executed: {new Date(details.executedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                {/* Title & Scenario */}
                <div className="mt-3">
                  <h3 className="text-sm font-extrabold text-slate-900">{tc.title}</h3>
                  {details.testScenario && (
                    <p className="text-xs font-medium text-slate-600 mt-0.5">
                      <strong>Scenario:</strong> {details.testScenario}
                    </p>
                  )}
                </div>

                {/* Specifications Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 text-xs">
                  {/* Precondition & Steps */}
                  <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 space-y-2">
                    {details.precondition && (
                      <div>
                        <span className="font-bold text-slate-700 block mb-0.5">Preconditions:</span>
                        <div className="text-slate-600 whitespace-pre-line text-[11px] bg-white p-2 rounded border border-slate-100">
                          {details.precondition}
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="font-bold text-slate-700 block mb-0.5">Test Steps:</span>
                      <div className="text-slate-700 whitespace-pre-line text-[11px] bg-white p-2.5 rounded border border-slate-100 font-mono">
                        {details.testSteps || details.rawText || 'No steps provided.'}
                      </div>
                    </div>
                    {details.testData && (
                      <div>
                        <span className="font-bold text-slate-700 block mb-0.5">Test Data:</span>
                        <div className="text-slate-600 text-[11px] bg-white p-1.5 rounded border border-slate-100 font-mono">
                          {details.testData}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Expected vs Actual Result */}
                  <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 flex flex-col justify-between space-y-3">
                    <div>
                      <span className="font-bold text-blue-800 block mb-0.5 flex items-center gap-1">
                        <CheckCircle2 size={13} className="text-blue-600" /> Expected Result:
                      </span>
                      <div className="text-slate-700 text-xs bg-blue-50/50 p-2.5 rounded-lg border border-blue-100">
                        {details.expectedResult || 'Expected system behavior as per requirement.'}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-700 flex items-center gap-1">
                          <FileText size={13} className="text-slate-500" /> Actual Result (Observed):
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setActualResults(prev => ({ ...prev, [tc.id]: details.expectedResult || 'Functioning correctly as expected.' }));
                            }}
                            className="text-[10px] text-blue-600 hover:underline font-semibold cursor-pointer"
                          >
                            Copy Expected
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Describe actual behavior during execution..."
                        value={currentActual}
                        onChange={(e) => {
                          const val = e.target.value;
                          setActualResults(prev => ({ ...prev, [tc.id]: val }));
                        }}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Execution Controls Bar */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Status Buttons: Pass, Fail, Block, Skip */}
                    <button
                      disabled={isSaving}
                      onClick={() => executeTestCase(tc, 'passed')}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        tc.status === 'passed' 
                          ? 'bg-emerald-600 text-white shadow-xs' 
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      <CheckCircle2 size={15} /> Pass
                    </button>

                    <button
                      disabled={isSaving}
                      onClick={() => executeTestCase(tc, 'failed')}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        tc.status === 'failed' 
                          ? 'bg-red-600 text-white shadow-xs' 
                          : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                      }`}
                    >
                      <XCircle size={15} /> Fail
                    </button>

                    <button
                      disabled={isSaving}
                      onClick={() => executeTestCase(tc, 'blocked')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        tc.status === 'blocked'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                      }`}
                    >
                      <AlertTriangle size={14} /> Block
                    </button>

                    <button
                      disabled={isSaving}
                      onClick={() => executeTestCase(tc, 'skipped')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        tc.status === 'skipped'
                          ? 'bg-slate-700 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      <SkipForward size={14} /> Skip
                    </button>

                    {tc.status !== 'pending' && (
                      <button
                        disabled={isSaving}
                        onClick={() => executeTestCase(tc, 'pending')}
                        title="Reset to Pending"
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                      >
                        <RotateCcw size={14} />
                      </button>
                    )}
                  </div>

                  {/* 1-Click Log Bug Action */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenBugModal(tc)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer shadow-xs ${
                        tc.status === 'failed' 
                          ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse' 
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      <Bug size={14} />
                      {tc.status === 'failed' ? '🚨 Log Defect from Failure' : 'Log Defect'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 1-Click Log Bug Modal (Pre-populated from Test Case) */}
      {bugModalOpen && bugFromTest && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between p-5 border-b border-red-100 bg-red-50">
              <div className="flex items-center gap-2">
                <Bug size={20} className="text-red-600" />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">1-Click Defect Logger</h2>
                  <p className="text-[11px] text-red-800">Auto-populated from {bugFromTest.tcIdStr}</p>
                </div>
              </div>
              <button
                onClick={() => { setBugModalOpen(false); setBugFromTest(null); }}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitBug} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target Project *</label>
                  <select
                    required
                    value={bugFromTest.projectId}
                    onChange={(e) => setBugFromTest({ ...bugFromTest, projectId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold focus:ring-1 focus:ring-red-500 bg-white"
                  >
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Module *</label>
                  <input
                    type="text"
                    required
                    value={bugFromTest.module}
                    onChange={(e) => setBugFromTest({ ...bugFromTest, module: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Bug Title *</label>
                <input
                  type="text"
                  required
                  value={bugFromTest.title}
                  onChange={(e) => setBugFromTest({ ...bugFromTest, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold focus:ring-1 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Steps to Reproduce *</label>
                <textarea
                  rows={3}
                  required
                  value={bugFromTest.description}
                  onChange={(e) => setBugFromTest({ ...bugFromTest, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-medium focus:ring-1 focus:ring-red-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Expected Result *</label>
                  <textarea
                    rows={2}
                    required
                    value={bugFromTest.expectedResult}
                    onChange={(e) => setBugFromTest({ ...bugFromTest, expectedResult: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-medium focus:ring-1 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Actual Result (Defect) *</label>
                  <textarea
                    rows={2}
                    required
                    value={bugFromTest.actualResult}
                    onChange={(e) => setBugFromTest({ ...bugFromTest, actualResult: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-medium focus:ring-1 focus:ring-red-500 text-red-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Severity</label>
                  <select
                    value={bugFromTest.severity}
                    onChange={(e) => setBugFromTest({ ...bugFromTest, severity: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-bold bg-white"
                  >
                    <option value="low">🔵 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🟠 High</option>
                    <option value="critical">🔴 Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={bugFromTest.priority}
                    onChange={(e) => setBugFromTest({ ...bugFromTest, priority: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-bold bg-white"
                  >
                    <option value="P1 - Urgent">P1 - Urgent</option>
                    <option value="P2 - High">P2 - High</option>
                    <option value="P3 - Medium">P3 - Medium</option>
                    <option value="P4 - Low">P4 - Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Assign Developer *</label>
                  <select
                    value={bugFromTest.assigneeId}
                    onChange={(e) => setBugFromTest({ ...bugFromTest, assigneeId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-bold bg-white"
                  >
                    <option value="">-- Choose Developer --</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.designation || emp.role || 'Dev'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setBugModalOpen(false); setBugFromTest(null); }}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBug}
                  className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmittingBug ? 'Logging Defect...' : 'Log Bug & Mark Test Failed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
