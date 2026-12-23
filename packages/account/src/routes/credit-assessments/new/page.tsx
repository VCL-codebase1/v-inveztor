import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { CreditAssessmentRequestForm } from '../../../features/credit-assessments/request-form';
import { AccountShell } from '../../../features/identity/account-shell';
import { getOrganization } from '../../../features/organizations/queries';
import { getProfile } from '../../../lib/identity';
import { readSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Request credit assessment | V-Inveztor' };

type Props = {
  searchParams: Promise<{ organizationId?: string | string[] }>;
};

async function AssessmentRequest({ searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { organizationId: query } = await searchParams;
  const organizationId = z.uuid().optional().safeParse(query);
  if (!organizationId.success) return <p role="alert">Assessment subject unavailable.</p>;
  const id = organizationId.data;

  const [account, organization] = await Promise.all([
    getProfile(access),
    id ? getOrganization(access, id) : undefined,
  ]);
  if (account.status === 401 || organization?.status === 401) redirect('/sign-in?expired=1');
  if (account.status === 403 || organization?.status === 403) {
    return (
      <p role="alert">
        You do not have permission to request a credit assessment for this subject.
      </p>
    );
  }
  if (organization?.status === 404) return <p role="alert">Assessment subject unavailable.</p>;
  if (!account.profile || (id && !organization?.result)) {
    return (
      <>
        <p role="alert">
          {account.status === 429 || organization?.status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Assessment subject could not be loaded.'}
        </p>
        <form action="/credit-assessments/new" method="get">
          {id && <input type="hidden" name="organizationId" value={id} />}
          <button type="submit" className="identity-secondary">
            Try again
          </button>
        </form>
      </>
    );
  }

  return (
    <>
      <Link href={id ? `/organizations/${id}` : '/profile'} prefetch={false}>
        {id ? 'Back to organization details' : 'Back to profile'}
      </Link>
      <p>Request an assessment for {organization?.result?.legalName ?? account.profile.email}.</p>
      <CreditAssessmentRequestForm
        key={`${account.profile.id}:${id ?? 'self'}`}
        profileId={account.profile.id}
        organizationId={id}
      />
    </>
  );
}

export default function NewCreditAssessment(props: Props) {
  return (
    <AccountShell currentPage="credit-assessment-request" title="Request credit assessment">
      <Suspense fallback={<p role="status">Loading assessment form…</p>}>
        <AssessmentRequest {...props} />
      </Suspense>
    </AccountShell>
  );
}
