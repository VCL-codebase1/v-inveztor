'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { createOrganization } from './actions';
import { organizationStatusLabels, organizationTypeLabels } from './organization-labels';

export function CreateOrganizationForm({ profileId }: { profileId: string }) {
  const [fields, setFields] = useState({
    legalName: '',
    type: '',
    tradingName: '',
    registrationNumber: '',
  });
  const [state, action, pending] = useActionState(
    (_previous: Awaited<ReturnType<typeof createOrganization>>, form: FormData) =>
      createOrganization(form),
    {},
  );

  if (state.organization) {
    return (
      <>
        <p role="status">Organization created.</p>
        <dl>
          <dt>Legal name</dt>
          <dd>{state.organization.legalName}</dd>
          <dt>Status</dt>
          <dd>{organizationStatusLabels[state.organization.status]}</dd>
        </dl>
        <Link href="/organizations" prefetch={false}>
          Back to organizations
        </Link>
      </>
    );
  }

  return (
    <form action={action} className="identity-form organization-form">
      <input type="hidden" name="profileId" value={profileId} />
      <fieldset disabled={pending}>
        <label>
          Legal name
          <input
            name="legalName"
            value={fields.legalName}
            onChange={(event) => setFields({ ...fields, legalName: event.target.value })}
            autoComplete="organization"
            required
            minLength={2}
            maxLength={200}
          />
        </label>
        <label>
          Organization type
          <select
            name="type"
            value={fields.type}
            onChange={(event) => setFields({ ...fields, type: event.target.value })}
            required
          >
            <option value="">Select a type</option>
            {Object.entries(organizationTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Trading name (optional)
          <input
            name="tradingName"
            value={fields.tradingName}
            onChange={(event) => setFields({ ...fields, tradingName: event.target.value })}
            maxLength={200}
          />
        </label>
        <label>
          Registration number (optional)
          <input
            name="registrationNumber"
            value={fields.registrationNumber}
            onChange={(event) => setFields({ ...fields, registrationNumber: event.target.value })}
            maxLength={100}
          />
        </label>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Creating organization…' : 'Create organization'}
      </button>
    </form>
  );
}
