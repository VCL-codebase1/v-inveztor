import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { listOrganizations } from '@v-inveztor/account/features/organizations/queries';
import { readSession } from '@v-inveztor/account/lib/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { createInvoice } from '@/features/invoices/actions';
import { emptyInvoice } from '@/features/invoices/draft-fields';
import { InvoiceDraftForm } from '@/features/invoices/draft-form';
import { invoiceWriter } from '@/features/invoices/permissions';

export const metadata = { title: 'Create invoice draft | V-Inveztor' };
type Props = {
  searchParams: Promise<{ organization?: string | string[]; cursor?: string | string[] }>;
};

async function CreateDraft({ searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');
  const { organization, cursor } = await searchParams;

  if (organization !== undefined) {
    if (typeof organization !== 'string' || !z.uuid().safeParse(organization).success) {
      return <p role="alert">Organization unavailable.</p>;
    }
    const writer = await invoiceWriter(access, organization);
    if (writer.status === 401) redirect('/sign-in?expired=1');
    if (writer.status === 403 || writer.status === 404) {
      return (
        <p role="alert">You do not have permission to create an invoice for this organization.</p>
      );
    }
    if (!writer.profileId || !writer.organization) {
      return <p role="alert">Invoice access could not be confirmed. Try again.</p>;
    }
    return (
      <>
        <p>Vendor organization: {writer.organization.legalName}</p>
        <Link href="/invoices/new" prefetch={false}>
          Choose another organization
        </Link>
        <InvoiceDraftForm
          mode="create"
          initial={emptyInvoice}
          action={createInvoice.bind(null, organization, writer.profileId)}
        />
      </>
    );
  }

  if (cursor !== undefined && (typeof cursor !== 'string' || !cursor)) redirect('/invoices/new');
  const { result, status } = await listOrganizations(access, cursor);
  if (status === 401) redirect('/sign-in?expired=1');
  if (!result) return <p role="alert">Organizations could not be loaded. Try again.</p>;
  const vendors = result.organizations.filter((item) => item.type === 'vendor');
  return (
    <>
      <p>Choose the vendor organization that owns the invoice.</p>
      {vendors.length ? (
        <ul className="organization-list">
          {vendors.map((vendor) => (
            <li key={vendor.id}>
              <Link
                href={{ pathname: '/invoices/new', query: { organization: vendor.id } }}
                prefetch={false}
              >
                {vendor.legalName}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No vendor organizations on this page.</p>
      )}
      {(cursor || (result.page.hasMore && result.page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Organization pages">
          {cursor && (
            <Link href="/invoices/new" prefetch={false}>
              First page
            </Link>
          )}
          {result.page.hasMore && result.page.nextCursor && (
            <Link
              href={{ pathname: '/invoices/new', query: { cursor: result.page.nextCursor } }}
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

export default function CreateInvoicePage(props: Props) {
  return (
    <AccountShell currentPage="invoice-details" title="Create draft invoice">
      <Link href="/invoices" prefetch={false}>
        Back to invoices
      </Link>
      <Suspense fallback={<p role="status">Loading vendor organizations…</p>}>
        <CreateDraft {...props} />
      </Suspense>
    </AccountShell>
  );
}
