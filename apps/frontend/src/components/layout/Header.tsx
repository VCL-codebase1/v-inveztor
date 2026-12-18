"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import { navLinks } from "@/lib/content";
import { cn } from "@/lib/cn";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="type-announce flex min-h-[2.1875rem] items-center justify-center bg-brand-bar px-[var(--gutter)] py-1.5 text-center text-[#16352f]">
        <p className="max-w-full px-1 text-balance">
          A smarter way to connect capital with opportunity&nbsp;—&nbsp;
          <Link href="/signup" className="font-medium text-gold-link no-underline">
            Explore V-Inveztor
          </Link>
        </p>
      </div>
      <header className="sticky top-0 z-40 bg-navy">
        <Container className="flex min-h-[4.75rem] items-center justify-between gap-4 max-md:min-h-[4.25rem]">
          <Logo />
          <nav className="flex items-center gap-[clamp(0.7rem,1.3vw,1.35rem)] max-nav:hidden" aria-label="Primary">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "type-nav no-underline hover:text-white",
                  pathname === item.href && "text-white",
                )}
                aria-current={pathname === item.href ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2.5">
            <Button href="/login" variant="secondary" size="sm" className="max-nav:hidden">
              Log in
            </Button>
            <Button
              href="/signup"
              size="sm"
              arrow
              className="max-md:min-h-11 max-[22.5rem]:px-3 max-[22.5rem]:[&>span:last-child]:hidden"
            >
              Get started
            </Button>
            <button
              type="button"
              className="hidden size-11 items-center justify-center rounded-full border border-white/28 bg-transparent text-white max-nav:inline-flex"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? "✕" : "☰"}
            </button>
          </div>
        </Container>
        <Container>
          <nav
            id="mobile-nav"
            className={cn(
              "hidden gap-1.5 overflow-auto py-1.5 pb-[1.1rem]",
              open &&
                "max-nav:grid max-h-[calc(100dvh-var(--header-nav)-var(--header-bar))]",
            )}
            aria-label="Mobile"
          >
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="type-nav flex min-h-11 items-center border-b border-white/6 py-2.5 no-underline"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <Button href="/login" variant="secondary" size="sm" className="mt-2 max-md:min-h-11">
              Log in
            </Button>
            <Button href="/signup" size="sm" arrow className="max-md:min-h-11">
              Get started
            </Button>
          </nav>
        </Container>
      </header>
    </>
  );
}
