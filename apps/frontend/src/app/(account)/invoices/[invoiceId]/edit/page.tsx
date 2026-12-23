import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { getInvoice } from '@v-inveztor/account/features/invoices/queries';
import { readSession } from '@v-inveztor/account/lib/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { updateInvoice } from '@/features/invoices/actions';
import { draftFields, emptyInvoice } from '@/features/invoices/draft-fields';
import { InvoiceDraftForm } from '@/features/invoices/draft-form';
import { invoiceWriter } from '@/features/invoices/permissions';

export const metadata = { title: 'Edit invoice draft | V-Inveztor' };
type Props = { params: Promise<{ invoiceId: string }> };

async function EditDraft({ params }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');
  const { invoiceId } = await params;
  if (!z.uuid().safeParse(invoiceId).success) return <p role="alert">Invoice unavailable.</p>;

  const { invoice, status } = await getInvoice(access, invoiceId);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 404 || status === 403 || status === 400)
    return <p role="alert">Invoice unavailable.</p>;
  if (!invoice) return <p role="alert">Invoice details could not be loaded. Try again.</p>;
  if (invoice.status !== 'draft') return <p role="alert">Only draft invoices can be edited.</p>;
  const writer = await invoiceWriter(access, invoice.organizationId);
  if (writer.status === 401) redirect('/sign-in?expired=1');
  if (writer.status === 403 || writer.status === 404)
    return <p role="alert">You do not have permission to edit this invoice.</p>;
  if (!writer.profileId)
    return <p role="alert">Invoice access could not be confirmed. Try again.</p>;

  const initial = draftFields(invoice);
  return (
    <>
      <p>Invoice {invoice.invoiceNumber}</p>
      <Link href={`/invoices/${invoice.id}`} prefetch={false}>
        Back to invoice details
      </Link>
      <InvoiceDraftForm
        mode="edit"
        initial={{ ...emptyInvoice, ...initial, issueDate: invoice.issueDate }}
        action={updateInvoice.bind(null, invoiceId, writer.profileId, initial, invoice.issueDate)}
      />
    </>
  );
}

export default function EditInvoicePage(props: Props) {
  return (
    <AccountShell currentPage="invoice-details" title="Edit draft invoice">
      <Link href="/invoices" prefetch={false}>
        Back to invoices
      </Link>
      <Suspense fallback={<p role="status">Loading draft invoice…</p>}>
        <EditDraft {...props} />
      </Suspense>
    </AccountShell>
  );
}
