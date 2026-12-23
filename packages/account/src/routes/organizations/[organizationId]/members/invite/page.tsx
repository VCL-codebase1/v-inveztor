import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '../../../../../features/identity/account-shell';
import { getOrganization } from '../../../../../features/organizations/queries';
import { InviteMemberForm } from '../../../../../features/organizations/invite-member-form';
import { getProfile } from '../../../../../lib/identity';
import { readSession } from '../../../../../lib/session';

export const metadata: Metadata = { title: 'Invite member | V-Inveztor' };

type Params = Promise<{ organizationId: string }>;

async function InvitationEditor({ params }: { params: Params }) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { organizationId } = await params;
  if (!z.uuid().safeParse(organizationId).success)
    return <p role="alert">Organization unavailable.</p>;

  const [{ result, status }, account] = await Promise.all([
    getOrganization(access, organizationId),
    getProfile(access),
  ]);
  if (status === 401 || account.status === 401) redirect('/sign-in?expired=1');
  if (status === 400 || status === 404) return <p role="alert">Organization unavailable.</p>;
  if (status === 403 || account.status === 403) {
    return <p role="alert">You do not have permission to invite members.</p>;
  }
  if (!result || !account.profile) {
    return (
      <>
        <p role="alert">
          {status === 429 || account.status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Organization details could not be loaded.'}
        </p>
        <form action={`/organizations/${organizationId}/members/invite`} method="get">
          <button type="submit" className="identity-secondary">
            Try again
          </button>
        </form>
      </>
    );
  }

  return (
    <>
      <h2>{result.legalName}</h2>
      <p>Only organization owners and admins can create invitations.</p>
      <InviteMemberForm
        key={`${account.profile.id}:${result.id}`}
        profileId={account.profile.id}
        organizationId={result.id}
      />
    </>
  );
}

export default function InviteMember({ params }: { params: Params }) {
  return (
    <AccountShell currentPage="organization-details" title="Invite member">
      <Link href="/organizations" prefetch={false}>
        Back to organizations
      </Link>
      <Suspense fallback={<p role="status">Loading organization…</p>}>
        <InvitationEditor params={params} />
      </Suspense>
    </AccountShell>
  );
}
