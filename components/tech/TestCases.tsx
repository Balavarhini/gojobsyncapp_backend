'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus, X, Trash2, Edit2, PlayCircle, CheckCircle, XCircle, Crown, Code,
  TestTube2, Layers, UserCheck, Download, Upload, FileSpreadsheet, Eye,
  Search, Filter, CheckCircle2, AlertCircle, FileText
} from 'lucide-react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { parseTestCaseDetails, serializeTestCaseDetails, RichTestCaseDetails } from '@/lib/qaHelpers';

interface ProjectTeamMember {
  name: string;
  designation?: string;
  roleType?: 'lead' | 'employee' | 'intern' | string;
  id?: string;
  email?: string;
}

interface ProjectData {
  id: string;
  name: string;
  description?: string | null;
  status?: string;
  teamMembers?: string | ProjectTeamMember[] | null;
}

interface EmployeeData {
  id: string;
  name: string;
  email?: string;
  role?: string;
  designation?: string;
}

type TestCase = {
  id: string;
  projectId: string | null;
  title: string;
  description: string | null;
  status: string;
  authorId: string | null;
  project: { name: string } | null;
};

const MODULE_OPTIONS = [
  'Authentication & Login',
  'Candidate Portal & Registrations',
  'Employer Portal & Postings',
  'Mega Job Fair Control',
  'HR Operations & Employee DB',
  'Attendance & Shifts',
  'Daily Work Reports',
  'Payment Gateway & Checkout',
  'Admin Suite & Permissions',
  'General Systems'
];

export default function TestCases() {
  const { user } = useAuth();
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [employees, setEmployees] = useState<EmployeeData[]>([]);
  const [loading, setLoading] = useState(true);

  // View state: 'test_cases' | 'scenarios'
  const [activeTab, setActiveTab] = useState<'test_cases' | 'scenarios'>('test_cases');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState('ALL');
  const [selectedProjectFilter, setSelectedProjectFilter] = useState('ALL');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedDetailTestCase, setSelectedDetailTestCase] = useState<any | null>(null);

  // Form State
  const [formTestCase, setFormTestCase] = useState({
    id: '',
    testCaseId: '',
    module: MODULE_OPTIONS[0],
    testScenario: '',
    precondition: '',
    testSteps: '',
    testData: '',
    expectedResult: '',
    priority: 'Medium',
    severity: 'Minor',
    status: 'pending',
    projectId: '',
    authorId: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Excel Import state
  const [importProjectId, setImportProjectId] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreviewRows, setImportPreviewRows] = useState<any[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    } catch {}
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch('/api/admin/employees?role=tester,developer,tech,admin');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setEmployees(data);
      }
    } catch {}
  };

  const fetchTestCases = async () => {
    try {
      const res = await fetch('/api/tech/test-cases');
      if (res.ok) {
        setTestCases(await res.json());
      }
    } catch {
      toast.error('Failed to load test cases');
    } finally {
      setLoading(false);
    }
  };

  // Enriched test cases
  const enrichedTestCases = useMemo(() => {
    return testCases.map(tc => {
      const details = parseTestCaseDetails(tc.description);
      return {
        ...tc,
        details,
        testCaseId: details.testCaseId || `TC-${tc.id.slice(-4).toUpperCase()}`,
        module: details.module || 'General',
        testScenario: details.testScenario || tc.title.replace(/^\[.*?\]\s*/, ''),
        priority: details.priority || 'Medium',
        severity: details.severity || 'Minor',
        expectedResult: details.expectedResult || '',
      };
    });
  }, [testCases]);

  // Unique modules
  const allModules = useMemo(() => {
    const set = new Set<string>(MODULE_OPTIONS);
    enrichedTestCases.forEach(tc => set.add(tc.module));
    return Array.from(set).filter(Boolean);
  }, [enrichedTestCases]);

  // Filtered Test Cases
  const filteredTestCases = useMemo(() => {
    return enrichedTestCases.filter(tc => {
      const matchesSearch =
        tc.testCaseId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tc.testScenario.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tc.details.testSteps?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tc.expectedResult.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesModule = selectedModule === 'ALL' || tc.module === selectedModule;
      const matchesProj = selectedProjectFilter === 'ALL' || tc.projectId === selectedProjectFilter;

      return matchesSearch && matchesModule && matchesProj;
    });
  }, [enrichedTestCases, searchTerm, selectedModule, selectedProjectFilter]);

  // Test Scenarios aggregated view
  const scenariosGrouped = useMemo(() => {
    const map = new Map<string, any[]>();
    filteredTestCases.forEach(tc => {
      const mod = tc.module;
      if (!map.has(mod)) map.set(mod, []);
      map.get(mod)!.push(tc);
    });
    return Array.from(map.entries());
  }, [filteredTestCases]);

  // Open modal for Create or Edit
  const handleOpenModal = (tc?: any) => {
    if (tc) {
      setFormTestCase({
        id: tc.id,
        testCaseId: tc.testCaseId,
        module: tc.module,
        testScenario: tc.testScenario,
        precondition: tc.details.precondition || '',
        testSteps: tc.details.testSteps || '',
        testData: tc.details.testData || '',
        expectedResult: tc.expectedResult,
        priority: tc.priority,
        severity: tc.severity,
        status: tc.status,
        projectId: tc.projectId || projects[0]?.id || '',
        authorId: tc.authorId || user?.id || ''
      });
    } else {
      const nextNum = enrichedTestCases.length + 1;
      setFormTestCase({
        id: '',
        testCaseId: `TC-${String(nextNum).padStart(3, '0')}`,
        module: MODULE_OPTIONS[0],
        testScenario: '',
        precondition: '',
        testSteps: '1. \n2. \n3. ',
        testData: '',
        expectedResult: '',
        priority: 'Medium',
        severity: 'Minor',
        status: 'pending',
        projectId: projects[0]?.id || '',
        authorId: user?.id || ''
      });
    }
    setIsModalOpen(true);
  };

  const handleSaveTestCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTestCase.testScenario.trim()) {
      return toast.error('Test Scenario / Title is required');
    }
    if (!formTestCase.expectedResult.trim()) {
      return toast.error('Expected Result is required');
    }

    setIsSubmitting(true);
    try {
      const richDetails: RichTestCaseDetails = {
        testCaseId: formTestCase.testCaseId.trim() || `TC-${Date.now().toString().slice(-4)}`,
        module: formTestCase.module,
        testScenario: formTestCase.testScenario.trim(),
        precondition: formTestCase.precondition.trim(),
        testSteps: formTestCase.testSteps.trim(),
        testData: formTestCase.testData.trim(),
        expectedResult: formTestCase.expectedResult.trim(),
        priority: formTestCase.priority,
        severity: formTestCase.severity,
        executionStatus: formTestCase.status === 'passed' ? 'Passed' : formTestCase.status === 'failed' ? 'Failed' : 'Not Executed',
        rawText: formTestCase.testScenario.trim(),
      };

      const payload = {
        title: `[${richDetails.testCaseId}] ${richDetails.testScenario}`,
        description: serializeTestCaseDetails(richDetails),
        status: formTestCase.status,
        projectId: formTestCase.projectId || null,
        authorId: formTestCase.authorId || null,
      };

      const isEditing = !!formTestCase.id;
      const url = isEditing ? `/api/tech/test-cases/${formTestCase.id}` : '/api/tech/test-cases';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Failed to save test case');
      toast.success(isEditing ? 'Test case updated successfully!' : 'Test case created successfully!');
      setIsModalOpen(false);
      fetchTestCases();
    } catch {
      toast.error('Failed to save test case');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this test case?')) return;
    try {
      const res = await fetch(`/api/tech/test-cases/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      toast.success('Test case deleted');
      fetchTestCases();
    } catch {
      toast.error('Failed to delete test case');
    }
  };

  // Download Excel Template
  const handleDownloadTemplate = () => {
    window.location.href = '/api/tech/test-cases/template';
  };

  // Export Filtered Test Cases to Excel
  const handleExportTestCases = () => {
    try {
      const rows = filteredTestCases.map(tc => ({
        'Test Case ID': tc.testCaseId,
        'Module': tc.module,
        'Test Scenario': tc.testScenario,
        'Precondition': tc.details.precondition || '',
        'Test Steps': tc.details.testSteps || '',
        'Test Data': tc.details.testData || '',
        'Expected Result': tc.expectedResult,
        'Priority': tc.priority,
        'Severity': tc.severity,
        'Status': tc.status,
        'Project': tc.project?.name || 'General',
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'TestCases');
      XLSX.writeFile(wb, `TestCases_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success(`Exported ${rows.length} test cases to Excel!`);
    } catch {
      toast.error('Failed to export test cases');
    }
  };

  // Handle Excel File Selected for Import
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFile(file);
    setImportErrors([]);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const sheetName = wb.SheetNames[0];
        const ws = wb.Sheets[sheetName];
        const data: any[] = XLSX.utils.sheet_to_json(ws);

        if (data.length === 0) {
          setImportErrors(['Uploaded sheet is empty. Please add rows with test case data.']);
          setImportPreviewRows([]);
          return;
        }

        // Validate first rows
        const errs: string[] = [];
        data.forEach((row, idx) => {
          const title = row['Test Scenario'] || row['Title'] || row['testScenario'];
          const expected = row['Expected Result'] || row['expectedResult'];
          if (!title) errs.push(`Row ${idx + 2}: Missing Test Scenario`);
          if (!expected) errs.push(`Row ${idx + 2}: Missing Expected Result`);
        });

        setImportErrors(errs);
        setImportPreviewRows(data);
      } catch (err: any) {
        setImportErrors([`Failed to parse Excel file: ${err.message}`]);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Submit Bulk Import
  const handleConfirmImport = async () => {
    if (importPreviewRows.length === 0) return toast.error('No rows to import');

    setIsImporting(true);
    try {
      const res = await fetch('/api/tech/test-cases/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: importProjectId || projects[0]?.id || null,
          testCases: importPreviewRows,
          authorId: user?.id || null,
        }),
      });

      if (!res.ok) throw new Error('Failed to import');
      const result = await res.json();
      toast.success(`Successfully imported ${result.importedCount} test cases!`);
      if (result.skippedCount > 0) {
        toast(`Skipped ${result.skippedCount} duplicate/invalid rows.`, { icon: 'ℹ️' });
      }

      setIsImportModalOpen(false);
      setImportFile(null);
      setImportPreviewRows([]);
      fetchTestCases();
    } catch {
      toast.error('Failed to import test cases');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Actions */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <TestTube2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Test Cases &amp; Scenario Hub</h2>
              <p className="text-xs text-slate-500">Design test steps, manage modules, import bulk Excel test sheets, and assign QA testers.</p>
            </div>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={() => setActiveTab('test_cases')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'test_cases'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Test Cases ({filteredTestCases.length})
            </button>
            <button
              onClick={() => setActiveTab('scenarios')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'scenarios'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Test Scenarios ({scenariosGrouped.length} Modules)
            </button>
          </div>
        </div>

        {/* Action Buttons: Add, Import, Download Template, Export */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Download Template */}
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition shadow-2xs"
            title="Download standard Excel import template"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Excel Template</span>
          </button>

          {/* Import Excel */}
          <button
            type="button"
            onClick={() => {
              setImportProjectId(projects[0]?.id || '');
              setImportFile(null);
              setImportPreviewRows([]);
              setImportErrors([]);
              setIsImportModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition shadow-2xs"
            title="Bulk import test cases from Excel file"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-600" />
            <span>Import Excel</span>
          </button>

          {/* Export to Excel */}
          <button
            type="button"
            onClick={handleExportTestCases}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition shadow-2xs"
            title="Export filtered test cases to Excel file"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export</span>
          </button>

          {/* Add Test Case */}
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Test Case</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-md bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by ID, scenario, steps, or expected result..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs bg-transparent outline-none text-slate-800 placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Module Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="font-semibold">Module:</span>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="text-xs font-bold text-blue-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 outline-none"
            >
              <option value="ALL">All Modules</option>
              {allModules.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* Project Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="font-semibold">Project:</span>
            <select
              value={selectedProjectFilter}
              onChange={(e) => setSelectedProjectFilter(e.target.value)}
              className="text-xs font-bold text-blue-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 outline-none"
            >
              <option value="ALL">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tab 1: Detailed Test Cases Table */}
      {activeTab === 'test_cases' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Test Case ID</th>
                  <th className="py-3 px-3">Module</th>
                  <th className="py-3 px-4">Test Scenario &amp; Steps</th>
                  <th className="py-3 px-3">Expected Result</th>
                  <th className="py-3 px-3 text-center">Priority</th>
                  <th className="py-3 px-3 text-center">Severity</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredTestCases.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No test cases found matching your filters. Click &quot;Add Test Case&quot; or &quot;Import Excel&quot; to begin.
                    </td>
                  </tr>
                ) : (
                  filteredTestCases.map(tc => {
                    const isPassed = tc.status === 'passed';
                    const isFailed = tc.status === 'failed';
                    const isBlocked = tc.status === 'blocked';

                    return (
                      <tr key={tc.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                            {tc.testCaseId}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[11px] truncate max-w-[140px] block">
                            {tc.module}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <p className="font-bold text-slate-900 truncate">{tc.testScenario}</p>
                          {tc.details.testSteps && (
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              Steps: {tc.details.testSteps.slice(0, 70)}...
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 max-w-xs text-slate-600 truncate">
                          {tc.expectedResult || 'Expected outcome defined.'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            tc.priority === 'Critical' ? 'bg-red-50 text-red-700 border border-red-200' :
                            tc.priority === 'High' ? 'bg-orange-50 text-orange-700 border border-orange-200' :
                            tc.priority === 'Medium' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {tc.priority}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="text-[10px] font-semibold text-slate-500 capitalize">
                            {tc.severity}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            isPassed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            isFailed ? 'bg-red-50 text-red-700 border border-red-200' :
                            isBlocked ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}>
                            {isPassed ? <CheckCircle size={12} /> : isFailed ? <XCircle size={12} /> : <PlayCircle size={12} />}
                            <span className="capitalize">{tc.status}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setSelectedDetailTestCase(tc)}
                              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="View Full Test Case Details"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              onClick={() => handleOpenModal(tc)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Edit Test Case"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => handleDelete(tc.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete Test Case"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Tab 2: Test Scenarios Management View (Grouped by Module) */
        <div className="space-y-4">
          {scenariosGrouped.map(([moduleName, tests]) => (
            <div key={moduleName} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                  <h3 className="font-bold text-slate-900 text-sm">{moduleName}</h3>
                  <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                    {tests.length} Scenarios
                  </span>
                </div>
                <button
                  onClick={() => {
                    setFormTestCase(prev => ({
                      ...prev,
                      id: '',
                      module: moduleName,
                      testScenario: '',
                    }));
                    setIsModalOpen(true);
                  }}
                  className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <Plus size={14} /> Add Scenario
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {tests.map(tc => (
                  <div key={tc.id} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-xs transition-all flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                          {tc.testCaseId}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-slate-400">{tc.priority}</span>
                      </div>
                      <h4 className="font-bold text-xs text-slate-900 mt-1 truncate">{tc.testScenario}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        Expected: {tc.expectedResult || 'Verified as expected.'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => setSelectedDetailTestCase(tc)}
                        className="p-1 text-slate-400 hover:text-blue-600"
                        title="View Details"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={() => handleOpenModal(tc)}
                        className="p-1 text-slate-400 hover:text-indigo-600"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Drawer Modal */}
      {selectedDetailTestCase && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedDetailTestCase(null); }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
        >
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 overflow-hidden space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {selectedDetailTestCase.testCaseId}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">{selectedDetailTestCase.testScenario}</h3>
                <span className="text-xs text-slate-400">Module: {selectedDetailTestCase.module}</span>
              </div>
              <button onClick={() => setSelectedDetailTestCase(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {selectedDetailTestCase.details.precondition && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="font-bold text-slate-700 block mb-1">Preconditions:</span>
                  <p className="text-slate-600">{selectedDetailTestCase.details.precondition}</p>
                </div>
              )}

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-bold text-slate-700 block mb-1">Step-by-Step Test Steps:</span>
                <pre className="text-slate-700 font-sans whitespace-pre-wrap leading-relaxed">
                  {selectedDetailTestCase.details.testSteps || 'No detailed steps provided.'}
                </pre>
              </div>

              {selectedDetailTestCase.details.testData && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="font-bold text-slate-700 block mb-1">Test Data:</span>
                  <p className="text-slate-600 font-mono">{selectedDetailTestCase.details.testData}</p>
                </div>
              )}

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900">
                <span className="font-bold block mb-1">Expected Result:</span>
                <p>{selectedDetailTestCase.expectedResult || 'Expected outcome defined.'}</p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedDetailTestCase(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <TestTube2 size={20} className="text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {formTestCase.id ? 'Edit Test Case' : 'Add New Test Case'}
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveTestCase} className="p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Test Case ID *</label>
                  <input
                    type="text"
                    required
                    value={formTestCase.testCaseId}
                    onChange={(e) => setFormTestCase({ ...formTestCase, testCaseId: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Module *</label>
                  <select
                    value={formTestCase.module}
                    onChange={(e) => setFormTestCase({ ...formTestCase, module: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  >
                    {MODULE_OPTIONS.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Project *</label>
                  <select
                    value={formTestCase.projectId}
                    onChange={(e) => setFormTestCase({ ...formTestCase, projectId: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  >
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Test Scenario / Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Verify employee checkout with Razorpay webhook"
                  value={formTestCase.testScenario}
                  onChange={(e) => setFormTestCase({ ...formTestCase, testScenario: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Preconditions</label>
                <input
                  type="text"
                  placeholder="e.g. User is logged in as Employer, cart has 1 job posting active"
                  value={formTestCase.precondition}
                  onChange={(e) => setFormTestCase({ ...formTestCase, precondition: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Test Steps (Step by Step) *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="1. Open checkout modal&#10;2. Click Pay Now&#10;3. Verify Razorpay popup opens"
                  value={formTestCase.testSteps}
                  onChange={(e) => setFormTestCase({ ...formTestCase, testSteps: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Test Data (Inputs)</label>
                  <input
                    type="text"
                    placeholder="e.g. Amount: ₹999, Card: 4111..."
                    value={formTestCase.testData}
                    onChange={(e) => setFormTestCase({ ...formTestCase, testData: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expected Result *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Success receipt generated and credits added"
                    value={formTestCase.expectedResult}
                    onChange={(e) => setFormTestCase({ ...formTestCase, expectedResult: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-emerald-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={formTestCase.priority}
                    onChange={(e) => setFormTestCase({ ...formTestCase, priority: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  >
                    <option value="Critical">🔴 Critical</option>
                    <option value="High">🟠 High</option>
                    <option value="Medium">🔵 Medium</option>
                    <option value="Low">⚪ Low</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Severity</label>
                  <select
                    value={formTestCase.severity}
                    onChange={(e) => setFormTestCase({ ...formTestCase, severity: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  >
                    <option value="Blocker">Blocker</option>
                    <option value="Critical">Critical</option>
                    <option value="Major">Major</option>
                    <option value="Minor">Minor</option>
                    <option value="Trivial">Trivial</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Initial Status</label>
                  <select
                    value={formTestCase.status}
                    onChange={(e) => setFormTestCase({ ...formTestCase, status: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  >
                    <option value="pending">🟡 Pending</option>
                    <option value="passed">🟢 Passed</option>
                    <option value="failed">🔴 Failed</option>
                    <option value="blocked">⚪ Blocked</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Test Case'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excel Bulk Import Modal with Preview & Validation */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={20} className="text-emerald-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">Bulk Import Test Cases (Excel)</h3>
                  <p className="text-xs text-slate-500">Upload an Excel (.xlsx / .csv) file to import test cases in bulk.</p>
                </div>
              </div>
              <button onClick={() => setIsImportModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar text-xs">
              {/* Project Selection for Import */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Target Project *</label>
                <select
                  value={importProjectId}
                  onChange={(e) => setImportProjectId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* File Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-50/50 hover:bg-blue-50/20 transition-colors"
              >
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="font-bold text-slate-700">Click to choose Excel file (.xlsx, .csv)</p>
                <p className="text-slate-400 text-[11px] mt-0.5">Use our standard format with Test Case ID, Module, Test Scenario, Steps, Expected Result</p>
                {importFile && (
                  <span className="inline-block mt-3 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold rounded-lg">
                    Selected: {importFile.name} ({(importFile.size / 1024).toFixed(1)} KB)
                  </span>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* Errors Display */}
              {importErrors.length > 0 && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 space-y-1">
                  <span className="font-bold block flex items-center gap-1">
                    <AlertCircle size={14} /> Validation Warnings / Errors:
                  </span>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                    {importErrors.slice(0, 5).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                    {importErrors.length > 5 && <li>...and {importErrors.length - 5} more issues.</li>}
                  </ul>
                </div>
              )}

              {/* Preview Table */}
              {importPreviewRows.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">Preview (First {Math.min(importPreviewRows.length, 5)} rows of {importPreviewRows.length})</span>
                    <span className="text-emerald-700 font-bold text-[11px] bg-emerald-50 px-2 py-0.5 rounded">
                      Ready to import
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-48">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-slate-100 text-slate-600 font-bold">
                        <tr>
                          <th className="p-2">ID</th>
                          <th className="p-2">Module</th>
                          <th className="p-2">Scenario</th>
                          <th className="p-2">Expected Result</th>
                          <th className="p-2">Priority</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importPreviewRows.slice(0, 5).map((r, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="p-2 font-mono font-bold text-blue-600">{r['Test Case ID'] || `Row ${i + 1}`}</td>
                            <td className="p-2 font-medium">{r['Module'] || 'General'}</td>
                            <td className="p-2 truncate max-w-xs">{r['Test Scenario'] || r['Title'] || '-'}</td>
                            <td className="p-2 truncate max-w-xs">{r['Expected Result'] || '-'}</td>
                            <td className="p-2">{r['Priority'] || 'Medium'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="text-xs text-blue-600 hover:underline font-bold"
              >
                Need template? Download sample Excel
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isImporting || importPreviewRows.length === 0}
                  onClick={handleConfirmImport}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs disabled:opacity-40"
                >
                  {isImporting ? 'Importing...' : `Confirm & Import ${importPreviewRows.length} Cases`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
