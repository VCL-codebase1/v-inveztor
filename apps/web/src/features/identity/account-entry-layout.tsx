import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './account-entry-layout.module.css';

export function AccountEntryLayout({
  route,
  titleId,
  children,
}: {
  route: 'sign-in' | 'sign-up';
  titleId: string;
  children: ReactNode;
}) {
  return (
    <main className={`identity-layout ${styles.layout}`} aria-labelledby={titleId}>
      <div className={styles.intro}>
        <Link href="/" className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            <span />
          </span>
          <span>V-iNVEZTOR</span>
          <small>Funding &amp; financing marketplace</small>
        </Link>

        <div>
          <p className={styles.eyebrow}>One account. Every financing product.</p>
          <p className={styles.headline}>
            Capital for every stage of <span>your journey.</span>
          </p>
          <p className={styles.description}>
            Create one V-Inveztor login, verify your identity once, then pick the products you want
            to use.
          </p>
        </div>

        <small className={styles.copyright}>© 2026 VethanCon Technologies Ltd</small>
      </div>

      <section className={`sign-in-panel ${styles.panel}`}>
        <nav className={styles.switcher} aria-label="Account access">
          <Link href="/sign-up" aria-current={route === 'sign-up' ? 'page' : undefined}>
            Create account
          </Link>
          <Link href="/sign-in" aria-current={route === 'sign-in' ? 'page' : undefined}>
            Sign in
          </Link>
        </nav>
        {children}
      </section>
    </main>
  );
}
