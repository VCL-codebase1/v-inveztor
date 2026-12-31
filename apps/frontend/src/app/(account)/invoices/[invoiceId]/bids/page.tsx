import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { readSession } from '@v-inveztor/account/lib/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { BidFields } from '@/features/bids/bid-fields';
import { listInvoiceBids } from '@/features/bids/queries';

export const metadata = { title: 'Invoice bids | V-Inveztor' };
type Props = {
  params: Promise<{ invoiceId: string }>;
  searchParams: Promise<{ cursor?: string | string[] }>;
};

async function InvoiceBidList({ params, searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');
  const { invoiceId } = await params;
  if (!z.uuid().safeParse(invoiceId).success) return <p role="alert">Invoice bids unavailable.</p>;

  const pathname = `/invoices/${invoiceId}/bids`;
  const { cursor } = await searchParams;
  if (cursor !== undefined && (typeof cursor !== 'string' || !cursor)) redirect(pathname);
  const { result, status } = await listInvoiceBids(access, invoiceId, cursor);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 404 || status === 403) return <p role="alert">Invoice bids unavailable.</p>;
  if (!result) {
    return (
      <>
        <p role="alert">
          {status === 400 && cursor
            ? 'This page of bids is unavailable.'
            : status === 429
              ? 'Too many requests. Wait a moment and try again.'
              : 'Invoice bids could not be loaded.'}
        </p>
        <Link href={pathname} prefetch={false}>
          Reload invoice bids
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href={`/invoices/${invoiceId}`} prefetch={false}>
        Back to invoice details
      </Link>
      {result.bids.length === 0 ? (
        <p>{cursor ? 'No bids on this page.' : 'No bids are visible to you for this invoice.'}</p>
      ) : (
        <ul className="organization-list">
          {result.bids.map((bid) => (
            <li className="organization-details" key={bid.id}>
              <h2>
                <Link href={`/bids/${bid.id}`} prefetch={false}>
                  Bid {bid.id}
                </Link>
              </h2>
              <BidFields bid={bid} />
            </li>
          ))}
        </ul>
      )}
      {(cursor || (result.page.hasMore && result.page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Invoice bid pages">
          {cursor && (
            <Link href={pathname} prefetch={false}>
              First page
            </Link>
          )}
          {result.page.hasMore && result.page.nextCursor && (
            <Link href={{ pathname, query: { cursor: result.page.nextCursor } }} prefetch={false}>
              Next page
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function InvoiceBidsPage(props: Props) {
  return (
    <AccountShell currentPage="invoice-details" title="Invoice bids">
      <Link href="/invoices" prefetch={false}>
        Back to invoices
      </Link>
      <Suspense fallback={<p role="status">Loading invoice bids…</p>}>
        <InvoiceBidList {...props} />
      </Suspense>
    </AccountShell>
  );
}
