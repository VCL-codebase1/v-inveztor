'use client';

import { useState } from 'react';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import type { PrincipalPendingInvoice } from '@/lib/principal-portal/types';
import { cn } from '@/lib/cn';
import {
  FilterPillBar,
  formatNaira,
  InvoiceReviewModal,
  PrincipalHeroBanner,
  StatusPill,
  VendorAvatar,
} from './PrincipalUi';

type ToConfirmFilter = 'all' | 'reminders' | 'clarification';

export function PrincipalToConfirmView() {
  const { pendingInvoices } = usePrincipalPortal();
  const [filter, setFilter] = useState<ToConfirmFilter>('all');
  const [reviewing, setReviewing] = useState<PrincipalPendingInvoice | null>(null);

  const filtered = pendingInvoices.filter((inv) => {
    if (filter === 'reminders') return inv.remindersSent > 0;
    if (filter === 'clarification') return inv.status === 'clarification_asked';
    return true;
  });

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="Invoices to confirm"
        subtitle="Vendors raise invoices against your company. You confirm all of it, or none of it."
        pills={[`${pendingInvoices.length} waiting`, '100% confirmation required']}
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
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
        }
      />

      <FilterPillBar
        value={filter}
        onChange={setFilter}
        items={[
          { id: 'all', label: 'All' },
          { id: 'reminders', label: 'Reminders sent' },
          { id: 'clarification', label: 'Clarification asked' },
        ]}
      />

      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>
            {filtered.length} {filtered.length === 1 ? 'invoice' : 'invoices'} waiting
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            You confirm 100% of an invoice, or reject it.
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#64748B]">
            No invoices match this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFC] text-[11px] font-medium text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60">
                  <th className="px-5 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Vendor</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Due</th>
                  <th className="px-4 py-3 font-medium">Waiting</th>
                  <th className="px-4 py-3 font-medium">Reminders</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px] dark:divide-slate-800">
                {filtered.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => setReviewing(inv)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#0B1526] dark:text-white">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <VendorAvatar initials={inv.vendorInitials} tone={inv.vendorTone} />
                        <span className="font-medium text-[#0B1526] dark:text-white">
                          {inv.vendorName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0B1526] dark:text-white">
                      {formatNaira(inv.amount)}
                    </td>
                    <td className="px-4 py-3.5 text-[#334155] dark:text-slate-300">
                      {inv.dueDate}
                    </td>
                    <td className="px-4 py-3.5 text-[#334155] dark:text-slate-300">
                      {inv.waitingDays} days
                    </td>
                    <td className="px-4 py-3.5 text-[#334155] dark:text-slate-300">
                      {inv.remindersSent} sent
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusPill
                        label={
                          inv.status === 'clarification_asked'
                            ? 'Clarification asked'
                            : 'To confirm'
                        }
                        tone={inv.status === 'clarification_asked' ? 'slate' : 'amber'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <InvoiceReviewModal invoice={reviewing} onClose={() => setReviewing(null)} />
    </div>
  );
}
