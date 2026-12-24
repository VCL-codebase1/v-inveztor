import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AccountShell } from '../../../features/identity/account-shell';
import { CreateOrganizationForm } from '../../../features/organizations/create-organization-form';
import { getProfile } from '../../../lib/identity';
import { readSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Create organization | V-Inveztor' };

async function OrganizationCreation() {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403)
    return <p role="alert">You do not have permission to create an organization.</p>;
  if (!profile) {
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Your account could not be loaded.'}
        </p>
        <form action="/organizations/new" method="get">
          <button type="submit" className="identity-secondary">
            Try again
          </button>
        </form>
      </>
    );
  }
  return <CreateOrganizationForm key={profile.id} profileId={profile.id} />;
}

export default function NewOrganization() {
  return (
    <AccountShell currentPage="create-organization" title="Create organization">
      <Suspense fallback={<p role="status">Loading your account…</p>}>
        <OrganizationCreation />
      </Suspense>
    </AccountShell>
  );
}
