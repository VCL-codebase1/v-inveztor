import { financierApiSections } from '@/lib/lpo-financier-sections';
import { Financier } from '@/components/lpo/financier/Preview';
import { InvestorActivity } from '@/components/lpo/financier/InvestorActivity';
import { ApiActivity } from '@/components/lpo/ApiActivity';
import { z } from 'zod';
import { listOrganizations } from '@v-inveztor/account/features/organizations/queries';
import { FinanceForm, LiveForm } from '@/components/lpo/LiveForm';
import { OrderDetail } from '@/components/lpo/Pages';
import { toRow } from '@/components/lpo/orders';
import { getPurchaseOrder } from '@/lib/lpo-orders';
import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import { readSession } from '@v-inveztor/account/lib/session';
import { listPurchaseOrders } from '@/lib/lpo-orders';
import { requireDesignPreview } from '@/lib/design-preview';
import { PreviewPage, PurchaseOrders } from '@/components/lpo/Pages';

type Props = {
  params: Promise<{ section?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function ApiOrders({
  cursor,
  id,
  section,
}: {
  cursor?: string;
  id?: string;
  section: string;
}) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');
  if (section !== 'purchase-orders')
    return <ApiActivity access={access} section={section} cursor={cursor} />;
  if (id === 'new') {
    const orgs = await listOrganizations(access, cursor);
    if (orgs.status === 401) redirect('/sign-in?expired=1');
    if (!orgs.result) return <p role="alert">Could not load organizations.</p>;
    const { organizations, page } = orgs.result;
    return (
      <>
        <LiveForm organizations={organizations.map(({ id, legalName }) => ({ id, legalName }))} />
        {page.hasMore && page.nextCursor && (
          <a href={'?id=new&cursor=' + encodeURIComponent(page.nextCursor)}>More organizations →</a>
        )}
      </>
    );
  }
  if (id !== undefined) {
    if (!z.uuid().safeParse(id).success) notFound();
    const result = await getPurchaseOrder(access, id);
    if (result.status === 401) redirect('/sign-in?expired=1');
    if (result.status === 404) notFound();
    if (!result.order)
      return (
        <p role="alert">
          {result.status === 403
            ? 'You do not have permission to view this order.'
            : 'Could not load purchase order.'}
        </p>
      );
    return (
      <>
        {result.order.status === 'submitted' && (
          <FinanceForm orderId={result.order.id} currency={result.order.currency} />
        )}
        <OrderDetail live order={toRow(result.order)} />
        {result.order.status === 'draft' && <LiveForm order={result.order} />}
      </>
    );
  }
  const result = await listPurchaseOrders(access, cursor);
  if (result.status === 401) redirect('/sign-in?expired=1');
  if (!result.rows)
    return (
      <p role="alert">
        {result.status === 403
          ? 'You do not have permission to view purchase orders.'
          : 'Purchase orders could not be loaded. Try again later.'}
      </p>
    );
  return <PurchaseOrders live={result.rows} next={result.next} />;
}

async function Content({ params, searchParams }: Props) {
  const { section: path = [] } = await params;
  const section = path[0] === 'empty' ? path.slice(1) : path;

  const { buyer, number, tab, cursor, id } = await searchParams;
  if (path[0] === 'financier') {
    const empty = path[1] === 'empty';
    const page = path[empty ? 2 : 1] ?? 'dashboard';
    if (path.length <= (empty ? 3 : 2)) {
      if (Array.isArray(number)) notFound();
      return <Financier section={page} number={number} live={tab === 'live'} />;
    }
    if (empty) notFound();
    if (
      path.length !== 3 ||
      path[2] !== 'api' ||
      !financierApiSections.includes(page) ||
      Array.isArray(cursor)
    )
      notFound();
    if (
      id !== undefined &&
      (!['opportunities', 'transactions', 'portfolio'].includes(page) ||
        !z.uuid().safeParse(id).success)
    )
      notFound();
    const { access, refresh } = await readSession();
    if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');
    return (
      <InvestorActivity
        id={typeof id === 'string' ? id : undefined}
        section={page}
        access={access}
        cursor={cursor}
      />
    );
  }
  if (
    path.length === 2 &&
    path[1] === 'api' &&
    path[0] &&
    ['purchase-orders', 'wallet', 'transactions', 'financing', 'notifications'].includes(path[0])
  ) {
    if (cursor !== undefined && (typeof cursor !== 'string' || !cursor))
      redirect('/lpo/purchase-orders/api');
    if (Array.isArray(id)) notFound();
    return <ApiOrders section={path[0]} cursor={cursor} id={id} />;
  }
  if (section.length > 1) notFound();
  return (
    <PreviewPage
      section={section[0] ?? 'dashboard'}
      buyer={typeof buyer === 'string' ? buyer : undefined}
      number={typeof number === 'string' ? number : undefined}
      collections={tab === 'collections'}
    />
  );
}
export default function Page(props: Props) {
  requireDesignPreview();
  return (
    <Suspense fallback={<p>Loading LPO Financing…</p>}>
      <Content {...props} />
    </Suspense>
  );
}
