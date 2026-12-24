'use client';

import { usePathname } from 'next/navigation';
import { PortalHeader } from '@/components/portal/PortalHeader';
import { useSubmitInvoice } from '@/components/vendor/invoices/SubmitInvoiceContext';
import { useTodayLabel } from '@/lib/portal/clock';
import { VENDOR_ROUTE_TITLES } from '@/lib/vendor-portal/nav';
import { useVendorIdentity, useVendorPortal } from '@/lib/vendor-portal/store';
import { cn } from '@/lib/cn';

export function VendorHeader() {
  const pathname = usePathname() ?? '';
  const { vendorName } = useVendorIdentity();
  const { unreadNotifications } = useVendorPortal();
  const { canSubmit, openSubmitInvoice } = useSubmitInvoice();
  const today = useTodayLabel();

  const parts = pathname.split('/').filter(Boolean);
  const segment = parts[1] ?? 'dashboard';
  const isDetail = parts.length > 2;
  const isDashboard = segment === 'dashboard';
  const title = isDashboard
    ? `Welcome, ${vendorName}`
    : isDetail && (segment === 'invoices' || segment === 'financing')
      ? 'Invoice details'
      : (VENDOR_ROUTE_TITLES[segment] ?? 'Vendor');

  // The dashboard banner carries its own "+ Submit invoice"; every other page gets it here.
  const showSubmit = !isDashboard && segment !== 'notifications';

  return (
    <PortalHeader
      title={title}
      subtitle={isDashboard ? today || '\u00a0' : null}
      notificationsHref="/vendors/notifications"
      unreadCount={unreadNotifications}
      actionButton={
        showSubmit ? (
          <button
            type="button"
            onClick={openSubmitInvoice}
            aria-disabled={!canSubmit}
            className={cn(
              'shadow-btn-glow shrink-0 rounded-xl px-3.5 py-2.5 text-sm font-bold whitespace-nowrap transition-all sm:px-[19.3px]',
              canSubmit
                ? 'cursor-pointer bg-portal-navy text-white !shadow-[0_6px_16px_rgba(110,180,250,0.45)] active:scale-[0.98]'
                : 'cursor-not-allowed border border-slate-200 bg-white text-[#0D2242] select-none dark:border-slate-800 dark:bg-slate-800 dark:text-slate-500',
            )}
          >
            + Submit invoice
          </button>
        ) : null
      }
    />
  );
}
