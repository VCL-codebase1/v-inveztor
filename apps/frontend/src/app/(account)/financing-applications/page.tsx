import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { readSession } from '@v-inveztor/account/lib/session';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import {
  applicationStatusLabels,
  financingProductLabels,
  listFinancingApplications,
} from '@/features/financing/queries';

export const metadata: Metadata = { title: 'Financing applications | V-Inveztor' };
const listPath = '/financing-applications';
type Props = { searchParams: Promise<{ status?: string | string[]; cursor?: string | string[] }> };

async function ApplicationList({ searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');
  const { status, cursor } = await searchParams;
  if (status && (typeof status !== 'string' || !Object.hasOwn(applicationStatusLabels, status)))
    redirect(listPath);
  const filter = status || undefined;
  const firstPage = filter ? listPath + '?' + new URLSearchParams({ status: filter }) : listPath;
  if (cursor !== undefined && (typeof cursor !== 'string' || !cursor)) redirect(firstPage);

  const { result, status: responseStatus } = await listFinancingApplications(access, {
    status: filter,
    cursor,
  });
  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403)
    return <p role="alert">You do not have permission to view financing applications.</p>;
  if (!result)
    return (
      <>
        <p role="alert">
          {responseStatus === 400 && cursor
            ? 'This page of financing applications is unavailable.'
            : responseStatus === 429
              ? 'Too many requests. Wait a moment and try again.'
              : 'Financing applications could not be loaded.'}
        </p>
        <Link href={firstPage} prefetch={false}>
          Back to first page
        </Link>
      </>
    );

  const { applications, page } = result;
  const next = page.hasMore ? page.nextCursor : null;
  return (
    <>
      <form method="get" action={listPath} className="identity-form organization-form">
        <label>
          Application status
          <select name="status" defaultValue={filter ?? ''}>
            <option value="">All statuses</option>
            {Object.entries(applicationStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Apply filter</button>
      </form>
      {applications.length === 0 ? (
        <p>
          {filter
            ? 'No financing applications match this status.'
            : 'No financing applications to display.'}
        </p>
      ) : (
        <ul className="organization-list">
          {applications.map((application) => (
            <li key={application.id}>
              <h2>
                <Link href={`${listPath}/${application.id}`} prefetch={false}>
                  {financingProductLabels[application.productType]}
                </Link>
              </h2>
              <p>{applicationStatusLabels[application.status]}</p>
              <p>
                Requested amount {application.currency} {application.requestedAmount}
              </p>
              {application.approvedAmount != null && (
                <p>
                  Approved amount {application.currency} {application.approvedAmount}
                </p>
              )}
              <p>
                Application ID <code>{application.id}</code>
              </p>
              <p>
                Organization ID <code>{application.organizationId}</code>
              </p>
              <p>
                Created{' '}
                <time dateTime={application.createdAt}>{application.createdAt.slice(0, 10)}</time>
              </p>
            </li>
          ))}
        </ul>
      )}
      {(cursor || next) && (
        <nav className="organization-pagination" aria-label="Financing application pages">
          {cursor && (
            <Link href={firstPage} prefetch={false}>
              First page
            </Link>
          )}
          {next && (
            <Link
              href={{ pathname: listPath, query: { status: filter, cursor: next } }}
              prefetch={false}
            >
              Next page
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function FinancingApplicationsPage(props: Props) {
  return (
    <AccountShell currentPage="financing-applications" title="Financing applications">
      <Suspense fallback={<p role="status">Loading financing applications…</p>}>
        <ApplicationList {...props} />
      </Suspense>
    </AccountShell>
  );
}
