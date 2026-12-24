'use client';

import { toast } from '@/lib/portal/toast';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import type { PrincipalAccountStage } from '@/lib/principal-portal/types';
import { cn } from '@/lib/cn';

const STAGES: { id: PrincipalAccountStage; label: string }[] = [
  { id: 'approved_empty', label: 'Approved, no data' },
  { id: 'approved', label: 'Approved' },
];

export function PrincipalPreviewBar() {
  const { stage, setStage } = usePrincipalPortal();

  const enabled =
    process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_PORTAL_PREVIEW === 'true';
  if (!enabled) return null;

  return (
    <div className="flex h-10 shrink-0 items-center gap-3 border-b border-white/10 bg-[#0A1D3B] px-4 text-xs text-white">
      <span className="font-medium text-[#7DD3FC]">Design preview · Demo data</span>
      <span className="hidden text-white/60 sm:inline">Account state:</span>
      <div className="flex items-center gap-1.5">
        {STAGES.map((s) => {
          const active = stage === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setStage(s.id);
                toast.info(`Account state: ${s.label}`);
              }}
              className={cn(
                'h-6 cursor-pointer rounded-full border px-3 text-[11px] font-medium transition-colors',
                active
                  ? 'border-white/50 bg-[#1B3664] text-white'
                  : 'border-white/20 bg-transparent text-white/75 hover:border-white/35 hover:text-white',
              )}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
