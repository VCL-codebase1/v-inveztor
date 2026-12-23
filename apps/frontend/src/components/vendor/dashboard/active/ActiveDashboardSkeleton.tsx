'use client';

import React from 'react';

export function ActiveDashboardSkeleton() {
  return (
    <div className="w-full space-y-6 pb-8 animate-pulse select-none">
      {/* 1. Hero Banner Skeleton */}
      <div className="w-full rounded-2xl bg-portal-hero p-6 sm:p-7 text-white shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div className="space-y-2 max-w-md">
            <div className="h-3 w-28 rounded-md bg-white/40" />
            <div className="h-9 w-52 rounded-lg bg-white/50" />
            <div className="h-3.5 w-36 rounded-md bg-white/30" />
          </div>
          <div className="h-10 w-36 rounded-xl bg-white/40 shrink-0" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 pt-7 border-t border-white/15 mt-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={`space-y-1.5 ${i < 4 ? 'md:border-r md:border-white/20 md:pr-4' : ''}`}
            >
              <div className="h-6 w-12 rounded bg-white/40" />
              <div className="h-3 w-24 rounded bg-white/30" />
            </div>
          ))}
        </div>
      </div>

      {/* 2. Charts Row Skeleton (8-col / 4-col) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Outstanding Financing Chart */}
        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between min-h-[240px]">
          <div className="flex items-center justify-between pb-3">
            <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-16 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-36 sm:h-44 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60 my-auto" />
          <div className="flex items-center justify-between pt-3 px-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-2.5 w-6 rounded bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        </div>

        {/* Right: Invoice Mix Donut */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between min-h-[240px]">
          <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800 pb-2" />
          <div className="flex items-center justify-around gap-4 py-3">
            <div className="w-28 h-28 rounded-full border-8 border-slate-200 dark:border-slate-800" />
            <div className="space-y-3 flex-1 max-w-[140px]">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="h-2.5 w-16 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-2.5 w-4 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom Row Skeleton (8-col / 4-col) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
          {/* Auctions Skeleton */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-3 pt-1">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 border-t border-slate-100 dark:border-slate-800"
                >
                  <div className="space-y-1.5 flex-1 max-w-sm">
                    <div className="h-3.5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-2.5 w-32 rounded bg-slate-100 dark:bg-slate-800" />
                  </div>
                  <div className="h-8 w-24 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
                </div>
              ))}
            </div>
          </div>

          {/* Recent Invoices Skeleton */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-1">
              <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 border-t border-slate-100 dark:border-slate-800"
                >
                  <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 flex flex-col gap-6 min-w-0">
          {/* Required Actions Skeleton */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="space-y-1.5 py-1.5 border-t border-slate-100 dark:border-slate-800"
                >
                  <div className="h-3 w-36 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-2.5 w-48 rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Maturities Skeleton */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="space-y-1.5 py-1.5 border-t border-slate-100 dark:border-slate-800"
                >
                  <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-2.5 w-24 rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ActiveDashboardSkeleton;
