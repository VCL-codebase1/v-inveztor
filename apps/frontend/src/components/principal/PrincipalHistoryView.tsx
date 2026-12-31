'use client';

import { useState } from 'react';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import { cn } from '@/lib/cn';
import {
  FilterPillBar,
  formatNaira,
  PrincipalHeroBanner,
  StatusPill,
  VendorAvatar,
} from './PrincipalUi';

type HistoryFilter = 'all' | 'confirmed' | 'rejected';

export function PrincipalHistoryView() {
  const { history } = usePrincipalPortal();
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const filtered = history.filter((item) => {
    if (filter === 'all') return true;
    return item.outcome === filter;
  });

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="Confirmation history"
        subtitle="Every invoice you have confirmed or rejected."
        pills={[`${history.length} decided`, 'Rejection blocks financing review']}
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
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
          </svg>
        }
      />

      <FilterPillBar
        value={filter}
        onChange={setFilter}
        items={[
          { id: 'all', label: 'All' },
          { id: 'confirmed', label: 'Confirmed' },
          { id: 'rejected', label: 'Rejected' },
        ]}
      />

      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>{filtered.length} decided</h3>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#64748B]">
            No confirmation decisions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFC] text-[11px] font-medium text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60">
                  <th className="px-5 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Vendor</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Decided</th>
                  <th className="px-4 py-3 font-medium">Outcome</th>
                  <th className="px-5 py-3 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px] dark:divide-slate-800">
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#0B1526] dark:text-white">
                      {item.invoiceNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <VendorAvatar initials={item.vendorInitials} tone={item.vendorTone} />
                        <span className="font-medium text-[#0B1526] dark:text-white">
                          {item.vendorName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0B1526] dark:text-white">
                      {formatNaira(item.amount)}
                    </td>
                    <td className="px-4 py-3.5 text-[#334155] dark:text-slate-300">
                      {item.decidedDate}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusPill
                        label={item.outcome === 'confirmed' ? 'Confirmed' : 'Rejected'}
                        tone={item.outcome === 'confirmed' ? 'green' : 'red'}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-slate-400">
                      {item.detail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
