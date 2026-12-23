import { Suspense } from "react";
import { SEED_INVOICES } from "@/lib/vendor-portal/mock-data";
import { InvoiceDetailView } from "@/components/vendor/invoices/InvoiceDetailView";

// Seeded invoices are prerendered so the shell's pathname is known at build time;
// invoices submitted in the browser render on demand.
export function generateStaticParams() {
  return SEED_INVOICES.map((inv) => ({ id: inv.id }));
}

export const metadata = { title: "Invoice details | V-Inveztor Vendor" };

async function InvoiceDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceDetailView invoiceId={decodeURIComponent(id)} />;
}

export default function VendorInvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />}>
      <InvoiceDetail params={params} />
    </Suspense>
  );
}
