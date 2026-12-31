import Link from 'next/link';
import type { components } from '@v-inveztor/contracts';
import { attachmentTypes } from './document-types';

type Document = components['schemas']['DocumentReference'];
type DocumentPage = components['schemas']['DocumentReferenceListResponse']['data'];

const documentLabels = {
  ...attachmentTypes,
  identity: 'Identity',
  business_registration: 'Business registration',
  address: 'Address',
} satisfies Record<Document['documentType'], string>;

const statusLabels = {
  uploaded: 'Uploaded',
  scanning: 'Scanning',
  available: 'Available',
  rejected: 'Rejected',
} satisfies Record<Document['status'], string>;

export function InvoiceDocumentList({
  invoiceId,
  result,
  cursor,
}: {
  invoiceId: string;
  result: DocumentPage;
  cursor?: string;
}) {
  const pathname = `/invoices/${invoiceId}`;
  return (
    <>
      {result.documents.length ? (
        <ul className="organization-list">
          {result.documents.map((document) => (
            <li key={document.id}>
              <h3>{document.fileName}</h3>
              <p>
                {documentLabels[document.documentType]} · {statusLabels[document.status]}
              </p>
              <p>{document.contentType}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p>{cursor ? 'No documents on this page.' : 'No documents attached yet.'}</p>
      )}
      {(cursor || (result.page.hasMore && result.page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Invoice document pages">
          {cursor && (
            <Link href={pathname} prefetch={false}>
              First page
            </Link>
          )}
          {result.page.hasMore && result.page.nextCursor && (
            <Link
              href={{ pathname, query: { documentsCursor: result.page.nextCursor } }}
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
