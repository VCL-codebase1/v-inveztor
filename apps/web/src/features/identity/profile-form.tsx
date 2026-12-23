'use client';

import type { components } from '@v-inveztor/contracts';
import { useActionState, useState } from 'react';
import { saveProfile } from './actions';

type User = components['schemas']['User'];
type EditableProfile = Pick<User, 'firstName' | 'lastName' | 'phoneNumber'>;
type Profile = EditableProfile & Pick<User, 'id' | 'email'>;
const editableFields = ['firstName', 'lastName', 'phoneNumber'] as const;

export function ProfileForm({ profile }: { profile: Profile }) {
  const [details, setDetails] = useState({
    firstName: profile.firstName,
    lastName: profile.lastName,
    phoneNumber: profile.phoneNumber ?? '',
  });

  const [state, action, pending] = useActionState(
    async (previous: { error?: string; saved?: EditableProfile }, form: FormData) => {
      const baseline = previous.saved ?? profile;
      for (const field of editableFields) {
        if (details[field].trim() === (baseline[field] ?? '')) form.delete(field);
      }
      const result = await saveProfile(form);
      if (result.saved) {
        setDetails({
          firstName: result.saved.firstName,
          lastName: result.saved.lastName,
          phoneNumber: result.saved.phoneNumber ?? '',
        });
        return result;
      }
      return { ...result, saved: previous.saved };
    },
    {},
  );

  const baseline = state.saved ?? profile;
  const dirty = editableFields.some((field) => details[field].trim() !== (baseline[field] ?? ''));

  return (
    <form action={action} className="identity-form profile-form">
      <input type="hidden" name="profileId" value={profile.id} />
      <fieldset disabled={pending}>
        <div className="profile-names">
          <label>
            First name
            <input
              name="firstName"
              autoComplete="given-name"
              value={details.firstName}
              onChange={(event) => setDetails({ ...details, firstName: event.target.value })}
              required
            />
          </label>
          <label>
            Last name
            <input
              name="lastName"
              autoComplete="family-name"
              value={details.lastName}
              onChange={(event) => setDetails({ ...details, lastName: event.target.value })}
              required
            />
          </label>
        </div>
        <label>
          Email
          <input type="email" value={profile.email} readOnly />
        </label>
        <label>
          Phone number (optional)
          <input
            type="tel"
            name="phoneNumber"
            autoComplete="tel"
            value={details.phoneNumber}
            onChange={(event) => setDetails({ ...details, phoneNumber: event.target.value })}
          />
        </label>
      </fieldset>
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
      {state.saved && !state.error && !dirty && !pending && <p role="status">Profile updated.</p>}
      <button type="submit" disabled={pending || !dirty}>
        {pending ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  );
}
