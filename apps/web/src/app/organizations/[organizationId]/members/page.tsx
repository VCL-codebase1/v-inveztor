import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '../../../../features/identity/account-shell';
import { listOrganizationMembers } from '../../../../features/organizations/queries';
import { TeamMemberList } from '../../../../features/organizations/team-member-list';
import { getProfile } from '../../../../lib/identity';
import { readSession } from '../../../../lib/session';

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
        <p role="status">Member management is unavailable. Reload Team to try again.</p>
      )}
      <TeamMemberList
        key={account.profile?.id}
        organizationId={organizationId}
        profileId={account.profile?.id}
        members={members.map(({ id, email, role, status }) => ({ id, email, role, status }))}
        paginated={Boolean(cursor)}
      />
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
