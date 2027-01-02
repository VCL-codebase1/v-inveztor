import { randomUUID } from 'node:crypto';
import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { getInvoice } from '@v-inveztor/account/features/invoices/queries';
import { listOrganizations } from '@v-inveztor/account/features/organizations/queries';
import { readSession } from '@v-inveztor/account/lib/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { createInvoiceBid } from '@/features/bids/create-bid';
import { CreateBidForm } from '@/features/bids/create-bid-form';
import { invoiceAcceptsBids } from '@/features/bids/eligibility';
import { organizationWriter } from '@/features/invoices/permissions';

export const metadata = { title: 'Place a bid | V-Inveztor' };
type Props = {
  params: Promise<{ invoiceId: string }>;
  searchParams: Promise<{ organization?: string | string[]; cursor?: string | string[] }>;
};

async function BidEntry({ params, searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');
  const { invoiceId } = await params;
  if (!z.uuid().safeParse(invoiceId).success) return <p role="alert">Invoice unavailable.</p>;

  const listPath = `/invoices/${invoiceId}/bids`;
  const pathname = listPath + '/new';
  const details = await getInvoice(access, invoiceId);
  if (details.status === 401) redirect('/sign-in?expired=1');
  const invoice = details.invoice;
  if (!invoice) return <p role="alert">Invoice unavailable.</p>;
  if (!invoiceAcceptsBids(invoice.status))
    return <p role="alert">This invoice is no longer open for bids.</p>;

  const { organization, cursor } = await searchParams;
  if (organization !== undefined) {
    if (typeof organization !== 'string' || !z.uuid().safeParse(organization).success) {
      return <p role="alert">Investor organization unavailable.</p>;
    }
    const writer = await organizationWriter(access, organization, 'investor');
    if (writer.status === 401) redirect('/sign-in?expired=1');
    if (!writer.profileId || !writer.organization) {
      return (
        <p role="alert">
          {writer.status === 403 || writer.status === 404
            ? 'You cannot bid for this investor organization.'
            : 'Could not confirm investor organization access. Try again.'}
        </p>
      );
    }
    const { currency, issueDate, dueDate } = invoice;
    const action = createInvoiceBid.bind(null, {
      invoiceId,
      organizationId: organization,
      profileId: writer.profileId,
      currency,
      issueDate,
      dueDate,
    });
    return (
      <>
        <p>
          Invoice {invoice.invoiceNumber} · {currency} {invoice.faceValue}
        </p>
        <p>
          Investor organization: {writer.organization.legalName} ({organization})
        </p>
        <p>
          <Link href={pathname} prefetch={false}>
            Choose another organization
          </Link>
          {' · '}
          <Link href={listPath} prefetch={false}>
            View invoice bids
          </Link>
        </p>
        <CreateBidForm
          key={`${writer.profileId}:${invoiceId}:${organization}`}
          action={action}
          initialKey={randomUUID()}
          currency={currency}
          issueDate={issueDate}
          dueDate={dueDate}
        />
      </>
    );
  }

  if (cursor !== undefined && (typeof cursor !== 'string' || !cursor)) redirect(pathname);
  const { result, status } = await listOrganizations(access, cursor);
  if (status === 401) redirect('/sign-in?expired=1');
  if (!result) return <p role="alert">Investor organizations could not be loaded.</p>;
  const investors = result.organizations.filter(
    (item) => item.type === 'investor' && item.status === 'active',
  );

  return (
    <>
      <p>
        Choose the investor organization that will place the bid for invoice {invoice.invoiceNumber}
        .
      </p>
      {investors.length ? (
        <ul className="organization-list">
          {investors.map((item) => (
            <li key={item.id}>
              <Link href={{ pathname, query: { organization: item.id } }} prefetch={false}>
                {item.legalName}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No active investor organizations on this page.</p>
      )}
      {(cursor || (result.page.hasMore && result.page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Investor organization pages">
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

export default function CreateBidPage(props: Props) {
  return (
    <AccountShell currentPage="invoice-details" title="Place a bid">
      <Link href="/invoices" prefetch={false}>
        Back to invoices
      </Link>
      <Suspense fallback={<p role="status">Loading bid form…</p>}>
        <BidEntry {...props} />
      </Suspense>
    </AccountShell>
  );
}
