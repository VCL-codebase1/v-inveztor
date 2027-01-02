'use client';

import { useActionState, useState } from 'react';
import type { DraftFields } from './draft-fields';

type Feedback = { error?: string };

export function PurchaseOrderDraftForm({
  create = false,
  initial,
  action,
}: {
  create?: boolean;
  initial: DraftFields;
  action: (previous: Feedback, form: FormData) => Promise<Feedback>;
}) {
  const [fields, setFields] = useState(initial);
  const [state, submit, pending] = useActionState(action, {});
  const field = (name: keyof DraftFields) => ({
    name,
    value: fields[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFields((current) => ({ ...current, [name]: event.target.value })),
  });

  return (
    <form action={submit} className="identity-form organization-form">
      <fieldset disabled={pending}>
        {create && (
          <label>
            Purchase order number
            <input {...field('purchaseOrderNumber')} required />
          </label>
        )}
        <label>
          Supplier name
          <input {...field('supplierName')} required />
        </label>
        <label>
          Buyer name
          <input {...field('buyerName')} required />
        </label>
        {create && (
          <label>
            Issue date
            <input {...field('issueDate')} type="date" required />
          </label>
        )}
        <label>
          Expected delivery date
          <input
            {...field('expectedDeliveryDate')}
            type="date"
            min={fields.issueDate || undefined}
            required={!create && Boolean(initial.expectedDeliveryDate)}
          />
        </label>
        {create && (
          <>
            <label>
              Order value
              <input
                {...field('orderValue')}
                inputMode="decimal"
                pattern="[0-9]+([.][0-9]{1,4})?"
                required
              />
            </label>
            <label>
              Currency code (e.g. NGN)
              <input
                {...field('currency')}
                autoCapitalize="characters"
                pattern="[A-Z]{3}"
                maxLength={3}
                required
              />
            </label>
          </>
        )}
        <label>
          Description (optional)
          <textarea {...field('description')} rows={3} />
        </label>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Saving…' : create ? 'Create draft' : 'Save changes'}
      </button>
    </form>
  );
}

export function PurchaseOrderSubmitForm({
  action,
}: {
  action: (previous: Feedback, form: FormData) => Promise<Feedback>;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="identity-form organization-form">
      <p>Save any edits before submitting. Submitted purchase orders can no longer be edited.</p>
      <label>
        <span>
          <input
            type="checkbox"
            name="confirmSubmission"
            value="yes"
            className="w-4! min-h-4! p-0! align-middle"
            required
          />{' '}
          I confirm submission for review
        </span>
      </label>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Submitting…' : 'Submit for review'}
      </button>
    </form>
  );
}
