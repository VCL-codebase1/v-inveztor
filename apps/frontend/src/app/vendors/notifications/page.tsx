import { VendorSectionPlaceholder } from "@/components/vendor/VendorSectionPlaceholder";

export const metadata = { title: "Notifications | V-Inveztor Vendor" };

export default function VendorNotificationsPage() {
  return (
    <VendorSectionPlaceholder
      title="Notifications"
      description="Alerts about invoices, auctions, payments and compliance updates."
    />
  );
}
