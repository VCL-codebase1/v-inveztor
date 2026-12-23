'use client';

import { DEMO_FACILITIES, type DemoFacility } from '@/lib/vendor-portal/section-data';
import {
  DataTable,
  SectionCard,
  SectionIntro,
  StatGrid,
  StatusPill,
  formatDate,
  formatNgn,
} from './SectionUi';

const STATUS: Record<
  DemoFacility['status'],
  { tone: 'green' | 'navy' | 'amber' | 'red' | 'slate'; label: string }
> = {
  active: { tone: 'navy', label: 'Active' },
  due_soon: { tone: 'amber', label: 'Due soon' },
  overdue: { tone: 'red', label: 'Overdue' },
  repaid: { tone: 'green', label: 'Repaid' },
};

export function FinancingView() {
  const live = DEMO_FACILITIES.filter((f) => f.status !== 'repaid');
  const outstanding = live.reduce((sum, f) => sum + f.financedAmount - f.repaidAmount, 0);
  const total = DEMO_FACILITIES.reduce((sum, f) => sum + f.financedAmount, 0);
  const next = [...live].sort((a, b) => a.maturityDate.localeCompare(b.maturityDate))[0];

  return (
    <div className="flex flex-col gap-6 pb-6">
      <StatGrid
        stats={[
          {
            label: 'Outstanding',
            value: formatNgn(outstanding),
            hint: `${live.length} active facilities`,
          },
          { label: 'Total financed', value: formatNgn(total) },
          {
            label: 'Overdue',
            value: String(DEMO_FACILITIES.filter((f) => f.status === 'overdue').length),
            hint: 'Late fees accrue daily',
          },
          {
            label: 'Next maturity',
            value: next ? formatDate(next.maturityDate) : '—',
            hint: next?.invoiceNumber,
          },
        ]}
      />

      <SectionIntro text="Funded invoices, how much your principals have repaid, and when each one matures." />

      <SectionCard title="Financing facilities">
        <DataTable
          rows={DEMO_FACILITIES}
          columns={[
            {
              header: 'Invoice',
              cell: (f) => <span className="font-bold">{f.invoiceNumber}</span>,
            },
            { header: 'Principal', cell: (f) => f.principalName },
            { header: 'Financier', cell: (f) => f.financierLabel },
            { header: 'Financed', cell: (f) => formatNgn(f.financedAmount), align: 'right' },
            {
              header: 'Repaid',
              align: 'right',
              cell: (f) => {
                const pct = Math.round((f.repaidAmount / f.financedAmount) * 100);
                return (
                  <div className="ml-auto w-32">
                    <div className="flex justify-between text-[11px]">
                      <span>{formatNgn(f.repaidAmount)}</span>
                      <span className="text-[#64748B]">{pct}%</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-1.5 rounded-full bg-[#4DB69D]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              },
            },
            { header: 'Disbursed', cell: (f) => formatDate(f.disbursedAt) },
            { header: 'Maturity', cell: (f) => formatDate(f.maturityDate) },
            {
              header: 'Status',
              cell: (f) => (
                <StatusPill tone={STATUS[f.status].tone}>{STATUS[f.status].label}</StatusPill>
              ),
            },
          ]}
        />
      </SectionCard>
    </div>
  );
}
