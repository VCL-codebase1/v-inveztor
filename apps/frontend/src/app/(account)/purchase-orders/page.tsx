import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { readSession } from '@v-inveztor/account/lib/session';
import { labels } from '@/components/lpo/orders';
import { listPurchaseOrders } from '@/lib/lpo-orders';

export const metadata: Metadata = { title: 'Purchase orders | V-Inveztor' };
const listPath = '/purchase-orders';

type Props = { searchParams: Promise<{ status?: string | string[]; cursor?: string | string[] }> };

async function OrderList({ searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { cursor, status } = await searchParams;
  if (status && (typeof status !== 'string' || !Object.hasOwn(labels, status))) redirect(listPath);
  const filter = status || undefined;
  const firstPage = filter ? listPath + '?' + new URLSearchParams({ status: filter }) : listPath;
  if (cursor !== undefined && (typeof cursor !== 'string' || !cursor)) redirect(firstPage);

  const result = await listPurchaseOrders(access, cursor, filter);
  if (result.status === 401) redirect('/sign-in?expired=1');
  if (result.status === 403)
    return <p role="alert">You do not have permission to view purchase orders.</p>;
  if (!result.rows)
    return (
      <>
        <p role="alert">
          {result.status === 400 && cursor
            ? 'This page of purchase orders is unavailable.'
            : result.status === 429
              ? 'Too many requests. Wait a moment and try again.'
              : 'Purchase orders could not be loaded.'}
        </p>
        <Link href={firstPage} prefetch={false}>
          Back to first page
        </Link>
      </>
    );

  return (
    <>
      <form method="get" action={listPath} className="identity-form organization-form">
        <label>
          Purchase order status
          <select name="status" defaultValue={filter ?? ''}>
            <option value="">All statuses</option>
            {Object.entries(labels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Apply filter</button>
      </form>
      {result.rows.length === 0 ? (
        <p>{filter ? 'No purchase orders match this status.' : 'No purchase orders to display.'}</p>
      ) : (
        <ul className="organization-list">
          {result.rows.map((order) => (
            <li key={order.id}>
              <h2>
                <Link href={`${listPath}/${order.id}`} prefetch={false}>
                  {order.number}
                </Link>
              </h2>
              <p>Buyer: {order.buyer}</p>
              <p>Supplier: {order.supplier}</p>
              <p>
                {order.amount} · {order.status}
              </p>
            </li>
          ))}
        </ul>
      )}
      {(cursor || result.next) && (
        <nav className="organization-pagination" aria-label="Purchase order pages">
          {cursor && (
            <Link href={firstPage} prefetch={false}>
              First page
            </Link>
          )}
          {result.next && (
            <Link
              href={{ pathname: listPath, query: { status: filter, cursor: result.next } }}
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

export default function PurchaseOrdersPage(props: Props) {
  return (
    <AccountShell currentPage="purchase-orders" title="Purchase orders">
      <Link href="/purchase-orders/new" prefetch={false}>
        Create draft purchase order
      </Link>
      <Suspense fallback={<p role="status">Loading purchase orders…</p>}>
        <OrderList {...props} />
      </Suspense>
    </AccountShell>
  );
}
