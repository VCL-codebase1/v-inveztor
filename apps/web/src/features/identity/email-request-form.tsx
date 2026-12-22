'use client';

import { useActionState } from 'react';

type RequestState = { error?: string; received?: boolean };

export function EmailRequestForm({
  requestAction,
  submitLabel,
}: {
  requestAction: (form: FormData) => Promise<RequestState>;
  submitLabel: string;
}) {
  const [state, action, pending] = useActionState(
    (_previous: RequestState, form: FormData) => requestAction(form),
    {},
  );

  if (state.received) return <p role="status">Request received.</p>;

  return (
    <form action={action} className="identity-form">
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required />
      </label>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Submitting request…' : submitLabel}
      </button>
    </form>
  );
}
