import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { readSession } from '@v-inveztor/account/lib/session';
import { labels, money } from '@/components/lpo/orders';
import { getPurchaseOrder } from '@/lib/lpo-orders';

export const metadata: Metadata = { title: 'Purchase order details | V-Inveztor' };
type Props = { params: Promise<{ purchaseOrderId: string }> };

async function OrderDetails({ params }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { purchaseOrderId } = await params;
  if (!z.uuid().safeParse(purchaseOrderId).success)
    return <p role="alert">This purchase order link is invalid.</p>;

  const { order, status } = await getPurchaseOrder(access, purchaseOrderId);
  if (status === 401) redirect('/sign-in?expired=1');
  if (!order)
    return (
      <p role="alert">
        {status === 404
          ? 'Purchase order unavailable.'
          : status === 403
            ? 'You do not have permission to view this purchase order.'
            : status === 429
              ? 'Too many requests. Wait a moment and try again.'
              : 'Purchase order could not be loaded.'}
      </p>
    );

  return (
    <section className="identity-card" aria-labelledby="order-number">
      <h2 id="order-number">{order.purchaseOrderNumber}</h2>
      <dl className="organization-details">
        <div>
          <dt>Status</dt>
          <dd>{labels[order.status]}</dd>
        </div>
        <div>
          <dt>Buyer</dt>
          <dd>{order.buyerName}</dd>
        </div>
        <div>
          <dt>Supplier</dt>
          <dd>{order.supplierName}</dd>
        </div>
        <div>
          <dt>Order value</dt>
          <dd>{money(order.orderValue, order.currency)}</dd>
        </div>
        <div>
          <dt>Issue date</dt>
          <dd>
            <time dateTime={order.issueDate}>{order.issueDate}</time>
          </dd>
        </div>
        <div>
          <dt>Expected delivery</dt>
          <dd>
            {order.expectedDeliveryDate ? (
              <time dateTime={order.expectedDeliveryDate}>{order.expectedDeliveryDate}</time>
            ) : (
              'Unspecified'
            )}
          </dd>
        </div>
        {order.description && (
          <div>
            <dt>Description</dt>
            <dd>{order.description}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

export default function PurchaseOrderPage(props: Props) {
  return (
    <AccountShell currentPage="purchase-order-details" title="Purchase order details">
      <Link href="/purchase-orders" prefetch={false}>
        Back to purchase orders
      </Link>
      <Suspense fallback={<p role="status">Loading purchase order…</p>}>
        <OrderDetails {...props} />
      </Suspense>
    </AccountShell>
  );
}
