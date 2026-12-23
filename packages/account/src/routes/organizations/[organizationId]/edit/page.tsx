import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '../../../../features/identity/account-shell';
import { getOrganization } from '../../../../features/organizations/queries';
import { UpdateOrganizationForm } from '../../../../features/organizations/update-organization-form';
import { getProfile } from '../../../../lib/identity';
import { readSession } from '../../../../lib/session';

export const metadata: Metadata = { title: 'Edit organization | V-Inveztor' };

type Params = Promise<{ organizationId: string }>;

async function OrganizationEditor({ params }: { params: Params }) {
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
    return <p role="alert">You do not have permission to edit this organization.</p>;
  }
  if (!result || !account.profile) {
    return (
      <>
        <p role="alert">
          {status === 429 || account.status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Organization details could not be loaded.'}
        </p>
        <form action={`/organizations/${organizationId}/edit`} method="get">
          <button type="submit" className="identity-secondary">
            Try again
          </button>
        </form>
      </>
    );
  }

  return (
    <>
      <p>Only organization owners and admins can save changes.</p>
      <UpdateOrganizationForm
        key={`${account.profile.id}:${result.id}`}
        profileId={account.profile.id}
        organizationId={result.id}
        initial={{
          legalName: result.legalName,
          tradingName: result.tradingName ?? null,
          registrationNumber: result.registrationNumber ?? null,
        }}
      />
    </>
  );
}

export default function EditOrganization({ params }: { params: Params }) {
  return (
    <AccountShell currentPage="organization-details" title="Edit organization">
      <Link href="/organizations" prefetch={false}>
        Back to organizations
      </Link>
      <Suspense fallback={<p role="status">Loading organization…</p>}>
        <OrganizationEditor params={params} />
      </Suspense>
    </AccountShell>
  );
}
