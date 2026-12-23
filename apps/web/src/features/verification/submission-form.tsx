'use client';

import type { components } from '@v-inveztor/contracts';
import { useActionState, useState } from 'react';
import { submitVerification } from './actions';

const verificationTypes = {
  identity: 'Identity',
  business: 'Business',
  address: 'Address',
  bank_account: 'Bank account',
} satisfies Record<
  components['schemas']['VerificationSubmissionRequest']['verificationType'],
  string
>;

const statuses = {
  submitted: 'Submitted',
  under_review: 'Under review',
  approved: 'Approved',
  rejected: 'Rejected',
  more_information_required: 'More information required',
} satisfies Record<components['schemas']['VerificationSubmission']['status'], string>;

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
        <p role="status">Verification status: {statuses[state.submission.status]}.</p>
        <dl>
          <dt>Submission reference</dt>
          <dd>{state.submission.id}</dd>
        </dl>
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
            {Object.entries(verificationTypes).map(([value, label]) => (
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
