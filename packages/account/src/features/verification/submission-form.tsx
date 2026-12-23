'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { submitVerification } from './actions';

import { verificationStatusLabels, verificationTypeLabels } from './verification-labels';

export function VerificationSubmissionForm({
  profileId,
  organizationId,
}: {
  profileId: string;
  organizationId?: string;
}) {
  const [verificationType, setVerificationType] = useState('');
  const [documentIds, setDocumentIds] = useState('');
  const [notes, setNotes] = useState('');
  const [state, action, pending] = useActionState(
    (_previous: Awaited<ReturnType<typeof submitVerification>>, form: FormData) =>
      submitVerification(profileId, organizationId, form),
    {},
  );

  if (state.submission) {
    return (
      <section className="organization-details" aria-label="Verification receipt">
        <p role="status">
          Verification status: {verificationStatusLabels[state.submission.status]}.
        </p>
        <dl>
          <dt>Submission reference</dt>
          <dd>{state.submission.id}</dd>
        </dl>
        <nav className="organization-pagination" aria-label="Verification receipt links">
          <Link href={`/verification/${state.submission.id}`} prefetch={false}>
            View submission details
          </Link>
          <Link href="/verification" prefetch={false}>
            View verification submissions
          </Link>
        </nav>
      </section>
    );
  }

  return (
    <form action={action} className="identity-form organization-form">
      <fieldset disabled={pending || state.unconfirmed}>
        <div>
          <label htmlFor="verification-type">Verification type</label>
          <select
            id="verification-type"
            name="verificationType"
            value={verificationType}
            onChange={(event) => setVerificationType(event.target.value)}
            required
          >
            <option value="">Select a verification type</option>
            {Object.entries(verificationTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="verification-documents">Document IDs</label>
          <p id="verification-documents-help">Enter one available document ID per line.</p>
          <textarea
            id="verification-documents"
            name="documentIds"
            aria-describedby="verification-documents-help"
            value={documentIds}
            onChange={(event) => setDocumentIds(event.target.value)}
            rows={3}
            spellCheck={false}
            required
          />
        </div>
        <div>
          <label htmlFor="verification-notes">Notes (optional)</label>
          <textarea
            id="verification-notes"
            name="notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            maxLength={2000}
          />
        </div>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending || state.unconfirmed}>
        {pending ? 'Submitting…' : 'Submit verification'}
      </button>
    </form>
  );
}
