import { loadInvestorRecords } from '@/lib/lpo-investor';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { bearer, identityClient, getProfile } from '@v-inveztor/account/lib/identity';
import { Badge, Card, Hero, Row, Table } from '../Pages';
import { money } from '../orders';
import { ApiActivity } from '../ApiActivity';

type Props = { access: string; section: string; cursor?: string; id?: string };
function Failure({ status }: { status?: number }) {
  if (status === 401) redirect('/sign-in?expired=1');
  return (
    <p role="alert">
      {status === 403
        ? 'You do not have permission to view these records.'
        : 'Unable to load records. Try again later.'}
    </p>
  );
}
export async function InvestorActivity(props: Props) {
  const { section, access, cursor } = props;
  if (section === 'profile') {
    const result = await getProfile(access);
    const user = result.profile;
    if (!user) return <Failure status={result.status} />;
    return (
      <Card title="Account profile">
        <Row title={user.firstName + ' ' + user.lastName} action={<Badge text={user.status} />}>
          {user.email}
        </Row>
      </Card>
    );
  }
  if (props.id && section === 'transactions') {
    const res = await identityClient()
      .GET('/transactions/{transactionId}', {
        headers: bearer(access),
        params: { path: { transactionId: props.id } },
      })
      .catch(() => null);
    if (!res?.data?.success) return <Failure status={res?.response.status} />;
    const t = res.data.data;
    return (
      <Card title={t.reference} action={<Link href="?">All transactions</Link>}>
        <Row title={money(t.amount, t.currency)} action={<Badge text={t.status} />}>
          {t.createdAt}
        </Row>
      </Card>
    );
  }
  if (props.id && section === 'portfolio') {
    const res = await identityClient()
      .GET('/investment-commitments/{commitmentId}', {
        headers: bearer(access),
        params: { path: { commitmentId: props.id } },
      })
      .catch(() => null);
    if (!res?.data?.success) return <Failure status={res?.response.status} />;
    const c = res.data.data;
    return (
      <Card title="Investment commitment" action={<Link href="?">Portfolio</Link>}>
        <Row title={money(c.amount, c.currency)} action={<Badge text={c.status} />}>
          {c.createdAt}
        </Row>
        <Row title="Opportunity ID">{c.opportunityId}</Row>
      </Card>
    );
  }
  if (['wallet', 'transactions', 'notifications'].includes(section))
    return <ApiActivity {...props} financier />;
  if (props.id) {
    const result = await identityClient()
      .GET('/investment-opportunities/{opportunityId}', {
        headers: bearer(access),
        params: { path: { opportunityId: props.id } },
      })
      .catch(() => null);
    if (!result?.data?.success) return <Failure status={result?.response.status} />;
    const item = result.data.data;
    if (item.sourceType !== 'purchase_order')
      return <p>This opportunity belongs to another product.</p>;
    return (
      <Card title={item.title} action={<Link href="?">All opportunities →</Link>}>
        <Row title={money(item.targetAmount, item.currency)} action={<Badge text={item.status} />}>
          {item.summary}
        </Row>
        <Row title="Committed">{money(item.committedAmount, item.currency)}</Row>
        <Row title="Closes">{item.closesAt}</Row>
        <Row title="Disclosure version">{item.disclosureVersion}</Row>
      </Card>
    );
  }
  const res = await loadInvestorRecords(access, section, cursor).catch(() => null);
  if (!res?.data?.success) return <Failure status={res?.response.status} />;
  const data = res.data.data;
  const title =
    'opportunities' in data
      ? 'Opportunities'
      : 'commitments' in data
        ? 'Portfolio'
        : section === 'documents'
          ? 'Verification documents'
          : 'KYC & verification';
  const description =
    'opportunities' in data
      ? 'Purchase order opportunities.'
      : 'commitments' in data
        ? 'Account-wide commitments across products.'
        : 'Account-wide verification submissions.';
  return (
    <>
      <Hero title={title} description={description} tags={['API · current page']} />
      <Card title={title}>
        {'opportunities' in data ? (
          <Table
            heads={['Opportunity', 'Target', 'Committed', 'Indicative rate', 'Closes', 'Status']}
            rows={data.opportunities
              .filter((o) => o.sourceType === 'purchase_order')
              .map((o) => [
                <Link key="title" href={'?id=' + encodeURIComponent(o.id)}>
                  {o.title}
                </Link>,
                money(o.targetAmount, o.currency),
                money(o.committedAmount, o.currency),
                o.indicativeReturnRate ?? '—',
                o.closesAt,
                <Badge key="status" text={o.status} />,
              ])}
          />
        ) : 'commitments' in data ? (
          <Table
            heads={['Opportunity ID', 'Amount', 'Created', 'Status']}
            rows={data.commitments.map((c) => [
              <Link key="id" href={'?id=' + encodeURIComponent(c.id)}>
                {c.opportunityId}
              </Link>,
              money(c.amount, c.currency),
              c.createdAt,
              <Badge key="status" text={c.status} />,
            ])}
          />
        ) : (
          <Table
            heads={[
              'Verification',
              section === 'documents' ? 'Document IDs' : 'Subject',
              'Updated',
              'Submission status',
            ]}
            rows={data.submissions.map((s) => [
              s.verificationType,
              section === 'documents' ? s.documentIds?.join(', ') || '—' : s.subjectType,
              s.updatedAt,
              <Badge key="status" text={s.status} />,
            ])}
          />
        )}
      </Card>
      {data.page.hasMore && data.page.nextCursor && (
        <Link href={'?cursor=' + encodeURIComponent(data.page.nextCursor)}>Next page →</Link>
      )}
    </>
  );
}
