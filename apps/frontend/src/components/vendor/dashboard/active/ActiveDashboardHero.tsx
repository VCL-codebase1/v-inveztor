"use client";

import React from "react";
import { VendorStatsBanner } from "../VendorStatsBanner";
import type { ActiveDashboardMetrics } from "./types";

export interface ActiveDashboardHeroProps {
  metrics: ActiveDashboardMetrics;
  onSubmitInvoiceClick: () => void;
}

export function ActiveDashboardHero({
  metrics,
  onSubmitInvoiceClick,
}: ActiveDashboardHeroProps) {
  return (
    <VendorStatsBanner
      isVerified={true}
      metrics={metrics}
      onSubmitInvoiceClick={onSubmitInvoiceClick}
    />
  );
}

export default ActiveDashboardHero;
