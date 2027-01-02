'use client';

import { useActionState } from 'react';

type Feedback = { error?: string };

export function FinancingWithdrawForm({
  action,
}: {
  action: (previous: Feedback, form: FormData) => Promise<Feedback>;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="identity-form organization-form">
      <fieldset disabled={pending}>
        <legend>Withdraw financing application</legend>
        <p>Withdrawing closes this financing application.</p>
        <label>
          <span>
            <input
              type="checkbox"
              name="confirmWithdrawal"
              value="yes"
              className="w-4! min-h-4! p-0! align-middle"
              required
            />{' '}
            I confirm withdrawal of this application
          </span>
        </label>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Withdrawing…' : 'Withdraw application'}
      </button>
    </form>
  );
}
