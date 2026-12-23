import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AccountShell } from '../../features/identity/account-shell';
import { listCreditAssessments } from '../../features/credit-assessments/queries';
import {
  creditAssessmentStatusLabels,
  creditAssessmentPurposeLabels,
} from '../../features/credit-assessments/labels';
import { readSession } from '../../lib/session';

export const metadata: Metadata = { title: 'Credit assessments | V-Inveztor' };

type Props = { searchParams: Promise<{ cursor?: string | string[] }> };
const path = '/credit-assessments';
const assessmentDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

async function AssessmentHistory({ searchParams }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { cursor } = await searchParams;
  if (cursor !== undefined && (typeof cursor !== 'string' || cursor.length === 0)) redirect(path);

  const { result, status } = await listCreditAssessments(access, cursor);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) {
    return <p role="alert">You do not have permission to view credit assessments.</p>;
  }
  if (!result) {
    const invalidPage = status === 400 && Boolean(cursor);
    return (
      <>
        <p role="alert">
          {invalidPage
            ? 'This page of assessments is unavailable.'
            : status === 429
              ? 'Too many requests. Wait a moment and try again.'
              : 'Credit assessments could not be loaded.'}
        </p>
        <a href={cursor && !invalidPage ? path + '?' + new URLSearchParams({ cursor }) : path}>
          {invalidPage ? 'Back to first page' : 'Try again'}
        </a>
      </>
    );
  }

  const { assessments, page } = result;
  return (
    <>
      {assessments.length === 0 ? (
        <p>{cursor ? 'No assessments on this page.' : 'You have no credit assessments yet.'}</p>
      ) : (
        <ul className="organization-list">
          {assessments.map((assessment) => (
            <li key={assessment.id}>
              <h2>
                <Link
                  href={`/credit-assessments/${assessment.id}`}
                  prefetch={false}
                  aria-describedby={`assessment-${assessment.id}`}
                >
                  {creditAssessmentPurposeLabels[assessment.purpose]}
                </Link>
              </h2>
              <p>
                {assessment.subjectType === 'user' ? 'Personal' : 'Organization'} ·{' '}
                {creditAssessmentStatusLabels[assessment.status]}
              </p>
              <p>
                Requested{' '}
                <time dateTime={assessment.createdAt}>
                  {assessmentDate.format(new Date(assessment.createdAt))}
                </time>
              </p>
              <p id={`assessment-${assessment.id}`}>Assessment reference: {assessment.id}</p>
              {assessment.subjectType === 'organization' && (
                <p>Organization reference: {assessment.subjectId}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {(cursor || (page.hasMore && page.nextCursor)) && (
        <nav className="organization-pagination" aria-label="Credit assessment pages">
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

export default function CreditAssessments({ searchParams }: Props) {
  return (
    <AccountShell currentPage="credit-assessments" title="Credit assessments">
      <Suspense fallback={<p role="status">Loading credit assessments…</p>}>
        <AssessmentHistory searchParams={searchParams} />
      </Suspense>
    </AccountShell>
  );
}
