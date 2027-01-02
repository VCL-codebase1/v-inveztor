import Link from 'next/link';
import InvoicesPage, { metadata } from '@v-inveztor/account/routes/invoices/page';

export { metadata };

export default function FrontendInvoicesPage(props: {
  searchParams: Promise<{ status?: string | string[]; cursor?: string | string[] }>;
}) {
  return (
    <InvoicesPage
      {...props}
      createHref="/invoices/new"
      relatedNavigation={
        <Link href="/purchase-orders" prefetch={false}>
          Purchase orders
        </Link>
      }
    />
  );
}
