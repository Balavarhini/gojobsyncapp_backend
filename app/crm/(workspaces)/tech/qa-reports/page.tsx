import React from 'react';
import QAReports from '@/components/tech/QAReports';

export const metadata = {
  title: 'QA Reports & Quality Metrics | The JobSync CRM',
  description: 'View quality assurance metrics, test execution summaries, defect breakdowns, and export to Excel and PDF.',
};

export default function QAReportsPage() {
  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto w-full">
      <QAReports />
    </div>
  );
}
