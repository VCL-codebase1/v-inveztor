"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import { navLinks } from "@/lib/content";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="announce type-announce">
        <p>
          A smarter way to connect capital with opportunity&nbsp;—&nbsp;
          <Link href="/signup">Explore V-Inveztor</Link>
        </p>
      </div>
      <header className="site-header">
        <Container className="site-header__bar">
          <Logo />
          <nav className="site-nav" aria-label="Primary">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="type-nav"
                aria-current={pathname === item.href ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="site-header__actions">
            <Button href="/login" variant="secondary" size="sm">
              Log in
            </Button>
            <Button href="/signup" size="sm" arrow>
              Get started
            </Button>
            <button
              type="button"
              className="menu-toggle"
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
            className={`mobile-panel${open ? " is-open" : ""}`}
            aria-label="Mobile"
          >
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="type-nav"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <Button href="/login" variant="secondary" size="sm">
              Log in
            </Button>
            <Button href="/signup" size="sm" arrow>
              Get started
            </Button>
          </nav>
        </Container>
      </header>
    </>
  );
}
