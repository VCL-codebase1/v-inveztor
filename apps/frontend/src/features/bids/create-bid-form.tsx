'use client';

import { useActionState, useState, type ChangeEvent } from 'react';
import type { BidFeedback } from './create-bid';

export function CreateBidForm({
  action,
  initialKey,
  currency,
  issueDate,
  dueDate,
}: {
  action: (previous: BidFeedback, form: FormData) => Promise<BidFeedback>;
  initialKey: string;
  currency: string;
  issueDate: string;
  dueDate: string;
}) {
  const [key, setKey] = useState(initialKey);
  const [fields, setFields] = useState({
    offeredAmount: '',
    discountRate: '',
    maturityDate: '',
    message: '',
  });
  const [state, submit, pending] = useActionState(action, {});
  const field = (name: keyof typeof fields) => ({
    name,
    value: fields[name],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setFields((current) => ({ ...current, [name]: value }));
      setKey(crypto.randomUUID());
    },
  });

  return (
    <form action={submit} className="identity-form organization-form">
      <input type="hidden" name="idempotencyKey" value={key} />
      <fieldset inert={pending || state.retry}>
        <label>
          Offered amount in {currency}
          <input
            {...field('offeredAmount')}
            inputMode="decimal"
            pattern="[0-9]+([.][0-9]{1,4})?"
            required
          />
        </label>
        <label>
          Discount rate (%)
          <input
            {...field('discountRate')}
            inputMode="decimal"
            pattern="[0-9]+([.][0-9]{1,4})?"
            required
          />
        </label>
        <label>
          Maturity date (optional)
          <input {...field('maturityDate')} type="date" min={issueDate} max={dueDate} />
        </label>
        <label>
          Message (optional)
          <textarea {...field('message')} maxLength={1000} rows={3} />
        </label>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Submitting…' : state.retry ? 'Retry same bid' : 'Submit bid'}
      </button>
    </form>
  );
}
