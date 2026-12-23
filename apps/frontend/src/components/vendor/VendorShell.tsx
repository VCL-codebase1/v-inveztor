'use client';

import type { ReactNode } from 'react';
import { PortalShell } from '@/components/portal/PortalShell';
import {
  SubmitInvoiceHost,
  SubmitInvoiceProvider,
} from '@/components/vendor/invoices/SubmitInvoiceContext';
import { PreviewStageSwitcher } from './PreviewStageSwitcher';
import { VendorUiDialogs, VendorUiProvider } from './VendorUi';
import { VendorHeader } from './VendorHeader';
import { VendorSidebar } from './VendorSidebar';
import { useHydrated } from '@/lib/portal/persistent-store';
import { useVendorIdentity, useVendorPortal } from '@/lib/vendor-portal/store';

/** Vendor portal frame: sidebar + sticky header + scrolling content. */
export function VendorShell({ children }: { children: ReactNode }) {
  const { vendorName, vendorInitials } = useVendorIdentity();
  const { isVerified, unreadNotifications } = useVendorPortal();
  // Persisted mock state only exists on the client; hold the page body behind a
  // skeleton until it is loaded so no empty/locked state flashes.
  const hydrated = useHydrated();

  return (
    <SubmitInvoiceProvider>
      <VendorUiProvider>
        <PortalShell
          initials={vendorInitials}
          header={<VendorHeader />}
          renderSidebar={(opts) => (
            <VendorSidebar
              vendorName={vendorName}
              vendorInitials={vendorInitials}
              isVerified={isVerified}
              unreadCount={unreadNotifications}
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
          <VendorUiDialogs />
          <SubmitInvoiceHost />
          <PreviewStageSwitcher />
        </PortalShell>
      </VendorUiProvider>
    </SubmitInvoiceProvider>
  );
}
