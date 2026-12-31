import type { ReactNode } from 'react';
import Link from 'next/link';
import { PortalSidebarNavItem } from './PortalSidebarNavItem';
import { NotificationsNavIcon } from './PortalSidebarIcons';

export type ProductLink = {
  label: string;
  href: string;
  icon: ReactNode;
  group?: string;
  badge?: number;
};

export function ProductSidebar({
  items,
  active,
  brand,
  account,
  onClose,
}: {
  items: ProductLink[];
  active: string;
  brand: ReactNode;
  account: ReactNode;
  onClose?: () => void;
}) {
  return (
    <aside className="h-full w-full overflow-y-auto bg-[#0d2242] px-[14px] pt-[22px] pb-4 font-jakarta text-white lg:w-[236px]">
      <div className="flex items-center justify-between">
        {brand}
        {onClose && (
          <button aria-label="Close navigation" onClick={onClose}>
            ×
          </button>
        )}
      </div>
      <nav className="grid gap-[5px] pt-[5px] [&_a]:h-[36px] [&_a]:text-white [&_a>span]:gap-[10px]">
        {items.map(({ group, ...item }) => (
          <div key={item.href}>
            {group && (
              <h2 className="px-3 pt-[14px] pb-[6px] text-[10px] tracking-widest uppercase">
                {group}
              </h2>
            )}
            <PortalSidebarNavItem
              href={item.href}
              label={item.label}
              icon={item.icon}
              badgeCount={item.badge}
              isActive={active === item.href}
              onClick={onClose}
            />
          </div>
        ))}
      </nav>
      <div className="mt-[46px]">{account}</div>
    </aside>
  );
}

export function ProductHeader({
  title,
  notifications,
  children,
}: {
  title: ReactNode;
  notifications?: { href: string; count: number };
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-[#e1e8f2] px-4 py-4 lg:px-[30px] lg:pt-[56px]">
      <h1 className="mr-auto text-[21px] leading-7 font-semibold">{title}</h1>
      {notifications && (
        <Link
          aria-label={notifications.count + ' unread notifications'}
          className="relative grid size-[38px] place-items-center rounded-[11px] border border-[#e1e8f2] bg-white text-[#495975]"
          href={notifications.href}
        >
          <NotificationsNavIcon />
          {notifications.count > 0 && (
            <span className="absolute top-[5px] right-[5px] min-w-4 rounded-full bg-[#e63950] text-center text-[10px] leading-4 font-semibold text-white">
              {notifications.count}
            </span>
          )}
        </Link>
      )}
      {children}
    </header>
  );
}
