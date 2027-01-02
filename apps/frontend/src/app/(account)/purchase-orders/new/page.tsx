import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { listOrganizations } from '@v-inveztor/account/features/organizations/queries';
import { readSession } from '@v-inveztor/account/lib/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { createPurchaseOrder } from '@/features/purchase-orders/actions';
import { emptyDraft } from '@/features/purchase-orders/draft-fields';
import { PurchaseOrderDraftForm } from '@/features/purchase-orders/draft-form';
import { purchaseOrderWriter } from '@/features/purchase-orders/permissions';

export const metadata = { title: 'Create purchase order draft | V-Inveztor' };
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
    const writer = await purchaseOrderWriter(access, organization);
    if (writer.status === 401) redirect('/sign-in?expired=1');
    if (writer.status === 403 || writer.status === 404) {
      return (
        <p role="alert">
          You do not have permission to create a purchase order for this organization.
        </p>
      );
    }
    if (!writer.profileId || !writer.organization) {
      return <p role="alert">Purchase order access could not be confirmed. Try again.</p>;
    }
    return (
      <>
        <p>Vendor organization: {writer.organization.legalName}</p>
        <Link href="/purchase-orders/new" prefetch={false}>
          Choose another organization
        </Link>
        <PurchaseOrderDraftForm
          create
          initial={emptyDraft}
          action={createPurchaseOrder.bind(null, organization, writer.profileId)}
        />
      </>
    );
  }

  if (cursor !== undefined && (typeof cursor !== 'string' || !cursor))
    redirect('/purchase-orders/new');
  const { result, status } = await listOrganizations(access, cursor);
  if (status === 401) redirect('/sign-in?expired=1');
  if (!result) return <p role="alert">Organizations could not be loaded. Try again.</p>;
  const vendors = result.organizations.filter(
    (item) => item.type === 'vendor' && item.status === 'active',
  );
  return (
    <>
      <p>Choose the vendor organization that owns the purchase order.</p>
      {vendors.length ? (
        <ul className="organization-list">
          {vendors.map((vendor) => (
            <li key={vendor.id}>
              <Link
                href={{ pathname: '/purchase-orders/new', query: { organization: vendor.id } }}
                prefetch={false}
              >
                {vendor.legalName}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No active vendor organizations on this page.</p>
      )}
      {(cursor || (result.page.hasMore && result.page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Organization pages">
          {cursor && (
            <Link href="/purchase-orders/new" prefetch={false}>
              First page
            </Link>
          )}
          {result.page.hasMore && result.page.nextCursor && (
            <Link
              href={{ pathname: '/purchase-orders/new', query: { cursor: result.page.nextCursor } }}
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

export default function CreatePurchaseOrderPage(props: Props) {
  return (
    <AccountShell currentPage="purchase-order-details" title="Create draft purchase order">
      <Link href="/purchase-orders" prefetch={false}>
        Back to purchase orders
      </Link>
      <Suspense fallback={<p role="status">Loading vendor organizations…</p>}>
        <CreateDraft {...props} />
      </Suspense>
    </AccountShell>
  );
}
