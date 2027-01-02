import { FinancingIntake } from '@/features/financing/intake';
import { readSession } from '@v-inveztor/account/lib/session';
import InvoiceDetailsPage, { metadata } from '@v-inveztor/account/routes/invoices/[invoiceId]/page';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { attachInvoiceDocument, submitInvoice } from '@/features/invoices/actions';
import { ExistingDocumentForm } from '@/features/invoices/document-form';
import { InvoiceDocumentList } from '@/features/invoices/document-list';
import { listInvoiceDocuments } from '@/features/invoices/document-queries';
import type { Invoice } from '@/features/invoices/draft-fields';
import { InvoiceSubmitForm } from '@/features/invoices/draft-form';
import { invoiceAcceptsBids } from '@/features/bids/eligibility';
import { invoiceWriter } from '@/features/invoices/permissions';

export { metadata };

type SearchParams = Promise<{ documentsCursor?: string | string[] }>;

async function InvoiceActions({
  invoice,
  searchParams,
}: {
  invoice: Invoice;
  searchParams: SearchParams;
}) {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');

  const pathname = `/invoices/${invoice.id}`;
  const { documentsCursor: cursor } = await searchParams;
  if (cursor !== undefined && (typeof cursor !== 'string' || !cursor)) redirect(pathname);

  const [documents, writer] = await Promise.all([
    listInvoiceDocuments(access, invoice.id, cursor),
    invoice.status === 'draft' ? invoiceWriter(access, invoice.organizationId) : null,
  ]);
  if (documents.status === 401 || writer?.status === 401) redirect('/sign-in?expired=1');
  const documentsVisible = documents.status !== 403 && documents.status !== 404;

  return (
    <>
      <p>
        <Link href={`${pathname}/bids`} prefetch={false}>
          View invoice bids
        </Link>
      </p>
      {invoiceAcceptsBids(invoice.status) && (
        <p>
          <Link href={`${pathname}/bids/new`} prefetch={false}>
            Place a bid
          </Link>
        </p>
      )}
      {invoice.status === 'submitted' && (
        <FinancingIntake
          access={access}
          source={{
            id: invoice.id,
            organizationId: invoice.organizationId,
            productType: 'invoice_discounting',
            currency: invoice.currency,
          }}
          cap={invoice.faceValue}
        />
      )}
      {documentsVisible && (
        <section aria-labelledby="invoice-documents-heading">
          <h3 id="invoice-documents-heading">Invoice documents</h3>
          {documents.result ? (
            <InvoiceDocumentList invoiceId={invoice.id} result={documents.result} cursor={cursor} />
          ) : (
            <>
              <p role="alert">
                {documents.status === 429
                  ? 'Too many requests. Wait a moment and try again.'
                  : documents.status === 400
                    ? 'This page of documents is unavailable.'
                    : 'Invoice documents could not be loaded.'}
              </p>
              <Link href={pathname} prefetch={false}>
                Reload invoice documents
              </Link>
            </>
          )}
          {writer?.profileId && documents.result && (
            <ExistingDocumentForm
              action={attachInvoiceDocument.bind(null, invoice.id, writer.profileId)}
            />
          )}
        </section>
      )}
      {writer?.profileId && (
        <>
          <Link href={`${pathname}/edit`} prefetch={false}>
            Edit draft
          </Link>
          <InvoiceSubmitForm action={submitInvoice.bind(null, invoice.id, writer.profileId)} />
        </>
      )}
    </>
  );
}

export default function FrontendInvoiceDetails({
  params,
  searchParams,
}: {
  params: Promise<{ invoiceId: string }>;
  searchParams: SearchParams;
}) {
  return (
    <InvoiceDetailsPage
      params={params}
      renderInvoiceActions={(invoice) => (
        <InvoiceActions invoice={invoice} searchParams={searchParams} />
      )}
    />
  );
}
