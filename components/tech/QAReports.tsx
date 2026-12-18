'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText, Download, Printer, CheckCircle2, XCircle, AlertCircle,
  HelpCircle, Bug, Layers, Filter, RefreshCw, BarChart3, ShieldAlert
} from 'lucide-react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { parseTestCaseDetails, parseBugDetails } from '@/lib/qaHelpers';

export default function QAReports() {
  const [testCases, setTestCases] = useState<any[]>([]);
  const [bugs, setBugs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedModule, setSelectedModule] = useState('ALL');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tcRes, bugRes] = await Promise.all([
        fetch('/api/tech/test-cases'),
        fetch('/api/tech/bugs'),
      ]);

      if (tcRes.ok) setTestCases(await tcRes.json());
      if (bugRes.ok) setBugs(await bugRes.json());
    } catch {
      toast.error('Failed to load QA reporting data');
    } finally {
      setLoading(false);
    }
  };

  // Enriched test cases with parsed details
  const enrichedTestCases = useMemo(() => {
    return testCases.map(tc => {
      const details = parseTestCaseDetails(tc.description);
      return {
        ...tc,
        details,
        module: details.module || 'General',
        executionStatus: details.executionStatus || (tc.status === 'passed' ? 'Passed' : tc.status === 'failed' ? 'Failed' : tc.status === 'blocked' ? 'Blocked' : 'Not Executed'),
      };
    });
  }, [testCases]);

  // Enriched bugs with parsed details
  const enrichedBugs = useMemo(() => {
    return bugs.map(b => {
      const details = parseBugDetails(b.description);
      return {
        ...b,
        details,
        module: details.module || 'General',
        severity: b.severity || details.severity || 'Medium',
        priority: details.priority || 'P3 - Medium',
      };
    });
  }, [bugs]);

  // Modules list
  const allModules = useMemo(() => {
    const set = new Set<string>();
    enrichedTestCases.forEach(tc => set.add(tc.module));
    enrichedBugs.forEach(b => set.add(b.module));
    return Array.from(set).filter(Boolean);
  }, [enrichedTestCases, enrichedBugs]);

  // Filtered dataset
  const filteredTestCases = useMemo(() => {
    if (selectedModule === 'ALL') return enrichedTestCases;
    return enrichedTestCases.filter(tc => tc.module === selectedModule);
  }, [enrichedTestCases, selectedModule]);

  const filteredBugs = useMemo(() => {
    if (selectedModule === 'ALL') return enrichedBugs;
    return enrichedBugs.filter(b => b.module === selectedModule);
  }, [enrichedBugs, selectedModule]);

  // Metrics
  const totalTests = filteredTestCases.length;
  const passedTests = filteredTestCases.filter(t => t.executionStatus === 'Passed' || t.status === 'passed').length;
  const failedTests = filteredTestCases.filter(t => t.executionStatus === 'Failed' || t.status === 'failed').length;
  const blockedTests = filteredTestCases.filter(t => t.executionStatus === 'Blocked' || t.status === 'blocked').length;
  const skippedTests = filteredTestCases.filter(t => t.executionStatus === 'Skipped').length;
  const unexecutedTests = Math.max(0, totalTests - (passedTests + failedTests + blockedTests + skippedTests));

  const executedTests = passedTests + failedTests + blockedTests + skippedTests;
  const passRate = executedTests > 0 ? ((passedTests / executedTests) * 100).toFixed(1) : '0.0';
  const executionRate = totalTests > 0 ? ((executedTests / totalTests) * 100).toFixed(1) : '0.0';

  const totalBugs = filteredBugs.length;
  const openBugs = filteredBugs.filter(b => b.status === 'open' || b.status === 'in_progress').length;
  const fixedBugs = filteredBugs.filter(b => b.status === 'fixed' || b.status === 'resolved').length;
  const reopenedBugs = filteredBugs.filter(b => b.status === 'reopened').length;
  const closedBugs = filteredBugs.filter(b => b.status === 'closed').length;

  // Export to Excel handler
  const handleExportExcel = () => {
    try {
      const wb = XLSX.utils.book_new();

      // Sheet 1: Summary Report
      const summaryData = [
        { Metric: 'Report Date', Value: new Date().toLocaleDateString() },
        { Metric: 'Selected Module', Value: selectedModule },
        { Metric: 'Total Test Cases', Value: totalTests },
        { Metric: 'Total Executed', Value: executedTests },
        { Metric: 'Execution Rate (%)', Value: `${executionRate}%` },
        { Metric: 'Passed Tests', Value: passedTests },
        { Metric: 'Pass Rate (%)', Value: `${passRate}%` },
        { Metric: 'Failed Tests', Value: failedTests },
        { Metric: 'Blocked Tests', Value: blockedTests },
        { Metric: 'Skipped Tests', Value: skippedTests },
        { Metric: 'Unexecuted Tests', Value: unexecutedTests },
        { Metric: 'Total Defects Reported', Value: totalBugs },
        { Metric: 'Open / In Progress Defects', Value: openBugs },
        { Metric: 'Fixed (Pending Retest)', Value: fixedBugs },
        { Metric: 'Reopened Defects', Value: reopenedBugs },
        { Metric: 'Closed / Verified Defects', Value: closedBugs },
      ];
      const wsSummary = XLSX.utils.json_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(wb, wsSummary, 'QA_Summary');

      // Sheet 2: Detailed Test Cases
      const tcData = filteredTestCases.map(tc => ({
        'Test Case ID': tc.details.testCaseId || tc.id.slice(0, 8),
        'Module': tc.module,
        'Scenario': tc.details.testScenario || tc.title,
        'Precondition': tc.details.precondition || '',
        'Test Steps': tc.details.testSteps || '',
        'Expected Result': tc.details.expectedResult || '',
        'Actual Result': tc.details.actualResult || '',
        'Execution Status': tc.executionStatus,
        'Priority': tc.details.priority || 'Medium',
        'Project': tc.project?.name || 'General',
      }));
      const wsTC = XLSX.utils.json_to_sheet(tcData);
      XLSX.utils.book_append_sheet(wb, wsTC, 'Test_Cases_Register');

      // Sheet 3: Defect Register
      const bugData = filteredBugs.map(b => ({
        'Defect ID': b.details.bugId || b.id.slice(0, 8),
        'Module': b.module,
        'Title': b.title,
        'Severity': b.severity,
        'Priority': b.priority,
        'Status': b.status,
        'Expected Result': b.details.expectedResult || '',
        'Actual Result': b.details.actualResult || '',
        'Created Date': new Date(b.createdAt).toLocaleDateString(),
      }));
      const wsBugs = XLSX.utils.json_to_sheet(bugData);
      XLSX.utils.book_append_sheet(wb, wsBugs, 'Defect_Register');

      XLSX.writeFile(wb, `GoJobSync_QA_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success('QA Report exported to Excel!');
    } catch (e) {
      console.error(e);
      toast.error('Failed to export Excel report');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <BarChart3 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">QA Execution & Defect Reports</h2>
              <p className="text-xs text-slate-500">Comprehensive summary of test scenarios, execution outcomes, and defect lifecycle metrics.</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Module Filter Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <span>Module:</span>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="bg-transparent outline-none font-bold text-blue-600"
            >
              <option value="ALL">All Modules</option>
              {allModules.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <button
            onClick={fetchData}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors"
            title="Refresh Report Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>

          {/* Export to Excel */}
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors shadow-2xs"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export to Excel</span>
          </button>

          {/* Print / PDF */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors shadow-2xs"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold uppercase text-slate-400 tracking-wider">Total Test Cases</span>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{totalTests}</p>
          <p className="text-xs text-slate-500 mt-1">{executedTests} executed ({executionRate}%)</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold uppercase text-emerald-600 tracking-wider">Test Pass Rate</span>
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-1">{passRate}%</p>
          <p className="text-xs text-slate-500 mt-1">{passedTests} passed out of {executedTests} executed</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold uppercase text-red-500 tracking-wider">Failed / Blocked Tests</span>
          <p className="text-2xl sm:text-3xl font-extrabold text-red-600 mt-1">{failedTests + blockedTests}</p>
          <p className="text-xs text-slate-500 mt-1">{failedTests} failed • {blockedTests} blocked</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold uppercase text-purple-600 tracking-wider">Defects Breakdown</span>
          <p className="text-2xl sm:text-3xl font-extrabold text-purple-700 mt-1">{totalBugs}</p>
          <p className="text-xs text-slate-500 mt-1">{openBugs} open • {fixedBugs} in retest • {closedBugs} closed</p>
        </div>
      </div>

      {/* Visual Execution Progress Gauge */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-slate-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Execution Outcome Distribution
          </span>
          <span className="text-slate-500">{executedTests} / {totalTests} Tests Executed</span>
        </div>

        {/* Stacked Progress Bar */}
        <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
          <div style={{ width: `${totalTests > 0 ? (passedTests / totalTests) * 100 : 0}%` }} className="bg-emerald-500 h-full" title={`Passed: ${passedTests}`} />
          <div style={{ width: `${totalTests > 0 ? (failedTests / totalTests) * 100 : 0}%` }} className="bg-red-500 h-full" title={`Failed: ${failedTests}`} />
          <div style={{ width: `${totalTests > 0 ? (blockedTests / totalTests) * 100 : 0}%` }} className="bg-amber-500 h-full" title={`Blocked: ${blockedTests}`} />
          <div style={{ width: `${totalTests > 0 ? (skippedTests / totalTests) * 100 : 0}%` }} className="bg-blue-400 h-full" title={`Skipped: ${skippedTests}`} />
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-medium text-slate-600 flex-wrap pt-1">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Passed: <strong>{passedTests}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Failed: <strong>{failedTests}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Blocked: <strong>{blockedTests}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400" /> Skipped: <strong>{skippedTests}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Unexecuted: <strong>{unexecutedTests}</strong>
          </span>
        </div>
      </div>

      {/* Module-wise QA Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">Module-Wise QA Status & Defect Breakdown</h3>
          </div>
          <span className="text-xs text-slate-400">{allModules.length} Modules Audited</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Module Name</th>
                <th className="py-3 px-3 text-center">Total Tests</th>
                <th className="py-3 px-3 text-center text-emerald-600">Passed</th>
                <th className="py-3 px-3 text-center text-red-600">Failed</th>
                <th className="py-3 px-3 text-center text-amber-600">Blocked</th>
                <th className="py-3 px-3 text-center">Pass %</th>
                <th className="py-3 px-3 text-center text-purple-700">Total Bugs</th>
                <th className="py-3 px-3 text-center text-red-700">Open Bugs</th>
                <th className="py-3 px-3 text-center text-emerald-700">Closed Bugs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {allModules.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No module data available. Write test cases or create defects to view analytics.
                  </td>
                </tr>
              ) : (
                allModules.map(moduleName => {
                  const mTests = enrichedTestCases.filter(t => t.module === moduleName);
                  const mBugs = enrichedBugs.filter(b => b.module === moduleName);
                  const mPassed = mTests.filter(t => t.executionStatus === 'Passed' || t.status === 'passed').length;
                  const mFailed = mTests.filter(t => t.executionStatus === 'Failed' || t.status === 'failed').length;
                  const mBlocked = mTests.filter(t => t.executionStatus === 'Blocked' || t.status === 'blocked').length;
                  const mExecuted = mPassed + mFailed + mBlocked;
                  const mPassRate = mExecuted > 0 ? ((mPassed / mExecuted) * 100).toFixed(0) : '0';
                  const mOpenBugs = mBugs.filter(b => b.status === 'open' || b.status === 'in_progress').length;
                  const mClosedBugs = mBugs.filter(b => b.status === 'closed').length;

                  return (
                    <tr key={moduleName} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500" />
                        <span>{moduleName}</span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold">{mTests.length}</td>
                      <td className="py-3 px-3 text-center font-bold text-emerald-600">{mPassed}</td>
                      <td className="py-3 px-3 text-center font-bold text-red-600">{mFailed}</td>
                      <td className="py-3 px-3 text-center font-bold text-amber-600">{mBlocked}</td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {mPassRate}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-purple-700">{mBugs.length}</td>
                      <td className="py-3 px-3 text-center font-bold text-red-600">{mOpenBugs}</td>
                      <td className="py-3 px-3 text-center font-bold text-emerald-600">{mClosedBugs}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
