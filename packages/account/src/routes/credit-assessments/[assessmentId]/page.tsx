import type { components } from '@v-inveztor/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { AccountShell } from '../../../features/identity/account-shell';
import { getCreditAssessment } from '../../../features/credit-assessments/queries';
import {
  creditAssessmentStatusLabels,
  creditAssessmentPurposeLabels,
} from '../../../features/credit-assessments/labels';
import { readSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Credit assessment details | V-Inveztor' };

type Props = { params: Promise<{ assessmentId: string }> };
const outcomeLabels = {
  eligible: 'Eligible',
  ineligible: 'Ineligible',
  manual_review: 'Manual review',
} satisfies Record<NonNullable<components['schemas']['CreditAssessment']['outcome']>, string>;
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

async function AssessmentDetails({ params }: Props) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');

  const { assessmentId } = await params;
  if (!z.uuid().safeParse(assessmentId).success) {
    return <p role="alert">Credit assessment unavailable.</p>;
  }

  const { result, status } = await getCreditAssessment(access, assessmentId);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 400 || status === 404) return <p role="alert">Credit assessment unavailable.</p>;
  if (status === 403) {
    return <p role="alert">You do not have permission to view credit assessments.</p>;
  }
  if (!result) {
    return (
      <>
        <p role="alert">
          {status === 429
            ? 'Too many requests. Wait a moment and try again.'
            : 'Credit assessment details could not be loaded.'}
        </p>
        <a href={`/credit-assessments/${assessmentId}`}>Try again</a>
      </>
    );
  }

  const { outcome, reasonCodes, completedAt } = result;
  return (
    <section className="organization-details" aria-labelledby="assessment-purpose">
      <h2 id="assessment-purpose">{creditAssessmentPurposeLabels[result.purpose]}</h2>
      <dl>
        <dt>Status</dt>
        <dd>{creditAssessmentStatusLabels[result.status]}</dd>
        <dt>Subject</dt>
        <dd>{result.subjectType === 'user' ? 'Personal' : 'Organization'}</dd>
        {result.subjectType === 'organization' && (
          <>
            <dt>Organization reference</dt>
            <dd>{result.subjectId}</dd>
          </>
        )}
        <dt>Assessment reference</dt>
        <dd>{result.id}</dd>
        <dt>Requested</dt>
        <dd>
          <time dateTime={result.createdAt}>{date.format(new Date(result.createdAt))}</time>
        </dd>
        {completedAt && (
          <>
            <dt>Completed</dt>
            <dd>
              <time dateTime={completedAt}>{date.format(new Date(completedAt))}</time>
            </dd>
          </>
        )}
        <dt>Assessment outcome</dt>
        <dd>{outcome ? outcomeLabels[outcome] : 'No outcome available'}</dd>
      </dl>
      {reasonCodes && reasonCodes.length > 0 && (
        <>
          <h3>Reason codes</h3>
          <ul>
            {Array.from(new Set(reasonCodes)).map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export default function CreditAssessmentDetails(props: Props) {
  return (
    <AccountShell currentPage="credit-assessment-details" title="Credit assessment details">
      <Link href="/credit-assessments" prefetch={false}>
        Back to credit assessments
      </Link>
      <Suspense fallback={<p role="status">Loading credit assessment details…</p>}>
        <AssessmentDetails {...props} />
      </Suspense>
    </AccountShell>
  );
}
