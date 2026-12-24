'use client';

import { FormEvent, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Field, Input, Select } from '@/components/ui/Field';

const suggestions: Record<string, string> = {
  'Working capital': 'Working Capital Financing',
  'Equipment or assets': 'Equipment Financing',
  'Invoices or receivables': 'Invoice Discounting / Factoring',
  'Purchase orders': 'LPO / PO Financing',
  Rent: 'Rent Financing',
  'Salary advance': 'Salary Advance',
};

const finderLabel = 'text-[0.68rem] tracking-[0.06em] text-text-muted uppercase';

export function FundingFinder() {
  const [who, setWho] = useState('Small or medium-sized business');
  const [need, setNeed] = useState('Working capital');
  const [amount, setAmount] = useState('');
  const [duration, setDuration] = useState('Not sure yet');
  const [result, setResult] = useState<string | null>(null);

  const formatted = useMemo(() => amount.replace(/[^\d]/g, ''), [amount]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const product = suggestions[need] ?? 'Working Capital Financing';
    const amountLabel = formatted
      ? `₦${Number(formatted).toLocaleString('en-NG')}`
      : 'your requested amount';
    setResult(
      `${product} is an indicative match for ${who.toLowerCase()} seeking ${amountLabel} over ${duration.toLowerCase()}. This is a product match, not a funding approval.`,
    );
  }

  return (
    <section
      className="bg-brand-bar py-[clamp(2rem,5vw,3.5rem)]"
      id="funding-finder"
      aria-labelledby="finder-title"
    >
      <Container>
        <div className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] items-center gap-[clamp(1.25rem,3vw,2.5rem)] rounded-[1.25rem] border border-[rgba(12,48,42,0.28)] bg-[rgba(77,182,157,0.18)] p-[clamp(1.15rem,3vw,2.4rem)] max-nav:grid-cols-1">
          <div>
            <p className="type-kicker text-[#1d4a42]">Dynamic funding finder</p>
            <h2
              id="finder-title"
              className="mt-2.5 text-[clamp(1.85rem,4vw,3.15rem)] leading-[1.05] font-medium tracking-[-0.045em] text-[#16324a]"
            >
              What are you
              <br />
              looking to
              <br />
              finance?
            </h2>
            <p className="mt-3.5 max-w-md text-md leading-snug text-[#1b3d48]">
              Tell us a little about your funding needs. We&apos;ll suggest relevant financing
              instruments to help you explore your options.
            </p>
            <p className="mt-3.5 max-w-md text-sm leading-snug text-[#1b3d48] opacity-85">
              Your result is an indicative product match, not a funding approval.
            </p>
          </div>
          <form
            className="grid grid-cols-2 gap-3.5 rounded-2xl bg-navy p-[1.15rem] max-md:grid-cols-1 max-md:gap-3"
            onSubmit={onSubmit}
          >
            <Field label="Who are you?" labelClassName={finderLabel}>
              <Select value={who} onChange={(event) => setWho(event.target.value)}>
                <option>Small or medium-sized business</option>
                <option>Individual</option>
                <option>Corporate</option>
                <option>Startup</option>
                <option>Entrepreneur</option>
              </Select>
            </Field>
            <Field label="What do you need funding for?" labelClassName={finderLabel}>
              <Select value={need} onChange={(event) => setNeed(event.target.value)}>
                <option>Working capital</option>
                <option>Equipment or assets</option>
                <option>Invoices or receivables</option>
                <option>Purchase orders</option>
                <option>Rent</option>
                <option>Salary advance</option>
              </Select>
            </Field>
            <Field label="How much do you need? (₦)" labelClassName={finderLabel}>
              <Input
                inputMode="numeric"
                placeholder="e.g. 5000000"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </Field>
            <Field label="Preferred duration" labelClassName={finderLabel}>
              <Select value={duration} onChange={(event) => setDuration(event.target.value)}>
                <option>Not sure yet</option>
                <option>Up to 3 months</option>
                <option>3 to 12 months</option>
                <option>More than 12 months</option>
              </Select>
            </Field>
            <Button
              type="submit"
              size="lg"
              block
              arrow
              className="col-span-full max-sm:whitespace-normal"
            >
              Find my financing options
            </Button>
            {result ? (
              <p className="col-span-full text-sm leading-snug text-white">{result}</p>
            ) : null}
          </form>
        </div>
      </Container>
    </section>
  );
}
