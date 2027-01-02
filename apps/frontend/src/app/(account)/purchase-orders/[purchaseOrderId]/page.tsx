import { FinancingIntake } from '@/features/financing/intake';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { readSession } from '@v-inveztor/account/lib/session';
import { labels, money } from '@/components/lpo/orders';
import { ExistingDocumentForm } from '@/features/invoices/document-form';
import {
  attachPurchaseOrderDocument,
  submitPurchaseOrder,
  updatePurchaseOrder,
} from '@/features/purchase-orders/actions';
import { draftFields } from '@/features/purchase-orders/draft-fields';
import {
  PurchaseOrderDraftForm,
  PurchaseOrderSubmitForm,
} from '@/features/purchase-orders/draft-form';
import { purchaseOrderWriter } from '@/features/purchase-orders/permissions';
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

  const writer =
    order.status === 'draft' ? await purchaseOrderWriter(access, order.organizationId) : undefined;
  if (writer?.status === 401) redirect('/sign-in?expired=1');
  const profileId = writer?.profileId;
  const initial = draftFields(order);

  return (
    <>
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
      {order.status === 'submitted' && (
        <FinancingIntake
          access={access}
          source={{
            id: order.id,
            organizationId: order.organizationId,
            productType: 'purchase_order_financing',
            currency: order.currency,
          }}
          cap={order.orderValue}
        />
      )}
      {profileId && (
        <>
          <section aria-labelledby="edit-order">
            <h2 id="edit-order">Edit draft</h2>
            <PurchaseOrderDraftForm
              key={JSON.stringify(initial)}
              initial={initial}
              action={updatePurchaseOrder.bind(null, order.id, profileId, initial)}
            />
          </section>
          <ExistingDocumentForm
            action={attachPurchaseOrderDocument.bind(null, order.id, profileId)}
          />
          <section aria-labelledby="submit-order">
            <h2 id="submit-order">Submit draft</h2>
            <PurchaseOrderSubmitForm action={submitPurchaseOrder.bind(null, order.id, profileId)} />
          </section>
        </>
      )}
      {writer && !profileId && writer.status !== 403 && writer.status !== 404 && (
        <p role="status">Draft editing access could not be confirmed. Reload to try again.</p>
      )}
    </>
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
