'use client';

import type { components } from '@v-inveztor/contracts';
import { useId, useRef, useState, useTransition } from 'react';
import { removeOrganizationMember } from './actions';
import { UpdateMemberRoleForm } from './update-member-role-form';

type Member = components['schemas']['OrganizationMember'];
type MemberRow = Pick<Member, 'id' | 'email' | 'role' | 'status'>;

const roles = {
  owner: 'Owner',
  admin: 'Admin',
  finance: 'Finance',
  member: 'Member',
  viewer: 'Viewer',
} satisfies Record<Member['role'], string>;
const statuses = {
  invited: 'Invited',
  active: 'Active',
  suspended: 'Suspended',
} satisfies Record<Member['status'], string>;

export function TeamMemberList({
  organizationId,
  profileId,
  members,
  paginated,
}: {
  organizationId: string;
  profileId?: string;
  members: MemberRow[];
  paginated: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const notice = useRef<HTMLParagraphElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [selected, setSelected] = useState<MemberRow>();
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();

  function confirmRemoval(member: MemberRow) {
    setSelected(member);
    setMessage('');
    dialog.current?.showModal();
  }

  function removeSelected() {
    if (!selected || !profileId || pending) return;

    startTransition(async () => {
      const { error } = await removeOrganizationMember(organizationId, selected.id, profileId);
      dialog.current?.close();
      setMessage(error ?? 'Member removed.');
      notice.current?.focus();
    });
  }

  return (
    <>
      <p ref={notice} role="status" className="session-notice" tabIndex={-1}>
        {message}
      </p>
      {members.length === 0 ? (
        <p>{paginated ? 'No members on this page.' : 'No team members to display.'}</p>
      ) : (
        <ul className="organization-list">
          {members.map((member) => (
            <li key={member.id}>
              <h2>{member.email ?? 'Email unavailable'}</h2>
              <p>
                {roles[member.role]} · {statuses[member.status]}
              </p>
              {profileId && member.role !== 'owner' && (
                <>
                  <UpdateMemberRoleForm
                    organizationId={organizationId}
                    memberId={member.id}
                    profileId={profileId}
                    currentRole={member.role}
                  />
                  <button
                    type="button"
                    className="identity-secondary session-revoke"
                    aria-label={member.email ? `Remove member ${member.email}` : undefined}
                    onClick={() => confirmRemoval(member)}
                  >
                    Remove member
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <dialog
        ref={dialog}
        className="session-confirm"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <h2 id={titleId}>Remove this member?</h2>
        <p id={descriptionId}>
          {selected && (
            <>
              {selected.email ?? 'Email unavailable'} · {roles[selected.role]} ·{' '}
              {statuses[selected.status]}. This membership will be removed from the organization.
            </>
          )}
        </p>
        <form action={removeSelected} className="session-confirm-actions">
          <button
            type="button"
            className="identity-secondary"
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" disabled={pending}>
            {pending ? 'Removing…' : 'Confirm removal'}
          </button>
        </form>
      </dialog>
    </>
  );
}
