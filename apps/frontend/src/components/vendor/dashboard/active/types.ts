import type { InvoiceItem, PortfolioSnapshot } from "@/lib/vendor-portal/types";

export interface ActiveDashboardMetrics {
  outstandingFinancing: number;
  pendingConfirmationCount: number;
  liveAuctionsCount: number;
  totalFinancedYtd: number;
  invoicesFundedCount: number;
  settledOrApprovedCount: number;
  activeAndLiveCount: number;
  pendingCount: number;
  nqftCount: number;
  totalInvoicesCount: number;
  weeklyChangePercent: number;
}

export function formatNaira(amount: number): string {
  const formatted = new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 0,
  }).format(amount || 0);
  return `₦${formatted}`;
}

export function formatCompactNaira(amount: number): string {
  if (!amount || amount === 0) return "₦0";
  if (amount >= 1_000_000_000) {
    const val = (amount / 1_000_000_000).toFixed(1).replace(/\.0$/, "");
    return `₦${val}B`;
  }
  if (amount >= 1_000_000) {
    const val = (amount / 1_000_000).toFixed(1).replace(/\.0$/, "");
    return `₦${val}M`;
  }
  if (amount >= 1_000) {
    const val = (amount / 1_000).toFixed(0);
    return `₦${val}K`;
  }
  return formatNaira(amount);
}

export function computeActiveDashboardMetrics(
  invoices: InvoiceItem[],
  portfolio?: PortfolioSnapshot,
): ActiveDashboardMetrics {
  let outstandingFinancing = 0;
  let pendingConfirmationCount = 0;
  let liveAuctionsCount = 0;
  let totalFinancedYtd = 0;
  let invoicesFundedCount = 0;
  let settledOrApprovedCount = 0;
  let activeAndLiveCount = 0;
  let pendingCount = 0;
  let nqftCount = 0;

  for (const inv of invoices) {
    const amt = parseFloat(inv.amountInNaira || "0") || 0;
    const financed = parseFloat(inv.financedAmount || "0") || amt * 0.8;

    switch (inv.status) {
      case "pending_principal_confirmation":
        pendingConfirmationCount++;
        pendingCount++;
        outstandingFinancing += amt;
        break;
      case "live_auction":
        liveAuctionsCount++;
        activeAndLiveCount++;
        outstandingFinancing += amt;
        break;
      case "active":
        activeAndLiveCount++;
        outstandingFinancing += amt;
        invoicesFundedCount++;
        totalFinancedYtd += financed;
        break;
      case "funded":
        activeAndLiveCount++;
        outstandingFinancing += amt;
        invoicesFundedCount++;
        totalFinancedYtd += financed;
        break;
      case "approved_by_principal":
        settledOrApprovedCount++;
        outstandingFinancing += amt;
        break;
      case "settled":
        settledOrApprovedCount++;
        invoicesFundedCount++;
        totalFinancedYtd += financed;
        break;
      case "rejected_by_principal":
      case "withdrawn":
      case "overdue":
        nqftCount++;
        break;
      default:
        pendingCount++;
        outstandingFinancing += amt;
        break;
    }
  }

  return {
    outstandingFinancing: portfolio?.outstandingFinancing ?? outstandingFinancing,
    pendingConfirmationCount,
    liveAuctionsCount,
    totalFinancedYtd: portfolio?.totalFinancedYtd ?? totalFinancedYtd,
    invoicesFundedCount: portfolio?.invoicesFundedCount ?? invoicesFundedCount,
    settledOrApprovedCount,
    activeAndLiveCount,
    pendingCount,
    nqftCount,
    totalInvoicesCount: invoices.length,
    weeklyChangePercent: portfolio?.weeklyChangePercent ?? 0,
  };
}

