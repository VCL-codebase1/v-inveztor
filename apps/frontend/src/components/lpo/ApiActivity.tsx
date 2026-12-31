import Link from 'next/link';
import { redirect } from 'next/navigation';
import { identityClient, bearer } from '@v-inveztor/account/lib/identity';
import { money } from './orders';
import { ReadNotification, FinanceForm } from './LiveForm';
import { Card, Row, Badge, Hero } from './Pages';

export async function ApiActivity({
  section,
  access,
  cursor,
  financier = false,
}: {
  section: string;
  access: string;
  cursor?: string;
  financier?: boolean;
}) {
  const client = identityClient(),
    headers = bearer(access);
  const options = { headers, params: { query: { cursor } } };
  async function load() {
    if (section === 'financing') return client.GET('/financing-applications', options);
    if (section === 'wallet') return client.GET('/accounts', options);
    if (section === 'transactions') return client.GET('/transactions', options);
    return client.GET('/notifications', options);
  }
  const response = await load().catch(() => null);
  if (response?.response.status === 401) redirect('/sign-in?expired=1');
  if (!response?.data?.success)
    return (
      <p role="alert">
        {response?.response.status === 403
          ? 'You do not have permission to view these records.'
          : 'Unable to load records. Try again later.'}
      </p>
    );
  const data = response.data.data;
  const title =
    section === 'financing'
      ? 'Purchase order financing'
      : section === 'wallet'
        ? 'Accounts & wallet'
        : section === 'transactions'
          ? 'Transactions'
          : 'Notifications';
  const rows =
    'applications' in data
      ? data.applications
          .filter((a) => a.productType === 'purchase_order_financing')
          .map((a) => (
            <Row
              key={a.id}
              title={money(a.requestedAmount, a.currency)}
              action={<Badge text={a.status} />}
            >
              {a.sourceResourceId && (
                <Link href={'/lpo/purchase-orders/api?id=' + a.sourceResourceId}>
                  View purchase order →
                </Link>
              )}
              {a.status === 'draft' && <FinanceForm applicationId={a.id} />}
            </Row>
          ))
      : 'transactions' in data
        ? data.transactions.map((t) => (
            <Row
              key={t.id}
              title={
                financier ? (
                  <Link href={'?id=' + encodeURIComponent(t.id)}>{t.reference}</Link>
                ) : (
                  t.reference
                )
              }
              action={money(t.amount, t.currency)}
            >
              {t.type} · {t.status} · {t.createdAt}
            </Row>
          ))
        : 'notifications' in data
          ? data.notifications.map((n) => (
              <Row
                key={n.id}
                title={n.title}
                action={
                  financier && !n.readAt ? (
                    <ReadNotification id={n.id} />
                  ) : (
                    <Badge text={n.readAt ? 'Read' : 'Unread'} />
                  )
                }
              >
                {n.body} · {n.createdAt}
              </Row>
            ))
          : await Promise.all(
              data.accounts.map(async (a) => {
                const result = await client
                  .GET('/accounts/{accountId}/balance', {
                    headers,
                    params: { path: { accountId: a.id } },
                  })
                  .catch(() => null);
                if (result?.response.status === 401) redirect('/sign-in?expired=1');
                const b = result?.data?.success ? result.data.data : null;
                return (
                  <Row
                    key={a.id}
                    title={a.accountType + ' · ' + a.currency}
                    action={
                      b ? money(b.available, b.currency) + ' available' : 'Balance unavailable'
                    }
                  >
                    {a.status}
                    {b ? ' · ' + money(b.pending, b.currency) + ' pending' : ''}
                  </Row>
                );
              }),
            );
  return (
    <>
      <Hero
        title={title}
        description={
          section === 'financing'
            ? 'Purchase order applications on this page.'
            : 'Account-wide activity across products.'
        }
        tags={['API · current page']}
      />
      <Card title={title}>
        {rows.length ? rows : <p className="p-5">No matching records on this page.</p>}
      </Card>
      {data.page.hasMore && data.page.nextCursor && (
        <Link
          href={
            (financier ? '/lpo/financier/' : '/lpo/') +
            section +
            '/api?cursor=' +
            encodeURIComponent(data.page.nextCursor)
          }
        >
          Next page →
        </Link>
      )}
    </>
  );
}
