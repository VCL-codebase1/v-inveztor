"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

export default function DashboardProfilePage() {
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    firstName: "Victor",
    lastName: "Murana",
    email: "victor.murana@nkiruretail.com",
    phone: "+234 803 412 7781",
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-[clamp(1.45rem,2.4vw,1.85rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-white">
          Your profile
        </h1>
        <p className="mt-1.5 text-[0.925rem] leading-snug text-white/80">
          These details apply to every V-Inveztor product.
        </p>
      </div>

      <form className="mt-2 flex flex-col gap-4" onSubmit={onSubmit}>
        <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
          <Field label="First name">
            <Input
              tone="dashboard"
              placeholder="First name"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            />
          </Field>
          <Field label="Last name">
            <Input
              tone="dashboard"
              placeholder="Last name"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            />
          </Field>
        </div>

        <Field label="Email">
          <Input
            tone="dashboard"
            type="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>

        <Field label="Phone number (optional)">
          <Input
            tone="dashboard"
            type="tel"
            placeholder="Enter your phone number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </Field>

        <Button type="submit" variant="accent" size="md" rounded="md" block>
          {saved ? "Changes saved ✓" : "Save changes"}
        </Button>
      </form>
    </>
  );
}
