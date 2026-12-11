"use client";

import { FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Field, Input, Select } from "@/components/ui/Field";

const suggestions: Record<string, string> = {
  "Working capital": "Working Capital Financing",
  "Equipment or assets": "Equipment Financing",
  "Invoices or receivables": "Invoice Discounting / Factoring",
  "Purchase orders": "LPO / PO Financing",
  "Rent": "Rent Financing",
  "Salary advance": "Salary Advance",
};

export function FundingFinder() {
  const [who, setWho] = useState("Small or medium-sized business");
  const [need, setNeed] = useState("Working capital");
  const [amount, setAmount] = useState("");
  const [duration, setDuration] = useState("Not sure yet");
  const [result, setResult] = useState<string | null>(null);

  const formatted = useMemo(() => amount.replace(/[^\d]/g, ""), [amount]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const product = suggestions[need] ?? "Working Capital Financing";
    const amountLabel = formatted
      ? `₦${Number(formatted).toLocaleString("en-NG")}`
      : "your requested amount";
    setResult(
      `${product} is an indicative match for ${who.toLowerCase()} seeking ${amountLabel} over ${duration.toLowerCase()}. This is a product match, not a funding approval.`,
    );
  }

  return (
    <section className="finder" id="funding-finder" aria-labelledby="finder-title">
      <Container>
        <div className="finder__panel">
          <div>
            <p className="type-kicker">Dynamic funding finder</p>
            <h2 id="finder-title">
              What are you
              <br />
              looking to
              <br />
              finance?
            </h2>
            <p className="finder__lead">
              Tell us a little about your funding needs. We&apos;ll suggest relevant
              financing instruments to help you explore your options.
            </p>
            <p className="finder__note">
              Your result is an indicative product match, not a funding approval.
            </p>
          </div>
          <form className="finder__form" onSubmit={onSubmit}>
            <Field label="Who are you?">
              <Select value={who} onChange={(event) => setWho(event.target.value)}>
                <option>Small or medium-sized business</option>
                <option>Individual</option>
                <option>Corporate</option>
                <option>Startup</option>
                <option>Entrepreneur</option>
              </Select>
            </Field>
            <Field label="What do you need funding for?">
              <Select value={need} onChange={(event) => setNeed(event.target.value)}>
                <option>Working capital</option>
                <option>Equipment or assets</option>
                <option>Invoices or receivables</option>
                <option>Purchase orders</option>
                <option>Rent</option>
                <option>Salary advance</option>
              </Select>
            </Field>
            <Field label="How much do you need? (₦)">
              <Input
                inputMode="numeric"
                placeholder="e.g. 500000"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </Field>
            <Field label="Preferred duration">
              <Select
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
              >
                <option>Not sure yet</option>
                <option>Up to 3 months</option>
                <option>3 to 12 months</option>
                <option>More than 12 months</option>
              </Select>
            </Field>
            <Button type="submit" size="lg" block arrow>
              Find my financing options
            </Button>
            {result ? <p className="finder__result">{result}</p> : null}
          </form>
        </div>
      </Container>
    </section>
  );
}
