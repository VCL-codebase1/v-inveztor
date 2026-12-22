'use client';

import type { components } from '@v-inveztor/contracts';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { updateOrganization } from './actions';

type UpdateFields = Required<components['schemas']['UpdateOrganizationRequest']>;
const labels = {
  legalName: 'Legal name',
  tradingName: 'Trading name (optional)',
  registrationNumber: 'Registration number (optional)',
} satisfies Record<keyof UpdateFields, string>;
const fieldNames = ['legalName', 'tradingName', 'registrationNumber'] as const;

export function UpdateOrganizationForm({
  organizationId,
  profileId,
  initial,
}: {
  organizationId: string;
  profileId: string;
  initial: UpdateFields;
}) {
  const [fields, setFields] = useState(initial);
  const changedFields = fieldNames.filter(
    (field) => (fields[field] ?? '').trim() !== (initial[field] ?? '').trim(),
  );
  const [state, action, pending] = useActionState(
    (_previous: Awaited<ReturnType<typeof updateOrganization>>, form: FormData) => {
      for (const field of fieldNames) {
        if (!changedFields.includes(field)) form.delete(field);
      }
      return updateOrganization(organizationId, profileId, form);
    },
    {},
  );
  const detailsPath = `/organizations/${organizationId}`;

  if (state.saved) {
    return (
      <>
        <p role="status">Organization updated.</p>
        <Link href={detailsPath} prefetch={false}>
          Back to organization details
        </Link>
      </>
    );
  }

  return (
    <form action={action} className="identity-form organization-form">
      <fieldset disabled={pending}>
        {fieldNames.map((field) => (
          <label key={field}>
            {labels[field]}
            <input
              name={field}
              value={fields[field] ?? ''}
              onChange={(event) => setFields({ ...fields, [field]: event.target.value })}
              autoComplete={field === 'legalName' ? 'organization' : undefined}
              required={field === 'legalName'}
              minLength={field === 'legalName' ? 2 : undefined}
              maxLength={field === 'legalName' ? 200 : undefined}
            />
          </label>
        ))}
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending || changedFields.length === 0}>
        {pending ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  );
}
