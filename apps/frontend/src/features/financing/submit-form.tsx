'use client';

import { useActionState } from 'react';

type Feedback = { error?: string };

export function FinancingSubmitForm({
  action,
}: {
  action: (previous: Feedback, form: FormData) => Promise<Feedback>;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="identity-form organization-form">
      <fieldset disabled={pending}>
        <legend>Submit financing application</legend>
        <p>Submit this draft for assessment and review.</p>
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
      </fieldset>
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
