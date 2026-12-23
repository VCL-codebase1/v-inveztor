'use client';

import { useState } from 'react';
import { toast } from '@/lib/portal/toast';
import { useVendorPortal } from '@/lib/vendor-portal/store';
import type { PreviewStage } from '@/lib/vendor-portal/types';
import { cn } from '@/lib/cn';

const STAGES: { id: PreviewStage; label: string; hint: string }[] = [
  {
    id: 'under_review',
    label: 'Under review',
    hint: 'Documents submitted, compliance in progress',
  },
  { id: 'verified', label: 'Verified', hint: 'Approved, onboarding checklist visible' },
  { id: 'active', label: 'Active', hint: 'Approved with invoices, auctions and charts' },
  {
    id: 'active_overdue',
    label: 'Active · overdue',
    hint: 'Active, plus an overdue-collection banner',
  },
];

/**
 * FE-only helper: backend isn't wired yet, so this flips the mocked account
 * state to preview each dashboard state. Hidden in production builds unless
 * NEXT_PUBLIC_PORTAL_PREVIEW=true.
 */
export function PreviewStageSwitcher() {
  const { stage, setStage, reset } = useVendorPortal();
  const [open, setOpen] = useState(false);

  const enabled =
    process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_PORTAL_PREVIEW === 'true';
  if (!enabled) return null;

  return (
    <div className="fixed bottom-3 left-3 z-[60] flex flex-col items-start gap-2 sm:bottom-5 lg:left-[17rem]">
      {open && (
        <div className="animate-portal-pop w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <p className="px-1 pb-2 text-[10px] font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
            Preview account state
          </p>
          <div className="space-y-1">
            {STAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setStage(s.id);
                  toast.info(`Preview switched to: ${s.label}`);
                }}
                className={cn(
                  'w-full cursor-pointer rounded-xl px-3 py-2 text-left transition-colors',
                  stage === s.id
                    ? 'bg-[#EEF2F9] dark:bg-[#0D2242]/50'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800',
                )}
              >
                <span className="block text-xs font-bold text-[#0B1526] dark:text-white">
                  {s.label}
                </span>
                <span className="block text-[11px] text-[#64748B] dark:text-slate-400">
                  {s.hint}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              reset();
              toast.info('Preview data reset');
            }}
            className="mt-2 w-full cursor-pointer rounded-xl border border-dashed border-slate-300 px-3 py-1.5 text-[11px] font-semibold text-[#64748B] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            Reset demo data
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-[#0B1526] shadow-lg transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
      >
        <span className="h-2 w-2 rounded-full bg-[#0D2242]" />
        Preview
      </button>
    </div>
  );
}
