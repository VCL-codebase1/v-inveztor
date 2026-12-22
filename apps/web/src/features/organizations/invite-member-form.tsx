'use client';

import type { components } from '@v-inveztor/contracts';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { inviteOrganizationMember } from './actions';

const roles = {
  admin: 'Admin',
  finance: 'Finance',
  member: 'Member',
  viewer: 'Viewer',
} satisfies Record<components['schemas']['InviteMemberRequest']['role'], string>;
const statuses = {
  pending: 'Pending',
  accepted: 'Accepted',
  expired: 'Expired',
  revoked: 'Revoked',
} satisfies Record<components['schemas']['Invitation']['status'], string>;
const expiry = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

export function InviteMemberForm({
  organizationId,
  profileId,
}: {
  organizationId: string;
  profileId: string;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [state, action, pending] = useActionState(
    (_previous: Awaited<ReturnType<typeof inviteOrganizationMember>>, form: FormData) =>
      inviteOrganizationMember(organizationId, profileId, form),
    {},
  );

  if (state.invitation) {
    const { email, status, expiresAt } = state.invitation;
    return (
      <section className="organization-details" aria-label="Invitation receipt">
        <p role="status">Invitation created.</p>
        <dl>
          <dt>Email</dt>
          <dd>{email}</dd>
          <dt>Status</dt>
          <dd>{statuses[status]}</dd>
          <dt>Expires</dt>
          <dd>
            <time dateTime={expiresAt}>{expiry.format(new Date(expiresAt))} UTC</time>
          </dd>
        </dl>
        <Link href={`/organizations/${organizationId}/members`} prefetch={false}>
          Back to team
        </Link>
      </section>
    );
  }

  return (
    <form action={action} className="identity-form organization-form">
      <fieldset disabled={pending}>
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="off"
            required
            maxLength={320}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <div className="invite-role-field">
          <label htmlFor="invite-role">Role</label>
          <select
            id="invite-role"
            name="role"
            required
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="">Select a role</option>
            {Object.entries(roles).map(([value, label]) => (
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
      <button type="submit" disabled={pending}>
        {pending ? 'Creating invitation…' : 'Create invitation'}
      </button>
    </form>
  );
}
