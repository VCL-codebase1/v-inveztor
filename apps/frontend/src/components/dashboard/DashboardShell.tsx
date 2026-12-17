"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";

type NavItem = {
  label: string;
  href: string;
  badge?: number;
  icon: ReactNode;
};

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: (
      <svg className="dash__nav-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="3" width="6" height="6" rx="1.2" />
        <rect x="11" y="3" width="6" height="6" rx="1.2" />
        <rect x="3" y="11" width="6" height="6" rx="1.2" />
        <rect x="11" y="11" width="6" height="6" rx="1.2" />
      </svg>
    ),
  },
  {
    label: "Profile",
    href: "/dashboard/profile",
    icon: (
      <svg className="dash__nav-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="10" cy="6.5" r="3" />
        <path d="M4 16.5c0-3.1 2.7-5 6-5s6 1.9 6 5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: "Organisations",
    href: "/dashboard/organisations",
    icon: (
      <svg className="dash__nav-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="10" cy="10" r="7" />
        <path d="M7.2 10.2l1.9 1.9 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: "Sessions",
    href: "/dashboard/sessions",
    icon: (
      <svg className="dash__nav-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="10" cy="10" r="7" />
        <path d="M7.2 10.2l1.9 1.9 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: "Team",
    href: "/dashboard/team",
    icon: (
      <svg className="dash__nav-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="10" cy="10" r="7" />
        <path d="M7.2 10.2l1.9 1.9 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: "Verification",
    href: "/dashboard/verification",
    icon: (
      <svg className="dash__nav-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="10" cy="10" r="7" />
        <path d="M7.2 10.2l1.9 1.9 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: "Notifications",
    href: "/dashboard/notifications",
    badge: 5,
    icon: (
      <svg className="dash__nav-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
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

  return (
    <div className="dash">
      <aside className={cn("dash__sidebar", sidebarOpen && "is-open")}>
        <div className="dash__sidebar-top">
          <Logo />

          <nav className="dash__nav" aria-label="Dashboard navigation">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn("dash__nav-link", isActive && "is-active")}
                  onClick={() => setSidebarOpen(false)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="dash__nav-badge">{item.badge}</span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="dash__org-card">
          <div className="dash__org-avatar" aria-hidden="true">
            MC
          </div>
          <div className="dash__org-info">
            <span className="dash__org-name">Meridian Capital Ltd</span>
            <span className="dash__org-meta">Financier · corporate</span>
          </div>
        </div>
      </aside>

      <div className="dash__main">
        {pathname === "/dashboard" ? (
          <div className="dash__under-ellipse" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/underEllipse.svg" alt="" />
          </div>
        ) : null}

        <header className="dash__topbar">
          <button
            type="button"
            className="dash__mobile-toggle"
            aria-label="Toggle navigation"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            ☰
          </button>

          <div className="dash__user-actions">
            <div className="dash__user-avatar" aria-hidden="true">
              V
            </div>
            <button
              type="button"
              className="dash__signout"
              onClick={() => router.push("/login")}
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="dash__content">{children}</main>
      </div>
    </div>
  );
}