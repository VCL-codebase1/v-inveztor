import { Suspense } from "react";
import { VendorInvoicesView } from "@/components/vendor/invoices/VendorInvoicesView";
import { InvoicesTableSkeleton } from "@/components/vendor/invoices/InvoicesSkeleton";

export const metadata = { title: "Invoices | V-Inveztor Vendor" };

export default function VendorInvoicesPage() {
  // useSearchParams requires a Suspense boundary under Cache Components.
  return (
    <Suspense fallback={<InvoicesTableSkeleton />}>
      <VendorInvoicesView />
    </Suspense>
  );
}
