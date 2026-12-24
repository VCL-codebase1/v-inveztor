import { readSession } from '@v-inveztor/account/lib/session';
import InvoiceDetailsPage, { metadata } from '@v-inveztor/account/routes/invoices/[invoiceId]/page';
import Link from 'next/link';
import { submitInvoice } from '@/features/invoices/actions';
import type { Invoice } from '@/features/invoices/draft-fields';
import { InvoiceSubmitForm } from '@/features/invoices/draft-form';
import { invoiceWriter } from '@/features/invoices/permissions';

export { metadata };

async function DraftActions({ invoice }: { invoice: Invoice }) {
  const { access } = await readSession();
  if (!access) return null;
  const writer = await invoiceWriter(access, invoice.organizationId);
  if (!writer.profileId) return null;
  return (
    <>
      <Link href={`/invoices/${invoice.id}/edit`} prefetch={false}>
        Edit draft
      </Link>
      <InvoiceSubmitForm action={submitInvoice.bind(null, invoice.id, writer.profileId)} />
    </>
  );
}

export default function FrontendInvoiceDetails(props: { params: Promise<{ invoiceId: string }> }) {
  return (
    <InvoiceDetailsPage
      {...props}
      renderDraftActions={(invoice) => <DraftActions invoice={invoice} />}
    />
  );
}
