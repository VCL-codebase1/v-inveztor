'use client';

import { useActionState, useState } from 'react';
import type { CreateFields } from './draft-fields';

type Feedback = { error?: string };

export function InvoiceDraftForm({
  mode,
  initial,
  action,
}: {
  mode: 'create' | 'edit';
  initial: CreateFields;
  action: (previous: Feedback, form: FormData) => Promise<Feedback>;
}) {
  const [fields, setFields] = useState(initial);
  const [state, submit, pending] = useActionState(action, {});
  const create = mode === 'create';
  const field = (name: keyof CreateFields) => ({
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
            Invoice number
            <input {...field('invoiceNumber')} required maxLength={100} />
          </label>
        )}
        <label>
          Debtor name
          <input {...field('debtorName')} required maxLength={create ? 200 : 2000} />
        </label>
        <label>
          Debtor organization ID (optional)
          <input {...field('debtorOrganizationId')} />
        </label>
        {create && (
          <label>
            Issue date
            <input {...field('issueDate')} type="date" required />
          </label>
        )}
        <label>
          Due date
          <input {...field('dueDate')} type="date" min={fields.issueDate || undefined} required />
        </label>
        {create && (
          <>
            <label>
              Face value
              <input
                {...field('faceValue')}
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
          <textarea {...field('description')} maxLength={2000} rows={3} />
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

export function InvoiceSubmitForm({
  action,
}: {
  action: (previous: Feedback, form: FormData) => Promise<Feedback>;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="identity-form organization-form">
      <p>An attached invoice document is required. Submitted invoices can no longer be edited.</p>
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
