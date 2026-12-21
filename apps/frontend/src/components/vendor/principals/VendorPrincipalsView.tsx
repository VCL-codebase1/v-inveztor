"use client";

import { useMemo, useState } from "react";
import { toast } from "@/lib/portal/toast";
import { useVendorPortal, vendorPortalActions } from "@/lib/vendor-portal/store";
import { AddPrincipalModal } from "./AddPrincipalModal";
import { PrincipalsEmptyState } from "./PrincipalsEmptyState";
import { PrincipalsHeroBanner } from "./PrincipalsHeroBanner";
import { PrincipalsListTable } from "./PrincipalsListTable";

export function VendorPrincipalsView() {
  const { principals, invoices, isVerified } = useVendorPortal();
  const [addOpen, setAddOpen] = useState(false);

  // Derive trade + invoice counts from the vendor's own invoices.
  const enriched = useMemo(
    () =>
      principals.map((p) => {
        const mine = invoices.filter(
          (inv) =>
            inv.principalId === p.id ||
            inv.principalName.trim().toLowerCase() === p.name.trim().toLowerCase(),
        );
        const approvedTrades = mine.filter((inv) =>
          ["approved_by_principal", "live_auction", "active", "funded", "settled"].includes(inv.status),
        ).length;
        return {
          ...p,
          invoicesCount: Math.max(mine.length, p.invoicesCount ?? 0),
          tradesCount: approvedTrades > 0 ? approvedTrades : (p.tradesCount ?? 0),
        };
      }),
    [principals, invoices],
  );

  const approvedCount = principals.filter((p) => p.status === "approved").length;

  const handleAdd = () => {
    if (!isVerified) {
      toast.info("Your account review must be approved by compliance before adding principals.");
      return;
    }
    setAddOpen(true);
  };

  return (
    <>
      <PrincipalsHeroBanner totalCount={principals.length} approvedCount={approvedCount} />

      {principals.length === 0 ? (
        <PrincipalsEmptyState onAddPrincipal={handleAdd} isVerified={isVerified} />
      ) : (
        <PrincipalsListTable
          principals={enriched}
          onAddPrincipalClick={handleAdd}
          onResendInvite={(item) => {
            vendorPortalActions.resendPrincipalInvite(item.id);
            toast.success(`Invite resent${item.email ? ` to ${item.email}` : ""}`);
          }}
        />
      )}

      <AddPrincipalModal open={addOpen} existing={principals} onClose={() => setAddOpen(false)} />
    </>
  );
}
