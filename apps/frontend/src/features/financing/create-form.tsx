'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import type { FinancingFeedback } from './types';

export function FinanceDraftForm({
  action,
  currency,
  cap,
}: {
  action: (previous: FinancingFeedback, form: FormData) => Promise<FinancingFeedback>;
  currency: string;
  cap: string;
}) {
  const [state, submit, pending] = useActionState(action, {});
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [tenor, setTenor] = useState('');

  if (state.applicationId)
    return (
      <>
        <p role="status">
          Financing draft created. Application ID <code>{state.applicationId}</code>
        </p>
        <Link href="/financing-applications" prefetch={false}>
          View financing applications
        </Link>
      </>
    );

  return (
    <form action={submit} className="identity-form organization-form">
      <fieldset disabled={pending}>
        <legend>Create financing draft</legend>
        <p id="financing-limit">
          Maximum requested amount {currency} {cap}
        </p>
        <label>
          Requested amount ({currency})
          <input
            name="requestedAmount"
            inputMode="decimal"
            aria-describedby="financing-limit"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
        </label>
        <label>
          Purpose
          <textarea
            name="purpose"
            maxLength={2000}
            rows={3}
            value={purpose}
            onChange={(event) => setPurpose(event.target.value)}
            required
          />
        </label>
        <label>
          Tenor in days (optional)
          <input
            name="tenorDays"
            type="number"
            min={1}
            max={3650}
            step={1}
            value={tenor}
            onChange={(event) => setTenor(event.target.value)}
          />
        </label>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Creating…' : 'Create financing draft'}
      </button>
    </form>
  );
}
