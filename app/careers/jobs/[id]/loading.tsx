import { Loader2 } from 'lucide-react';

export default function JobDetailsLoading() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] flex flex-col items-center justify-center py-20 px-4">
      <div className="flex flex-col items-center justify-center space-y-6 max-w-lg w-full">
        {/* Spinner */}
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 border-4 border-slate-200 dark:border-slate-800 rounded-full" />
          <Loader2 className="w-12 h-12 text-[#60A5FA] animate-spin relative z-10" />
        </div>
        
        {/* Loading Text */}
        <h2 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] animate-pulse">
          Loading Job Details...
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-center text-sm">
          Fetching the latest information about this position and company.
        </p>

        {/* Skeleton UI Preview */}
        <div className="w-full mt-8 bg-white dark:bg-[#1e293b] rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex gap-4 items-center mb-6">
            <div className="w-14 h-14 bg-slate-200 dark:bg-slate-700 rounded-2xl animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-3/4 animate-pulse" />
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2 animate-pulse" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-full animate-pulse" />
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-5/6 animate-pulse" />
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-4/6 animate-pulse" />
          </div>
          <div className="mt-8 flex gap-3">
            <div className="h-10 bg-slate-200 dark:bg-slate-700 rounded-lg w-32 animate-pulse" />
            <div className="h-10 bg-slate-200 dark:bg-slate-700 rounded-lg w-24 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
