'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import type { PrincipalNotificationCategory } from '@/lib/principal-portal/types';
import { cn } from '@/lib/cn';
import { FilterPillBar, PrincipalHeroBanner } from './PrincipalUi';

type NotifFilter = 'All' | PrincipalNotificationCategory;

export function PrincipalNotificationsView() {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } =
    usePrincipalPortal();
  const [filter, setFilter] = useState<NotifFilter>('All');
  const router = useRouter();

  const filtered = notifications.filter((n) => (filter === 'All' ? true : n.category === filter));

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="Notifications"
        subtitle="Everything that needs your attention, newest first."
        pills={[`${unreadCount} unread`, `${notifications.length} total`]}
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
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        }
      />

      <FilterPillBar
        value={filter}
        onChange={setFilter}
        items={[
          { id: 'All', label: 'All' },
          { id: 'Invoices', label: 'Invoices' },
          { id: 'Payments', label: 'Payments' },
          { id: 'Vendors', label: 'Vendors' },
          { id: 'Account', label: 'Account' },
        ]}
      />

      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Notifications</h3>
          <button
            type="button"
            onClick={() => {
              markAllNotificationsRead();
              toast.success('All notifications marked read');
            }}
            className="cursor-pointer text-xs font-bold text-[#0B1526] hover:underline dark:text-slate-300"
          >
            Mark all read
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#64748B]">
            No notifications in this category.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markNotificationRead(n.id);
                  if (n.href) router.push(n.href);
                }}
                className={cn(
                  'flex w-full cursor-pointer items-start gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40',
                  n.unread && 'bg-[#F8FAFD] dark:bg-slate-900/50',
                )}
              >
                <span
                  className={cn(
                    'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                    n.unread ? 'bg-[#0D2242] dark:bg-sky-400' : 'bg-[#CBD5E1] dark:bg-slate-600',
                  )}
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#0B1526] dark:text-white">{n.title}</p>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                    {n.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
