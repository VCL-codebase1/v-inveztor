'use client';

import Link from 'next/link';
import { useState, useTransition, type SubmitEvent } from 'react';
import { createCreditAssessment } from './actions';

import { creditAssessmentPurposeLabels, creditAssessmentStatusLabels } from './labels';

export function CreditAssessmentRequestForm({
  profileId,
  organizationId,
}: {
  profileId: string;
  organizationId?: string;
}) {
  const [state, setState] = useState<Awaited<ReturnType<typeof createCreditAssessment>>>({});
  const [pending, startTransition] = useTransition();

  function request(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || state.unconfirmed) return;
    const form = new FormData(event.currentTarget);
    setState({});
    startTransition(async () => {
      setState(await createCreditAssessment(profileId, organizationId, form));
    });
  }

  if (state.assessment) {
    const { id, purpose, status } = state.assessment;
    return (
      <section className="organization-details" aria-label="Credit assessment receipt">
        <p role="status">Assessment status: {creditAssessmentStatusLabels[status]}.</p>
        <dl>
          <dt>Financing purpose</dt>
          <dd>{creditAssessmentPurposeLabels[purpose]}</dd>
          <dt>Assessment reference</dt>
          <dd>{id}</dd>
        </dl>
        <Link href={`/credit-assessments/${id}`} prefetch={false}>
          View assessment details
        </Link>
      </section>
    );
  }

  const disabled = pending || state.unconfirmed;
  return (
    <form onSubmit={request} className="identity-form organization-form">
      <fieldset disabled={disabled}>
        <div>
          <label htmlFor="assessment-purpose">Financing purpose</label>
          <select id="assessment-purpose" name="purpose" defaultValue="" required>
            <option value="">Select a purpose</option>
            {Object.entries(creditAssessmentPurposeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={disabled}>
        {pending ? 'Requesting…' : 'Request assessment'}
      </button>
    </form>
  );
}
