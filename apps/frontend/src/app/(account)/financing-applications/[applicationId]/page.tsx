import { AccountShell } from '@v-inveztor/account/features/identity/account-shell';
import { readSession } from '@v-inveztor/account/lib/session';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import {
  applicationStatusLabels,
  financingProductLabels,
  getFinancingApplication,
} from '@/features/financing/queries';

export const metadata: Metadata = { title: 'Financing application details | V-Inveztor' };
type Props = { params: Promise<{ applicationId: string }> };

async function ApplicationDetails({ params }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { applicationId } = await params;
  if (!z.uuid().safeParse(applicationId).success)
    return <p role="alert">This financing application link is invalid.</p>;

  const { application, status } = await getFinancingApplication(access, applicationId);
  if (status === 401) redirect('/sign-in?expired=1');
  if (!application)
    return (
      <p role="alert">
        {status === 404
          ? 'Financing application unavailable.'
          : status === 403
            ? 'You do not have permission to view this financing application.'
            : status === 400
              ? 'This financing application link is invalid.'
              : status === 429
                ? 'Too many requests. Wait a moment and try again.'
                : 'Financing application could not be loaded.'}
      </p>
    );

  return (
    <section aria-labelledby="financing-product">
      <h2 id="financing-product">{financingProductLabels[application.productType]}</h2>
      <dl className="organization-details">
        <div>
          <dt>Status</dt>
          <dd>{applicationStatusLabels[application.status]}</dd>
        </div>
        <div>
          <dt>Application ID</dt>
          <dd>
            <code>{application.id}</code>
          </dd>
        </div>
        <div>
          <dt>Organization ID</dt>
          <dd>
            <code>{application.organizationId}</code>
          </dd>
        </div>
        {application.sourceResourceId && (
          <div>
            <dt>Source record ID</dt>
            <dd>
              <code>{application.sourceResourceId}</code>
            </dd>
          </div>
        )}
        <div>
          <dt>Requested amount</dt>
          <dd>
            {application.currency} {application.requestedAmount}
          </dd>
        </div>
        {application.approvedAmount != null && (
          <div>
            <dt>Approved amount</dt>
            <dd>
              {application.currency} {application.approvedAmount}
            </dd>
          </div>
        )}
        {application.tenorDays != null && (
          <div>
            <dt>Tenor</dt>
            <dd>
              {application.tenorDays} {application.tenorDays === 1 ? 'day' : 'days'}
            </dd>
          </div>
        )}
        <div>
          <dt>Created</dt>
          <dd>
            <time dateTime={application.createdAt}>{application.createdAt.slice(0, 10)}</time>
          </dd>
        </div>
        <div>
          <dt>Last updated</dt>
          <dd>
            <time dateTime={application.updatedAt}>{application.updatedAt.slice(0, 10)}</time>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export default function FinancingApplicationPage(props: Props) {
  return (
    <AccountShell currentPage="financing-applications" title="Financing application details">
      <Link href="/financing-applications" prefetch={false}>
        Back to financing applications
      </Link>
      <Suspense fallback={<p role="status">Loading financing application…</p>}>
        <ApplicationDetails {...props} />
      </Suspense>
    </AccountShell>
  );
}
