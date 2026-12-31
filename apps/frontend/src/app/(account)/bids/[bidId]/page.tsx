import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { readSession } from '@v-inveztor/account/lib/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { BidFields } from '@/features/bids/bid-fields';
import { getBid } from '@/features/bids/queries';

export const metadata = { title: 'Bid details | V-Inveztor' };
type Props = { params: Promise<{ bidId: string }> };

async function BidDetails({ params }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');
  const { bidId } = await params;
  if (!z.uuid().safeParse(bidId).success) return <p role="alert">Bid unavailable.</p>;

  const { result, status } = await getBid(access, bidId);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 400 || status === 404 || status === 403)
    return <p role="alert">Bid unavailable.</p>;
  if (!result) {
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Bid details could not be loaded.'}
        </p>
        <Link href={`/bids/${bidId}`} prefetch={false}>
          Reload bid details
        </Link>
      </>
    );
  }
  return (
    <>
      <Link href={`/invoices/${result.invoiceId}/bids`} prefetch={false}>
        Back to invoice bids
      </Link>
      <section className="organization-details" aria-labelledby="bid-reference">
        <h2 id="bid-reference" className="break-all">
          Bid {result.id}
        </h2>
        <BidFields bid={result} />
      </section>
    </>
  );
}

export default function BidDetailsPage(props: Props) {
  return (
    <AccountShell currentPage="invoice-details" title="Bid details">
      <Link href="/invoices" prefetch={false}>
        Back to invoices
      </Link>
      <Suspense fallback={<p role="status">Loading bid details…</p>}>
        <BidDetails {...props} />
      </Suspense>
    </AccountShell>
  );
}
