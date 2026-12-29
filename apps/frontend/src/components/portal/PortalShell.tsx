'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { usePortalTheme } from '@/lib/portal/theme';
import { cn } from '@/lib/cn';
import { PortalBrand } from './PortalBrand';
import { Toaster } from './ui/Toaster';

interface PortalShellContextType {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  openMobileSidebar: () => void;
  closeMobileSidebar: () => void;
}

const PortalShellContext = createContext<PortalShellContextType>({
  mobileOpen: false,
  setMobileOpen: () => {},
  openMobileSidebar: () => {},
  closeMobileSidebar: () => {},
});

export const usePortalShell = () => useContext(PortalShellContext);

interface PortalShellProps {
  initials?: string;
  brand?: ReactNode;
  contentClassName?: string;
  renderSidebar: (opts?: { onClose?: () => void; isMobile?: boolean }) => ReactNode;
  /** Sticky page header rendered above the scrolling content (full-bleed). */
  header?: ReactNode;
  children: ReactNode;
}

/**
 * Shared portal frame (vendor / financier / principal):
 * fixed sidebar on >= lg, slide-over drawer + top bar below it,
 * a single scrolling main column, and the portal-scoped light/dark theme.
 */
export function PortalShell({
  initials = 'V',
  brand,
  contentClassName,
  renderSidebar,
  header,
  children,
}: PortalShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isDark } = usePortalTheme();

  const ctx = useMemo(
    () => ({
      mobileOpen,
      setMobileOpen,
      openMobileSidebar: () => setMobileOpen(true),
      closeMobileSidebar: () => setMobileOpen(false),
    }),
    [mobileOpen],
  );

  return (
    <PortalShellContext.Provider value={ctx}>
      <div
        className={cn(
          'portal-scope flex h-dvh w-full flex-col overflow-hidden bg-[#F3F6FC] text-[#0B1526] lg:flex-row dark:bg-slate-950 dark:text-slate-100',
          isDark && 'dark',
        )}
      >
        <div className="hidden shrink-0 lg:flex">{renderSidebar()}</div>

        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        <div
          className={cn(
            'fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transform shadow-2xl transition-transform duration-300 ease-in-out lg:hidden',
            mobileOpen ? 'translate-x-0' : 'pointer-events-none -translate-x-full',
          )}
          inert={!mobileOpen}
          aria-hidden={!mobileOpen}
        >
          {renderSidebar({ onClose: () => setMobileOpen(false), isMobile: true })}
        </div>

        <header className="z-30 flex w-full shrink-0 items-center justify-between border-b border-slate-200/80 bg-portal-navy px-4 py-2.5 shadow-2xs lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
              aria-label="Open navigation menu"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            {brand ?? <PortalBrand />}
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white text-xs font-bold text-[#0B1526] shadow-2xs">
            {initials}
          </div>
        </header>

        <main className="custom-scrollbar flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
          {header}
          <div
            className={
              contentClassName ??
              'mx-auto flex w-full max-w-[90rem] min-w-0 flex-col gap-5 px-3.5 py-4 sm:gap-6 sm:px-8 sm:py-8 lg:pt-[13px] lg:pr-12 lg:pb-10 lg:pl-11 2xl:px-12'
            }
          >
            {children}
          </div>
        </main>

        <Toaster />
      </div>
    </PortalShellContext.Provider>
  );
}
