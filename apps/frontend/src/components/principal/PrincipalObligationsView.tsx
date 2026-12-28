'use client';

import { useState } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import type { PrincipalObligation } from '@/lib/principal-portal/types';
import { cn } from '@/lib/cn';
import {
  FilterPillBar,
  formatNaira,
  PrincipalHeroBanner,
  StatusPill,
  VendorAvatar,
} from './PrincipalUi';

type ObligationsTab = 'upcoming' | 'overdue' | 'paid';

export function PrincipalObligationsView() {
  const { obligations, profile, onTimeRate, markObligationPaid } = usePrincipalPortal();
  const [tab, setTab] = useState<ObligationsTab>('upcoming');
  const [paying, setPaying] = useState<PrincipalObligation | null>(null);

  const upcoming = obligations.filter((o) => o.status === 'due_soon');
  const overdue = obligations.filter((o) => o.status === 'overdue');
  const paid = obligations.filter((o) => o.status === 'paid');

  const upcomingTotal = upcoming.reduce((s, o) => s + o.amount, 0);
  const overdueTotal = overdue.reduce((s, o) => s + o.amount, 0);
  const paidTotal = paid.reduce((s, o) => s + o.amount, 0);
  const outstandingTotal = upcomingTotal + overdueTotal;

  const activeRows = tab === 'upcoming' ? upcoming : tab === 'overdue' ? overdue : paid;
  const tableTitle =
    tab === 'upcoming'
      ? 'Upcoming payments'
      : tab === 'overdue'
        ? 'Overdue payments'
        : 'Paid obligations';

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="Obligations"
        subtitle="What you owe, when it is due, and where to pay it."
        pills={[`${formatNaira(outstandingTotal)} outstanding`, 'Follow approved payment instructions']}
        icon={
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        }
      />

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className={cn(PORTAL_CARD, 'border-t-2 border-t-[#0D2242] p-5')}>
          <p className="text-[11.5px] font-medium text-[#64748B]">Due in the next 30 days</p>
          <p className="font-mono mt-2 text-2xl font-bold text-[#0B1526] dark:text-white">
            {formatNaira(upcomingTotal)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            {upcoming.length} {upcoming.length === 1 ? 'payment' : 'payments'}
          </p>
        </div>

        <div className={cn(PORTAL_CARD, 'border-t-2 border-t-[#0D2242] p-5')}>
          <p className="text-[11.5px] font-medium text-[#64748B]">Overdue</p>
          <p className="font-mono mt-2 text-2xl font-bold text-[#DC344E]">
            {formatNaira(overdueTotal)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            {overdue.length} {overdue.length === 1 ? 'payment' : 'payments'}
          </p>
        </div>

        <div className={cn(PORTAL_CARD, 'border-t-2 border-t-[#0D2242] p-5')}>
          <p className="text-[11.5px] font-medium text-[#64748B]">Paid this year</p>
          <p className="font-mono mt-2 text-2xl font-bold text-[#0B1526] dark:text-white">
            {formatNaira(paidTotal)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">{onTimeRate}% on time</p>
        </div>
      </div>

      <FilterPillBar
        value={tab}
        onChange={setTab}
        items={[
          { id: 'upcoming', label: `Upcoming ${upcoming.length}` },
          { id: 'overdue', label: `Overdue ${overdue.length}` },
          { id: 'paid', label: `Paid ${paid.length}` },
        ]}
      />

      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>{tableTitle}</h3>
        </div>

        {activeRows.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#64748B]">
            No payments in this category.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFC] text-[11px] font-medium text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60">
                  <th className="px-5 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Vendor</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Due</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px] dark:divide-slate-800">
                {activeRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => row.status !== 'paid' && setPaying(row)}
                    className={cn(
                      row.status !== 'paid' &&
                        'cursor-pointer transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40',
                    )}
                  >
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#0B1526] dark:text-white">
                      {row.invoiceNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <VendorAvatar initials={row.vendorInitials} tone={row.vendorTone} />
                        <span className="font-medium text-[#0B1526] dark:text-white">
                          {row.vendorName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0B1526] dark:text-white">
                      {formatNaira(row.amount)}
                    </td>
                    <td className="px-4 py-3.5 text-[#334155] dark:text-slate-300">
                      {row.dueDate}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusPill
                        label={
                          row.status === 'paid'
                            ? 'Paid'
                            : row.status === 'overdue'
                              ? row.daysLabel
                              : 'Due soon'
                        }
                        tone={
                          row.status === 'paid'
                            ? 'green'
                            : row.status === 'overdue'
                              ? 'red'
                              : 'amber'
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(paying)}
        onClose={() => setPaying(null)}
        title={paying ? `Payment instructions · ${paying.invoiceNumber}` : ''}
      >
        {paying && (
          <div className="space-y-4">
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {paying.vendorName} · {formatNaira(paying.amount)}
            </p>
            <div className="rounded-xl border border-[#E6EAF2] bg-[#F8FAFC] p-4 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <p className="font-semibold text-[#0B1526] dark:text-white">
                Designated collection account
              </p>
              <p className="mt-1 text-[#475569] dark:text-slate-300">
                {profile.designatedAccount}
              </p>
              <p className="mt-2 font-mono text-[11px] text-[#64748B]">
                Reference: {paying.invoiceNumber}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaying(null)}
                className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#475569]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  markObligationPaid(paying.id);
                  toast.success(`Payment recorded for ${paying.invoiceNumber}`);
                  setPaying(null);
                }}
                className="cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
              >
                Mark as paid (demo)
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
