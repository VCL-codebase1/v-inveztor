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

async function ApiOrders({ cursor }: { cursor?: string }) {
  const { access, refresh } = await readSession();
  if (!access) redirect(refresh ? '/sign-in?expired=1' : '/sign-in');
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

  const { buyer, number, tab, cursor } = await searchParams;
  if (path.join('/') === 'purchase-orders/api') {
    if (cursor !== undefined && (typeof cursor !== 'string' || !cursor))
      redirect('/lpo/purchase-orders/api');
    return <ApiOrders cursor={cursor} />;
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
