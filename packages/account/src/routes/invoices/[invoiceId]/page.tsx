import type { components } from '@v-inveztor/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { z } from 'zod';
import { AccountShell } from '../../../features/identity/account-shell';
import { invoiceStatusLabels } from '../../../features/invoices/labels';
import { getInvoice } from '../../../features/invoices/queries';
import { readSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Invoice details | V-Inveztor' };
type Props = {
  params: Promise<{ invoiceId: string }>;
  renderDraftActions?: (invoice: components['schemas']['Invoice']) => ReactNode;
};

async function InvoiceDetails({ params, renderDraftActions }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { invoiceId } = await params;
  if (!z.uuid().safeParse(invoiceId).success) return <p role="alert">Invoice unavailable.</p>;

  const { invoice, status } = await getInvoice(access, invoiceId);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 400 || status === 404) return <p role="alert">Invoice unavailable.</p>;
  if (status === 403)
    return <p role="alert">You do not have permission to view invoice details.</p>;
  if (!invoice) {
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Invoice details could not be loaded.'}
        </p>
        <a href={`/invoices/${invoiceId}`}>Try again</a>
      </>
    );
  }

  return (
    <section className="organization-details" aria-labelledby="invoice-number">
      <h2 id="invoice-number">{invoice.invoiceNumber}</h2>
      <dl>
        <dt>Debtor</dt>
        <dd>{invoice.debtorName}</dd>
        <dt>Face value</dt>
        <dd>
          {invoice.currency} {invoice.faceValue}
        </dd>
        <dt>Status</dt>
        <dd>{invoiceStatusLabels[invoice.status]}</dd>
        <dt>Issue date</dt>
        <dd>
          <time dateTime={invoice.issueDate}>{invoice.issueDate}</time>
        </dd>
        <dt>Due date</dt>
        <dd>
          <time dateTime={invoice.dueDate}>{invoice.dueDate}</time>
        </dd>
        {invoice.description && (
          <>
            <dt>Description</dt>
            <dd>{invoice.description}</dd>
          </>
        )}
      </dl>
      {invoice.status === 'draft' && renderDraftActions?.(invoice)}
    </section>
  );
}

export default function InvoiceDetailsPage(props: Props) {
  return (
    <AccountShell currentPage="invoice-details" title="Invoice details">
      <Link href="/invoices" prefetch={false}>
        Back to invoices
      </Link>
      <Suspense fallback={<p role="status">Loading invoice details…</p>}>
        <InvoiceDetails {...props} />
      </Suspense>
    </AccountShell>
  );
}
