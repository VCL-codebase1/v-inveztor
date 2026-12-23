import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '../../../features/identity/account-shell';
import { getOrganization } from '../../../features/organizations/queries';
import { VerificationSubmissionForm } from '../../../features/verification/submission-form';
import { getProfile } from '../../../lib/identity';
import { readSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Submit verification | V-Inveztor' };

type Props = {
  searchParams: Promise<{ organizationId?: string | string[] }>;
};

async function SubmissionPage({ searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { organizationId: query } = await searchParams;
  const organizationId = z.uuid().optional().safeParse(query);
  if (!organizationId.success) return <p role="alert">Verification subject unavailable.</p>;
  const id = organizationId.data;

  const [account, organization] = await Promise.all([
    getProfile(access),
    id ? getOrganization(access, id) : undefined,
  ]);
  if (account.status === 401 || organization?.status === 401) redirect('/sign-in?expired=1');
  if (account.status === 403 || organization?.status === 403) {
    return <p role="alert">You do not have permission to submit verification for this subject.</p>;
  }
  if (organization?.status === 404) return <p role="alert">Verification subject unavailable.</p>;
  if (!account.profile || (id && !organization?.result)) {
    const retryPath = id ? `/verification/new?organizationId=${id}` : '/verification/new';
    return (
      <>
        <p role="alert">
          {account.status === 429 || organization?.status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Verification subject could not be loaded.'}
        </p>
        <a href={retryPath}>Try again</a>
      </>
    );
  }

  return (
    <>
      <Link href={id ? `/organizations/${id}` : '/profile'} prefetch={false}>
        {id ? 'Back to organization details' : 'Back to profile'}
      </Link>
      <p>Verify {organization?.result?.legalName ?? account.profile.email}</p>
      <VerificationSubmissionForm
        key={`${account.profile.id}:${id ?? 'self'}`}
        profileId={account.profile.id}
        organizationId={id}
      />
    </>
  );
}

export default function NewVerification(props: Props) {
  return (
    <AccountShell currentPage="submit-verification" title="Submit verification">
      <Suspense fallback={<p role="status">Loading verification…</p>}>
        <SubmissionPage {...props} />
      </Suspense>
    </AccountShell>
  );
}
