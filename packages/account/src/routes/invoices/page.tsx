import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { AccountShell } from '../../features/identity/account-shell';
import { invoiceStatusLabels } from '../../features/invoices/labels';
import { listInvoices } from '../../features/invoices/queries';
import { readSession } from '../../lib/session';

export const metadata: Metadata = { title: 'Invoices | V-Inveztor' };

type Props = { searchParams: Promise<{ cursor?: string | string[]; status?: string | string[] }> };

async function InvoiceList({ searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { cursor, status } = await searchParams;
  if (status && (typeof status !== 'string' || !Object.hasOwn(invoiceStatusLabels, status))) {
    redirect('/invoices');
  }

  const filter = status || undefined;
  const firstPage = filter ? '/invoices?' + new URLSearchParams({ status: filter }) : '/invoices';
  if (cursor !== undefined && (typeof cursor !== 'string' || !cursor)) redirect(firstPage);

  const { invoiceList, status: responseStatus } = await listInvoices(access, {
    cursor,
    status: filter,
  });

  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403)
    return <p role="alert">You do not have permission to view invoices.</p>;
  if (!invoiceList) {
    const unavailablePage = responseStatus === 400 && Boolean(cursor);
    return (
      <>
        <p role="alert">
          {unavailablePage
            ? 'This page of invoices is unavailable.'
            : responseStatus === 429
              ? 'Too many requests. Wait a moment and try again.'
              : 'Invoices could not be loaded.'}
        </p>
        {unavailablePage ? (
          <Link href={firstPage} prefetch={false}>
            Back to first page
          </Link>
        ) : (
          <a
            href={
              '/invoices?' +
              new URLSearchParams({
                ...(filter ? { status: filter } : {}),
                ...(cursor ? { cursor } : {}),
              })
            }
          >
            Try again
          </a>
        )}
      </>
    );
  }

  const { invoices, page } = invoiceList;
  return (
    <>
      <form action="/invoices" className="identity-form organization-form">
        <label>
          Invoice status
          <select name="status" defaultValue={filter ?? ''}>
            <option value="">All statuses</option>
            {Object.entries(invoiceStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Apply filter</button>
      </form>
      {invoices.length === 0 ? (
        <p>{filter ? 'No invoices match this status.' : 'No invoices are visible on this page.'}</p>
      ) : (
        <ul className="organization-list">
          {invoices.map((invoice) => (
            <li key={invoice.id}>
              <h2>
                <Link href={`/invoices/${invoice.id}`} prefetch={false}>
                  {invoice.invoiceNumber}
                </Link>
              </h2>
              <p>{invoice.debtorName}</p>
              <p>
                {invoice.currency} {invoice.faceValue} · {invoiceStatusLabels[invoice.status]}
              </p>
              <p>
                Due <time dateTime={invoice.dueDate}>{invoice.dueDate}</time>
              </p>
            </li>
          ))}
        </ul>
      )}
      {(cursor || (page.hasMore && page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Invoice pages">
          {cursor && (
            <Link href={firstPage} prefetch={false}>
              First page
            </Link>
          )}
          {page.hasMore && page.nextCursor && (
            <Link
              href={{ pathname: '/invoices', query: { status: filter, cursor: page.nextCursor } }}
              prefetch={false}
            >
              Next page
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function InvoicesPage({
  createHref,
  relatedNavigation,
  ...props
}: Props & { createHref?: string; relatedNavigation?: ReactNode }) {
  return (
    <AccountShell currentPage="invoices" title="Invoices">
      {createHref && (
        <Link href={createHref} prefetch={false}>
          Create draft invoice
        </Link>
      )}
      {relatedNavigation}
      <Suspense fallback={<p role="status">Loading invoices…</p>}>
        <InvoiceList {...props} />
      </Suspense>
    </AccountShell>
  );
}
