'use client';

import type { components } from '@v-inveztor/contracts';
import { useActionState, useId, useState } from 'react';
import { updateOrganizationMember } from './actions';

type EditableRole = components['schemas']['UpdateMemberRoleRequest']['role'];
const roleLabels = {
  admin: 'Admin',
  finance: 'Finance',
  member: 'Member',
  viewer: 'Viewer',
} satisfies Record<EditableRole, string>;

type Props = {
  organizationId: string;
  memberId: string;
  profileId: string;
  currentRole: EditableRole;
};

export function UpdateMemberRoleForm(props: Props) {
  const [editing, setEditing] = useState(false);
  return editing ? (
    <RoleEditor {...props} close={() => setEditing(false)} />
  ) : (
    <button
      type="button"
      className="identity-secondary session-revoke"
      onClick={() => setEditing(true)}
    >
      Change role
    </button>
  );
}

function RoleEditor({
  organizationId,
  memberId,
  profileId,
  currentRole,
  close,
}: Props & { close: () => void }) {
  const roleId = useId();
  const [role, setRole] = useState<string>(currentRole);
  const [state, action, pending] = useActionState(
    (_previous: Awaited<ReturnType<typeof updateOrganizationMember>>, form: FormData) =>
      updateOrganizationMember(organizationId, memberId, profileId, form),
    {},
  );

  return (
    <form action={action} className="identity-form organization-form session-revoke">
      <fieldset disabled={pending}>
        <div className="invite-role-field">
          <label htmlFor={roleId}>Role</label>
          <select
            id={roleId}
            name="role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            {Object.entries(roleLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="organization-pagination">
          <button type="submit" disabled={role === currentRole}>
            {pending ? 'Saving…' : 'Save role'}
          </button>
          <button type="button" className="identity-secondary" onClick={close}>
            {state.saved ? 'Close' : 'Cancel'}
          </button>
        </div>
      </fieldset>
      {state.saved && <p role="status">Role updated.</p>}
      {state.error && (
        <p className="identity-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
