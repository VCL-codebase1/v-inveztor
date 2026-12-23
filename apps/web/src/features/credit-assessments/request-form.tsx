'use client';

import type { components } from '@v-inveztor/contracts';
import { useState, useTransition, type SubmitEvent } from 'react';
import { createCreditAssessment } from './actions';

const purposes = {
  invoice_financing: 'Invoice financing',
  purchase_order_financing: 'Purchase order financing',
  rent_financing: 'Rent financing',
  salary_financing: 'Salary financing',
} satisfies Record<components['schemas']['CreditAssessmentRequest']['purpose'], string>;

const statuses = {
  queued: 'Queued',
  in_progress: 'In progress',
  completed: 'Completed',
  failed: 'Failed',
} satisfies Record<components['schemas']['CreditAssessment']['status'], string>;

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
        <p role="status">Assessment status: {statuses[status]}.</p>
        <dl>
          <dt>Financing purpose</dt>
          <dd>{purposes[purpose]}</dd>
          <dt>Assessment reference</dt>
          <dd>{id}</dd>
        </dl>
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
            {Object.entries(purposes).map(([value, label]) => (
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
