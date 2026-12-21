"use client";

import React from "react";

export function InvoiceDetailSkeleton() {
  return (
    <div className="space-y-6 select-none font-jakarta animate-pulse">
      {/* Breadcrumb Skeleton */}
      <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded" />

      {/* Top 2 Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Reference Card Skeleton */}
        <div
          className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900
            border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3"
        >
          <div className="h-3.5 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-8 w-44 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-3.5 w-56 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>

        {/* Status Card Skeleton */}
        <div
          className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900
            border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3"
        >
          <div className="h-3.5 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded-full" />
          <div className="h-3.5 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      </div>

      {/* Stepper Card Skeleton */}
      <div
        className="p-5 sm:p-7 rounded-2xl bg-white dark:bg-slate-900
          border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-x-auto"
      >
        <div className="flex items-center justify-between min-w-175 relative">
          <div className="absolute top-6 left-10 right-10 h-0.5 bg-slate-200 dark:bg-slate-800 -translate-y-1/2" />
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <div
              key={s}
              className="flex flex-col items-center relative z-10 space-y-2 w-20 shrink-0"
            >
              <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
              <div className="h-3 w-14 bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* Details Card Skeleton */}
      <div
        className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900
          border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4"
      >
        <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((col) => (
            <div key={col} className="space-y-2">
              <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* Reminders Card Skeleton */}
      <div
        className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900
          border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4"
      >
        <div className="h-4 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div className="space-y-2">
            <div className="h-3.5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-72 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
          <div className="h-9 w-36 bg-slate-200 dark:bg-slate-800 rounded-lg shrink-0" />
        </div>
        <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/40 space-y-2">
          <div className="h-3 w-40 bg-slate-200 dark:bg-slate-700 rounded" />
          <div className="h-3 w-64 bg-slate-200 dark:bg-slate-700 rounded" />
        </div>
      </div>
    </div>
  );
}

