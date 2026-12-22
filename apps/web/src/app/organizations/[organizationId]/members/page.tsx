import type { components } from '@v-inveztor/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '../../../../features/identity/account-shell';
import { listOrganizationMembers } from '../../../../features/organizations/queries';
import { UpdateMemberRoleForm } from '../../../../features/organizations/update-member-role-form';
import { getProfile } from '../../../../lib/identity';
import { readSession } from '../../../../lib/session';

type Member = components['schemas']['OrganizationMember'];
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

export const metadata: Metadata = { title: 'Team | V-Inveztor' };

type Props = {
  params: Promise<{ organizationId: string }>;
  searchParams: Promise<{ cursor?: string | string[] }>;
};

async function Members({ params, searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { organizationId } = await params;
  if (!z.uuid().safeParse(organizationId).success) {
    return <p role="alert">Organization unavailable.</p>;
  }

  const detailsPath = `/organizations/${organizationId}`;
  const path = `${detailsPath}/members`;
  const { cursor } = await searchParams;
  if (cursor !== undefined && (typeof cursor !== 'string' || cursor.length === 0)) redirect(path);

  const [{ result, status }, account] = await Promise.all([
    listOrganizationMembers(access, organizationId, cursor),
    getProfile(access),
  ]);
  if (status === 401 || account.status === 401) redirect('/sign-in?expired=1');
  if (status === 404) return <p role="alert">Organization unavailable.</p>;
  if (status === 403) return <p role="alert">You do not have permission to view this team.</p>;

  if (!result) {
    const invalidPage = status === 400 && Boolean(cursor);
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Team members could not be loaded.'}
        </p>
        <a href={cursor && !invalidPage ? path + '?' + new URLSearchParams({ cursor }) : path}>
          {invalidPage ? 'Back to first page' : 'Try again'}
        </a>
      </>
    );
  }

  const { members, page } = result;
  return (
    <>
      <nav className="organization-pagination" aria-label="Team actions">
        <Link href={`${path}/invite`} prefetch={false}>
          Invite member
        </Link>
        <Link href={detailsPath} prefetch={false}>
          Back to organization details
        </Link>
      </nav>
      {!account.profile && members.some((member) => member.role !== 'owner') && (
        <p role="status">Role editing is unavailable. Reload Team to try again.</p>
      )}
      {members.length === 0 ? (
        <p>{cursor ? 'No members on this page.' : 'No team members to display.'}</p>
      ) : (
        <ul className="organization-list">
          {members.map((member) => (
            <li key={member.id}>
              <h2>{member.email ?? 'Email unavailable'}</h2>
              <p>
                {roles[member.role]} · {statuses[member.status]}
              </p>
              {account.profile && member.role !== 'owner' && (
                <UpdateMemberRoleForm
                  key={account.profile.id}
                  organizationId={organizationId}
                  memberId={member.id}
                  profileId={account.profile.id}
                  currentRole={member.role}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {(cursor || (page.hasMore && page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Team pages">
          {cursor && (
            <Link href={path} prefetch={false}>
              First page
            </Link>
          )}
          {page.hasMore && page.nextCursor && (
            <Link href={{ pathname: path, query: { cursor: page.nextCursor } }} prefetch={false}>
              Next page
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function OrganizationTeam(props: Props) {
  return (
    <AccountShell currentPage="organization-details" title="Team">
      <Suspense fallback={<p role="status">Loading team…</p>}>
        <Members {...props} />
      </Suspense>
    </AccountShell>
  );
}
