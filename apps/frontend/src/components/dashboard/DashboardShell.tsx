'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/lib/cn';

type NavItem = {
  label: string;
  href: string;
  badge?: number;
  icon: ReactNode;
};

/** Shared by the header and the page body so their edges always line up. */
const PAGE_PADDING = 'mx-auto w-full px-[clamp(1rem,3vw,2.5rem)]';

const NAV_ICON = 'size-[1.1rem] shrink-0 opacity-90';

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Products',
    href: '/products',
    icon: (
      <svg
        className={NAV_ICON}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <rect x="3" y="3" width="6" height="6" rx="1.2" />
        <rect x="11" y="3" width="6" height="6" rx="1.2" />
        <rect x="3" y="11" width="6" height="6" rx="1.2" />
        <rect x="11" y="11" width="6" height="6" rx="1.2" />
      </svg>
    ),
  },
  {
    label: 'Profile',
    href: '/products/profile',
    icon: (
      <svg
        className={NAV_ICON}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <circle cx="10" cy="6.5" r="3" />
        <path d="M4 16.5c0-3.1 2.7-5 6-5s6 1.9 6 5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Organisations',
    href: '/products/organisations',
    icon: (
      <svg
        className={NAV_ICON}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <circle cx="10" cy="10" r="7" />
        <path d="M7.2 10.2l1.9 1.9 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Sessions',
    href: '/products/sessions',
    icon: (
      <svg
        className={NAV_ICON}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <circle cx="10" cy="10" r="7" />
        <path d="M7.2 10.2l1.9 1.9 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Team',
    href: '/products/team',
    icon: (
      <svg
        className={NAV_ICON}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <circle cx="10" cy="10" r="7" />
        <path d="M7.2 10.2l1.9 1.9 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Verification',
    href: '/products/verification',
    icon: (
      <svg
        className={NAV_ICON}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <circle cx="10" cy="10" r="7" />
        <path d="M7.2 10.2l1.9 1.9 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Notifications',
    href: '/products/notifications',
    badge: 5,
    icon: (
      <svg
        className={NAV_ICON}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <circle cx="10" cy="10" r="7" />
        <path d="M7.2 10.2l1.9 1.9 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isHome = pathname === '/products';
  // Product grid gets room to breathe; forms stay at a readable width.
  const pageWidth = cn(PAGE_PADDING, isHome ? 'max-w-[80rem]' : 'max-w-[66rem]');

  return (
    <div className="relative h-dvh overflow-hidden bg-[#071933] text-white">
      {sidebarOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-20 bg-black/45 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 flex h-dvh w-[min(16.25rem,86vw)] flex-col justify-between overflow-y-auto border-r border-white/6 bg-[linear-gradient(176.74deg,#09327c_0.15%,#1c386a_99.85%)] px-[1.15rem] pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]',
          'max-lg:transition-transform max-lg:duration-200',
          sidebarOpen ? 'max-lg:translate-x-0' : 'max-lg:-translate-x-full',
        )}
      >
        <div className="flex flex-col gap-9">
          <Logo />

          <nav className="flex flex-col gap-1.5" aria-label="Products navigation">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === '/products'
                  ? pathname === '/products'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-[0.65rem] px-3.5 py-2.5 text-sm font-medium text-white/86 no-underline transition hover:bg-white/7 hover:text-white',
                    isActive &&
                      'bg-[linear-gradient(90deg,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0.06)_100%)] font-semibold text-white',
                  )}
                  onClick={() => setSidebarOpen(false)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e15262] px-1.5 text-2xs leading-none font-bold text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 flex items-center gap-2.5 rounded-xl bg-[#e1f5ea] px-3.5 py-3">
          <div
            className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-[#0154a8]"
            aria-hidden="true"
          >
            MC
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[12.8px] leading-none font-semibold text-[#0154a8]">
              Meridian Capital Ltd
            </span>
            <span className="text-[11.2px] leading-none text-[#0154a8] opacity-88">
              Financier · corporate
            </span>
          </div>
        </div>
      </aside>

      <div className="relative isolate h-dvh min-w-0 lg:ml-[16.25rem]">
        {isHome ? (
          <div
            className="pointer-events-none absolute right-0 bottom-0 left-0 z-0 flex justify-center overflow-hidden"
            aria-hidden="true"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/underEllipse.svg" alt="" className="block h-auto w-full max-w-none" />
          </div>
        ) : null}

        {/* One scroll container for header + page so both share the same
            horizontal padding / max width at every screen size. */}
        <div className="relative z-2 flex h-full flex-col overflow-y-auto overscroll-contain">
          <header className="sticky top-0 z-10 shrink-0 bg-[#071933]/80 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md sm:pt-5 sm:pb-4">
            <div className={cn(pageWidth, 'flex items-center justify-between gap-3 sm:gap-4')}>
              <button
                type="button"
                className="hidden size-11 shrink-0 items-center justify-center rounded-[0.6rem] border border-white/20 bg-white/5 text-white max-lg:inline-flex"
                aria-label="Toggle navigation"
                onClick={() => setSidebarOpen((v) => !v)}
              >
                ☰
              </button>

              <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
                <span className="max-w-[9.5rem] truncate text-[0.9rem] font-medium text-white/92 max-sm:hidden sm:max-w-[14rem]">
                  Victor Simon Murana
                </span>
                <div
                  className="grid size-[2.15rem] shrink-0 place-items-center rounded-full bg-brand text-[0.85rem] font-bold text-[#04131a] sm:size-[2.35rem] sm:text-[0.9rem]"
                  aria-hidden="true"
                >
                  V
                </div>
                <button
                  type="button"
                  className="min-h-11 cursor-pointer rounded-md border-0 bg-transparent px-1.5 py-2 text-[0.85rem] font-medium text-white hover:text-brand sm:px-2 sm:text-[0.9rem]"
                  onClick={() => router.push('/login')}
                >
                  Sign out
                </button>
              </div>
            </div>
          </header>

          <main className={cn(pageWidth, 'flex flex-1 flex-col pt-2 pb-28 sm:pt-4 sm:pb-32')}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
