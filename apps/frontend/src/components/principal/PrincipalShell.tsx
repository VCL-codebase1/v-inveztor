'use client';

import type { ReactNode } from 'react';
import { PortalShell } from '@/components/portal/PortalShell';
import { useHydrated } from '@/lib/portal/persistent-store';
import { getPrincipalInitials } from '@/lib/vendor-portal/format';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import { PrincipalHeader } from './PrincipalHeader';
import { PrincipalPreviewBar } from './PrincipalPreviewBar';
import { PrincipalSidebar } from './PrincipalSidebar';

/** Principal portal frame: preview bar + sidebar + sticky header + scrolling content. */
export function PrincipalShell({ children }: { children: ReactNode }) {
  const { profile, pendingInvoices, sidebarNotificationBadge } = usePrincipalPortal();
  const hydrated = useHydrated();
  const initials = getPrincipalInitials(profile.legalName);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden">
      <PrincipalPreviewBar />
      <div className="min-h-0 flex-1 [&>.portal-scope]:h-full">
        <PortalShell
          initials={initials}
          header={<PrincipalHeader />}
          renderSidebar={(opts) => (
            <PrincipalSidebar
              principalName={profile.legalName}
              principalInitials={initials}
              toConfirmCount={pendingInvoices.length}
              notificationBadgeCount={sidebarNotificationBadge}
              onClose={opts?.onClose}
            />
          )}
        >
          {hydrated ? (
            children
          ) : (
            <div className="space-y-5" aria-busy="true">
              <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
              <div className="h-72 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
            </div>
          )}
        </PortalShell>
      </div>
    </div>
  );
}
