'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PortalHeader } from '@/components/portal/PortalHeader';
import { PRINCIPAL_ROUTE_TITLES } from '@/lib/principal-portal/nav';
import { usePrincipalPortal } from '@/lib/principal-portal/store';

export function PrincipalHeader() {
  const pathname = usePathname() ?? '';
  const { unreadCount } = usePrincipalPortal();

  const parts = pathname.split('/').filter(Boolean);
  const segment = parts[1] ?? 'dashboard';
  const title = PRINCIPAL_ROUTE_TITLES[segment] ?? 'Principal';

  return (
    <PortalHeader
      title={title}
      subtitle={null}
      notificationsHref="/principals/notifications"
      unreadCount={unreadCount}
      actionButton={
        <Link
          href="/principals/to-confirm"
          className="shadow-btn-glow shrink-0 rounded-xl bg-portal-navy px-4 py-2.5 text-sm font-bold whitespace-nowrap text-white transition-all hover:bg-[#16305c] active:scale-[0.98]"
        >
          Review invoices
        </Link>
      }
    />
  );
}
