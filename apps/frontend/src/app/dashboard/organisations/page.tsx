"use client";

import { useState, type FormEvent } from "react";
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
    <div className="dash-stack">
      <div className="dash__header" style={{ marginBottom: 0 }}>
        <h1 className="dash__title">Organisations</h1>
        <p className="dash__subtitle">
          A vendor or Investor organisation is needed to use a product.
          Verification belongs to the organisation, so you do it once.
        </p>
      </div>

      <div className="dash-card dash-card--beam">
        <div className="dash-card__inner">
          <p style={{ fontSize: "0.9rem", color: "rgba(255,255,255,0.9)" }}>
            Create an investor (financier) organisation to continue with IDF.
          </p>
        </div>
      </div>

      <div>
        <h2 className="dash-section-title">Create an organisation</h2>
      </div>

      <form className="dash-form" onSubmit={onSubmit} style={{ marginTop: 0 }}>
        <Field label="Legal name">
          <Input
            value={form.legalName}
            onChange={(e) => setForm({ ...form, legalName: e.target.value })}
          />
        </Field>

        <Field label="Trading name (optional)">
          <Input
            value={form.tradingName}
            onChange={(e) => setForm({ ...form, tradingName: e.target.value })}
          />
        </Field>

        <Field label="Organisation type">
          <Select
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
            value={form.rcNumber}
            onChange={(e) => setForm({ ...form, rcNumber: e.target.value })}
          />
        </Field>

        <Button type="submit" size="md" rounded="md" block>
          {created ? "Organisation created ✓" : "Create organisation"}
        </Button>
      </form>
    </div>
  );
}