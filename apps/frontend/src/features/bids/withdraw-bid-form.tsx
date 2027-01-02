'use client';

import { useActionState } from 'react';

type Feedback = { error?: string };

export function WithdrawBidForm({
  action,
}: {
  action: (previous: Feedback, form: FormData) => Promise<Feedback>;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="identity-form organization-form">
      <fieldset disabled={pending}>
        <legend>Withdraw this bid</legend>
        <p>Withdrawal cannot be undone.</p>
        <label>
          <span>
            <input
              type="checkbox"
              name="confirmWithdrawal"
              value="yes"
              required
              className="w-4! min-h-4! p-0! align-middle"
            />{' '}
            I confirm that I want to withdraw this bid
          </span>
        </label>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Withdrawing…' : 'Confirm withdrawal'}
      </button>
    </form>
  );
}
