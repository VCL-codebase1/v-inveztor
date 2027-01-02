import Link from 'next/link';
import type { ReactNode } from 'react';
import { SignOutForm } from './session-forms';

export function AccountShell({
  currentPage,
  title,
  children,
}: {
  currentPage:
    | 'credit-assessments'
    | 'financing-applications'
    | 'purchase-orders'
    | 'purchase-order-details'
    | 'invoices'
    | 'invoice-details'
    | 'profile'
    | 'sessions'
    | 'organizations'
    | 'create-organization'
    | 'organization-details'
    | 'verification'
    | 'submit-verification'
    | 'verification-details'
    | 'verification-upload-intent'
    | 'credit-assessment-request'
    | 'credit-assessment-details';
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="account-shell">
      <a className="skip-link" href="#account-content">
        Skip to content
      </a>
      <aside className="account-sidebar">
        <Link href="/" className="identity-brand">
          V-Inveztor
        </Link>
        <nav aria-label="Account">
          <Link href="/profile" aria-current={currentPage === 'profile' ? 'page' : undefined}>
            Profile
          </Link>
          <Link
            href="/profile/sessions"
            prefetch={false}
            aria-current={currentPage === 'sessions' ? 'page' : undefined}
          >
            Active sessions
          </Link>
          <Link
            href="/organizations"
            prefetch={false}
            aria-current={
              currentPage === 'organizations'
                ? 'page'
                : currentPage === 'create-organization' || currentPage === 'organization-details'
                  ? 'location'
                  : undefined
            }
          >
            Organizations
          </Link>
          <Link
            href="/verification"
            prefetch={false}
            aria-current={
              currentPage === 'verification'
                ? 'page'
                : currentPage === 'submit-verification' ||
                    currentPage === 'verification-details' ||
                    currentPage === 'verification-upload-intent'
                  ? 'location'
                  : undefined
            }
          >
            Verification
          </Link>
          <Link
            href="/credit-assessments"
            prefetch={false}
            aria-current={
              currentPage === 'credit-assessments'
                ? 'page'
                : currentPage === 'credit-assessment-details' ||
                    currentPage === 'credit-assessment-request'
                  ? 'location'
                  : undefined
            }
          >
            Credit assessments
          </Link>
          <Link
            href="/invoices"
            prefetch={false}
            aria-current={
              currentPage === 'invoices'
                ? 'page'
                : currentPage === 'invoice-details'
                  ? 'location'
                  : undefined
            }
          >
            Invoices
          </Link>
        </nav>
      </aside>
      <main id="account-content" className="account-main" tabIndex={-1}>
        <header className="account-header">
          <h1>{title}</h1>
          <SignOutForm />
        </header>
        {children}
      </main>
    </div>
  );
}
