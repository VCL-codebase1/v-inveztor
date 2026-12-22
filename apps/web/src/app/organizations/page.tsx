import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AccountShell } from '../../features/identity/account-shell';
import {
  organizationStatusLabels,
  organizationTypeLabels,
} from '../../features/organizations/organization-labels';
import { listOrganizations } from '../../features/organizations/queries';
import { readSession } from '../../lib/session';

export const metadata: Metadata = { title: 'Organizations | V-Inveztor' };

type SearchParams = Promise<{ cursor?: string | string[] }>;
const path = '/organizations';

async function OrganizationDirectory({ searchParams }: { searchParams: SearchParams }) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { cursor } = await searchParams;
  if (cursor !== undefined && (typeof cursor !== 'string' || cursor.length === 0)) redirect(path);

  const { result, status } = await listOrganizations(access, cursor);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return <p role="alert">You do not have permission to view organizations.</p>;

  if (!result) {
    const invalidPage = status === 400 && Boolean(cursor);
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Your organizations could not be loaded.'}
        </p>
        <a href={cursor && !invalidPage ? path + '?' + new URLSearchParams({ cursor }) : path}>
          {invalidPage ? 'Back to first page' : 'Try again'}
        </a>
      </>
    );
  }

  const { organizations, page } = result;
  return (
    <>
      <Link href="/organizations/new" prefetch={false}>
        Create organization
      </Link>
      {organizations.length === 0 ? (
        <p>
          {cursor ? 'No organizations on this page.' : 'You do not have any organizations yet.'}
        </p>
      ) : (
        <ul className="organization-list">
          {organizations.map((organization) => (
            <li key={organization.id}>
              <h2>
                <Link href={`/organizations/${organization.id}`} prefetch={false}>
                  {organization.legalName}
                </Link>
              </h2>
              <p>
                {organizationTypeLabels[organization.type]} ·{' '}
                {organizationStatusLabels[organization.status]}
              </p>
              {organization.tradingName && <p>Trading name: {organization.tradingName}</p>}
              {organization.registrationNumber && (
                <p>Registration number: {organization.registrationNumber}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {(cursor || (page.hasMore && page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Organization pages">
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

export default function Organizations({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AccountShell currentPage="organizations" title="Organizations">
      <Suspense fallback={<p role="status">Loading organizations…</p>}>
        <OrganizationDirectory searchParams={searchParams} />
      </Suspense>
    </AccountShell>
  );
}
