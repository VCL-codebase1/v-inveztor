'use client';
import { markNotificationRead } from '@/lib/lpo-notifications';
import { useActionState } from 'react';
import type { components } from '@v-inveztor/contracts';
import { saveOrder } from '@/lib/lpo-actions';
type Order = components['schemas']['PurchaseOrder'];
export function LiveForm({
  order,
  organizations = [],
}: {
  order?: Order;
  organizations?: { id: string; legalName: string }[];
}) {
  const [message, action, pending] = useActionState(saveOrder, '');
  return (
    <section className="lp-card p-5">
      <h2 className="mb-4 font-bold">{order ? 'Manage draft' : 'New purchase order'}</h2>
      <form action={action} className="grid gap-3 sm:grid-cols-2">
        {order ? (
          <input type="hidden" name="id" value={order.id} />
        ) : (
          <>
            <label>
              Organization
              <select name="organizationId" required>
                <option value="">Select organization</option>
                {organizations.map((org) => (
                  <option value={org.id} key={org.id}>
                    {org.legalName}
                  </option>
                ))}
              </select>
            </label>
            <label>
              PO or LPO number
              <input name="purchaseOrderNumber" required />
            </label>
            <label>
              Issue date
              <input type="date" name="issueDate" required />
            </label>
            <label>
              Currency
              <select name="currency">
                <option>NGN</option>
                <option>USD</option>
              </select>
            </label>
            <label>
              Order value
              <input inputMode="decimal" name="orderValue" required />
            </label>
          </>
        )}
        <label>
          Buyer
          <input name="buyerName" required defaultValue={order?.buyerName} />
        </label>
        <label>
          Supplier
          <input name="supplierName" required defaultValue={order?.supplierName} />
        </label>
        <label>
          Expected delivery
          <input
            type="date"
            name="expectedDeliveryDate"
            defaultValue={order?.expectedDeliveryDate ?? ''}
          />
        </label>
        <label>
          Description
          <textarea name="description" defaultValue={order?.description ?? ''} />
        </label>
        <button
          disabled={pending}
          className="lp-primary"
          name="action"
          value={order ? 'update' : 'create'}
        >
          Save draft
        </button>
      </form>
      {order && (
        <>
          <form action={action} className="my-5 grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={order.id} />
            <label>
              Uploaded document ID
              <input name="documentId" required />
            </label>
            <label>
              Document type
              <select name="documentType">
                <option value="purchase_order">Purchase order</option>
                <option value="contract">Contract</option>
                <option value="delivery_note">Delivery note</option>
                <option value="other">Other</option>
              </select>
            </label>
            <button disabled={pending} className="lp-outline" name="action" value="attach">
              Attach existing document
            </button>
          </form>
          <form action={action}>
            <input type="hidden" name="id" value={order.id} />
            <button disabled={pending} name="action" value="submit" className="lp-primary">
              Submit saved draft for review
            </button>
          </form>
        </>
      )}
      <p role="status">{pending ? 'Working…' : message}</p>
    </section>
  );
}

export function FinanceForm({
  applicationId,
  orderId,
  currency,
}: {
  applicationId?: string;
  orderId?: string;
  currency?: string;
}) {
  const [message, action, pending] = useActionState(saveOrder, '');
  return (
    <form className="grid gap-3 bg-white p-4 rounded-xl" action={action}>
      <input type="hidden" name="id" value={applicationId ?? orderId} />
      {!applicationId && (
        <>
          <label>
            Amount requested ({currency})
            <input
              className="block border rounded-lg p-2"
              name="requestedAmount"
              inputMode="decimal"
              required
            />
          </label>
          <label>
            Tenor in days
            <input
              className="block border rounded-lg p-2"
              name="tenorDays"
              type="number"
              min={1}
              max={3650}
              required
            />
          </label>
          <label>
            Purpose of financing
            <input
              className="block border rounded-lg p-2"
              name="purpose"
              required
              maxLength={2000}
            />
          </label>
        </>
      )}
      <button
        className="lp-primary justify-self-start"
        disabled={pending}
        name="action"
        value={applicationId ? 'submitFinance' : 'finance'}
      >
        {applicationId ? 'Submit financing application' : 'Create financing draft'}
      </button>
      <span role="status">{message}</span>
    </form>
  );
}

export function ReadNotification({ id }: { id: string }) {
  const [message, action, pending] = useActionState(markNotificationRead, '');
  return (
    <form action={action}>
      <input type="hidden" name="notificationId" value={id} />
      <button className="lp-outline" disabled={pending}>
        Mark read
      </button>
      {message && <small role="alert">{message}</small>}
    </form>
  );
}
