import { VendorSectionPlaceholder } from "@/components/vendor/VendorSectionPlaceholder";

export const metadata = { title: "Transactions | V-Inveztor Vendor" };

export default function VendorTransactionsPage() {
  return (
    <VendorSectionPlaceholder
      title="Transactions"
      description="Every payment, disbursement and repayment across your accounts."
    />
  );
}
