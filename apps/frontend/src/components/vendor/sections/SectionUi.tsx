import type { ReactNode } from 'react';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { cn } from '@/lib/cn';

export function formatNgn(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
}

export function SectionIntro({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <p className="text-xs text-[#64748B] dark:text-slate-400">{text}</p>
      {action}
    </div>
  );
}

export function PrimaryAction({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shadow-btn-glow cursor-pointer self-start rounded-xl bg-portal-navy px-4 py-2.5 text-xs font-bold text-white transition-all active:scale-[0.98] sm:self-auto"
    >
      {children}
    </button>
  );
}

export function StatGrid({ stats }: { stats: { label: string; value: string; hint?: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className={cn(PORTAL_CARD, 'p-4 sm:p-5')}>
          <p className="text-[11px] font-semibold tracking-wide text-[#64748B] uppercase dark:text-slate-400">
            {s.label}
          </p>
          <p className="font-grotesk mt-2 text-lg font-semibold text-[#0B1526] sm:text-xl dark:text-white">
            {s.value}
          </p>
          {s.hint ? (
            <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">{s.hint}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function SectionCard({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn(PORTAL_CARD, 'overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <h3 className={PORTAL_CARD_TITLE}>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right';
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
}: {
  rows: T[];
  columns: Column<T>[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 bg-[#F4F6FA] text-[13px] font-medium text-[#475569] dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
            {columns.map((c) => (
              <th
                key={c.header}
                className={cn('px-5 py-2.5 whitespace-nowrap', c.align === 'right' && 'text-right')}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((row) => (
            <tr
              key={row.id}
              className="transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
            >
              {columns.map((c) => (
                <td
                  key={c.header}
                  className={cn(
                    'px-5 py-3.5 text-[#0B1526] dark:text-slate-300',
                    c.align === 'right' && 'text-right whitespace-nowrap',
                  )}
                >
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Tone = 'green' | 'navy' | 'amber' | 'red' | 'slate';

const TONES: Record<Tone, { pill: string; dot: string }> = {
  green: {
    pill: 'bg-[#DCFCE7] text-[#16A34A] dark:bg-emerald-950/50 dark:text-emerald-400',
    dot: 'bg-[#16A34A]',
  },
  navy: {
    pill: 'bg-[#E3EAF6] text-[#0D2242] dark:bg-[#0D2242]/50 dark:text-[#4DB69D]',
    dot: 'bg-[#0D2242]',
  },
  amber: {
    pill: 'bg-[#FEF3C7] text-[#D97706] dark:bg-amber-950/50 dark:text-amber-400',
    dot: 'bg-[#D97706]',
  },
  red: { pill: 'bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400', dot: 'bg-red-600' },
  slate: {
    pill: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    dot: 'bg-slate-500',
  },
};

export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap',
        TONES[tone].pill,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', TONES[tone].dot)} />
      {children}
    </span>
  );
}

export function FilterTabs<K extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: K; label: string; count?: number }[];
  value: K;
  onChange: (id: K) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            'cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
            value === t.id
              ? 'bg-portal-navy text-white'
              : 'bg-white text-[#475569] ring-1 ring-[#E6EAF2] hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800',
          )}
        >
          {t.label}
          {typeof t.count === 'number' ? (
            <span className="ml-1.5 opacity-70">{t.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
