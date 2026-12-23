import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '../../../features/identity/account-shell';
import {
  organizationStatusLabels,
  organizationTypeLabels,
} from '../../../features/organizations/organization-labels';
import { getOrganization } from '../../../features/organizations/queries';
import { readSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Organization details | V-Inveztor' };

type Params = Promise<{ organizationId: string }>;

async function OrganizationDetails({ params }: { params: Params }) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { organizationId } = await params;
  if (!z.uuid().safeParse(organizationId).success) {
    return <p role="alert">Organization unavailable.</p>;
  }

  const { result, status } = await getOrganization(access, organizationId);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 400 || status === 404) return <p role="alert">Organization unavailable.</p>;
  if (status === 403)
    return <p role="alert">You do not have permission to view this organization.</p>;
  if (!result) {
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Organization details could not be loaded.'}
        </p>
        <a href={`/organizations/${organizationId}`}>Try again</a>
      </>
    );
  }

  return (
    <section className="organization-details" aria-labelledby="organization-name">
      <h2 id="organization-name">{result.legalName}</h2>
      <dl>
        <dt>Type</dt>
        <dd>{organizationTypeLabels[result.type]}</dd>
        <dt>Status</dt>
        <dd>{organizationStatusLabels[result.status]}</dd>
        {result.tradingName && (
          <>
            <dt>Trading name</dt>
            <dd>{result.tradingName}</dd>
          </>
        )}
        {result.registrationNumber && (
          <>
            <dt>Registration number</dt>
            <dd>{result.registrationNumber}</dd>
          </>
        )}
      </dl>
      <nav className="organization-pagination" aria-label="Organization">
        <Link href={`/organizations/${result.id}/edit`} prefetch={false}>
          Edit organization
        </Link>
        <Link href={`/organizations/${result.id}/members`} prefetch={false}>
          View team
        </Link>
        <Link
          href={{ pathname: '/verification/new', query: { organizationId: result.id } }}
          prefetch={false}
        >
          Submit organization verification
        </Link>
        <Link
          href={{ pathname: '/credit-assessments/new', query: { organizationId: result.id } }}
          prefetch={false}
        >
          Request organization credit assessment
        </Link>
      </nav>
    </section>
  );
}

export default function Organization({ params }: { params: Params }) {
  return (
    <AccountShell currentPage="organization-details" title="Organization details">
      <Link href="/organizations" prefetch={false}>
        Back to organizations
      </Link>
      <Suspense fallback={<p role="status">Loading organization…</p>}>
        <OrganizationDetails params={params} />
      </Suspense>
    </AccountShell>
  );
}
