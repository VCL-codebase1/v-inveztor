'use client';

import { useState } from 'react';
import { PORTAL_CARD } from '@/components/portal/ui/card';
import { vendorPortalActions } from '@/lib/vendor-portal/store';
import { DEMO_NOTIFICATIONS, type DemoNotification } from '@/lib/vendor-portal/section-data';
import { cn } from '@/lib/cn';
import { FilterTabs, SectionIntro, formatDateTime } from './SectionUi';

const CATEGORY_TONE: Record<DemoNotification['category'], string> = {
  invoice: 'bg-[#E3EAF6] text-[#0D2242]',
  bidding: 'bg-[#DCFCE7] text-[#16A34A]',
  payment: 'bg-[#FEF3C7] text-[#D97706]',
  compliance: 'bg-[#EDE9FE] text-[#6D28D9]',
  system: 'bg-slate-100 text-slate-600',
};

export function NotificationsView() {
  const [items, setItems] = useState(DEMO_NOTIFICATIONS);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const unread = items.filter((n) => !n.read).length;
  const rows = filter === 'unread' ? items.filter((n) => !n.read) : items;

  const markAll = () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    vendorPortalActions.markNotificationsRead();
  };

  return (
    <div className="flex flex-col gap-6 pb-6">
      <SectionIntro
        text="Updates on your invoices, bids, payments and compliance reviews."
        action={
          unread > 0 ? (
            <button
              type="button"
              onClick={markAll}
              className="cursor-pointer self-start text-xs font-bold text-[#0D2242] sm:self-auto dark:text-[#4DB69D]"
            >
              Mark all as read
            </button>
          ) : null
        }
      />

      <FilterTabs
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: 'all', label: 'All', count: items.length },
          { id: 'unread', label: 'Unread', count: unread },
        ]}
      />

      <ul
        className={cn(
          PORTAL_CARD,
          'divide-y divide-slate-100 overflow-hidden dark:divide-slate-800',
        )}
      >
        {rows.length === 0 ? (
          <li className="px-5 py-10 text-center text-xs text-[#64748B]">
            You&apos;re all caught up.
          </li>
        ) : (
          rows.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
                }
                className={cn(
                  'flex w-full cursor-pointer items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/30',
                  !n.read && 'bg-[#F7F9FD] dark:bg-slate-800/20',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize',
                    CATEGORY_TONE[n.category],
                  )}
                >
                  {n.category}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        'text-xs text-[#0B1526] dark:text-white',
                        n.read ? 'font-semibold' : 'font-bold',
                      )}
                    >
                      {n.title}
                    </span>
                    {!n.read ? (
                      <span className="h-2 w-2 rounded-full bg-[#DC2626]" aria-label="Unread" />
                    ) : null}
                  </span>
                  <span className="mt-1 block text-xs text-[#64748B] dark:text-slate-400">
                    {n.body}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] text-[#64748B] dark:text-slate-400">
                  {formatDateTime(n.createdAt)}
                </span>
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
