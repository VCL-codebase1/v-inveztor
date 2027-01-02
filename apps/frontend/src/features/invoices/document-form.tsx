'use client';

import { useActionState } from 'react';
import { attachmentTypes } from './document-types';

type Feedback = { error?: string; success?: string };

export function ExistingDocumentForm({
  action,
}: {
  action: (previous: Feedback, form: FormData) => Promise<Feedback>;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="identity-form organization-form">
      <fieldset disabled={pending}>
        <legend>Attach an existing document</legend>
        <label>
          Document ID
          <input name="documentId" required maxLength={36} autoComplete="off" />
        </label>
        <label>
          Document type
          <select name="documentType" required defaultValue="">
            <option value="" disabled>
              Select a type
            </option>
            {Object.entries(attachmentTypes).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && <p role="status">{state.success}</p>}
      <button type="submit" disabled={pending}>
        {pending ? 'Attaching…' : 'Attach document'}
      </button>
    </form>
  );
}
