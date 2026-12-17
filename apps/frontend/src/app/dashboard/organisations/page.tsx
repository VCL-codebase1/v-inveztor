"use client";

import { useState, type FormEvent } from "react";
import { DashCard } from "@/components/dashboard/DashCard";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";

export default function DashboardOrganisationsPage() {
  const [created, setCreated] = useState(false);
  const [form, setForm] = useState({
    legalName: "",
    tradingName: "",
    orgType: "financier_corporate",
    rcNumber: "",
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setCreated(true);
    setTimeout(() => setCreated(false), 3000);
  }

  return (
    <div className="flex flex-col gap-4.5">
      <div>
        <h1 className="text-[clamp(1.45rem,2.4vw,1.85rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-white">
          Organisations
        </h1>
        <p className="mt-1.5 text-[0.925rem] leading-snug text-white/80">
          A vendor or Investor organisation is needed to use a product.
          Verification belongs to the organisation, so you do it once.
        </p>
      </div>

      <DashCard>
        <p className="text-[0.9rem] text-white/90">
          Create an investor (financier) organisation to continue with IDF.
        </p>
      </DashCard>

      <div>
        <h2 className="mt-2 text-[0.95rem] font-semibold text-white">Create an organisation</h2>
      </div>

      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <Field label="Legal name">
          <Input
            tone="dashboard"
            value={form.legalName}
            onChange={(e) => setForm({ ...form, legalName: e.target.value })}
          />
        </Field>

        <Field label="Trading name (optional)">
          <Input
            tone="dashboard"
            value={form.tradingName}
            onChange={(e) => setForm({ ...form, tradingName: e.target.value })}
          />
        </Field>

        <Field label="Organisation type">
          <Select
            tone="dashboard"
            value={form.orgType}
            onChange={(e) => setForm({ ...form, orgType: e.target.value })}
          >
            <option value="financier_corporate">Financier (Corporate)</option>
            <option value="financier_individual">Financier (Individual)</option>
            <option value="vendor_corporate">Vendor / Supplier (Corporate)</option>
          </Select>
        </Field>

        <Field label="Registration number (RC)">
          <Input
            tone="dashboard"
            value={form.rcNumber}
            onChange={(e) => setForm({ ...form, rcNumber: e.target.value })}
          />
        </Field>

        <Button type="submit" variant="accent" size="md" rounded="md" block>
          {created ? "Organisation created ✓" : "Create organisation"}
        </Button>
      </form>
    </div>
  );
}
