import { motion } from 'framer-motion';

export const CardSkeleton = () => (
  <div className="bg-white dark:bg-gray-900 rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-gray-800 animate-pulse">
    <div className="flex gap-4">
      <div className="w-16 h-16 rounded-2xl bg-slate-200 dark:bg-gray-800 shrink-0" />
      <div className="flex-1 space-y-3 py-1">
        <div className="flex justify-between items-center">
          <div className="h-3 bg-slate-200 dark:bg-gray-800 rounded-full w-24" />
          <div className="h-5 bg-slate-200 dark:bg-gray-800 rounded-full w-16" />
        </div>
        <div className="h-4 bg-slate-200 dark:bg-gray-800 rounded-full w-3/4" />
        <div className="h-3 bg-slate-200 dark:bg-gray-800 rounded-full w-1/2" />
      </div>
    </div>
  </div>
);

export const ChartSkeleton = () => (
  <div className="w-full h-64 bg-slate-100 dark:bg-gray-800/50 rounded-2xl animate-pulse flex items-end justify-between p-6 gap-4">
    {[...Array(6)].map((_, i) => (
      <div key={i} className="w-full bg-slate-200 dark:bg-gray-700 rounded-t-lg" style={{ height: `${Math.max(20, Math.random() * 100)}%` }} />
    ))}
  </div>
);

export const DetailSkeleton = () => (
  <div className="space-y-6 animate-pulse max-w-5xl mx-auto">
    <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 border border-slate-100 dark:border-gray-800">
      <div className="h-6 bg-slate-200 dark:bg-gray-800 rounded-full w-1/3 mb-4" />
      <div className="h-4 bg-slate-200 dark:bg-gray-800 rounded-full w-full mb-2" />
      <div className="h-4 bg-slate-200 dark:bg-gray-800 rounded-full w-5/6" />
      <div className="mt-6 h-64 bg-slate-200 dark:bg-gray-800 rounded-2xl w-full" />
    </div>
  </div>
);

export const StatCardSkeleton = () => (
  <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 border border-slate-100 dark:border-gray-800 animate-pulse flex items-center justify-between">
    <div className="space-y-3">
      <div className="h-3 bg-slate-200 dark:bg-gray-800 rounded-full w-20" />
      <div className="h-8 bg-slate-200 dark:bg-gray-800 rounded-full w-16" />
    </div>
    <div className="w-12 h-12 bg-slate-200 dark:bg-gray-800 rounded-2xl" />
  </div>
);
