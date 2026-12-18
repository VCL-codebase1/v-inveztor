import { SiteShell } from "@/components/layout/SiteShell";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Field, Input, Select } from "@/components/ui/Field";
import { GlassCard } from "@/components/ui/GlassCard";

const swatches = [
  ["Brand bar", "var(--color-brand-bar)"],
  ["Brand", "var(--color-brand)"],
  ["Navy", "var(--color-navy)"],
  ["Ink", "var(--color-ink)"],
  ["Muted", "var(--color-text-muted)"],
  ["Gold", "var(--color-gold)"],
  ["Glass", "var(--color-glass)"],
  ["Surface", "var(--color-surface)"],
];

export default function DesignSystemPage() {
  return (
    <SiteShell>
      <Container className="grid gap-8 py-12 pb-20">
        <div>
          <p className="type-eyebrow type-muted">Design system</p>
          <h1 className="type-display">Tokens and reusable components</h1>
          <p className="type-body type-muted">
            Shared values live in src/styles/tokens.css. Buttons, fields, and cards
            take size, shape, and extra classes through props and cn.
          </p>
        </div>

        <section>
          <h2 className="type-display text-[1.6rem]">Color</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
            {swatches.map(([name, value]) => (
              <div
                className="overflow-hidden rounded-xl border border-glass-border"
                key={name}
              >
                <i className="block h-14" style={{ background: value }} />
                <span className="block px-2.5 py-2 text-xs text-text-muted">{name}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="type-display text-[1.6rem]">Type</h2>
          <p className="type-hero text-left">Capital for every stage</p>
          <p className="type-path-title">Capital works differently</p>
          <p className="type-nav">Home · Financing Solutions · CreditCheck</p>
          <p className="type-announce">A smarter way to connect capital with opportunity</p>
        </section>

        <section>
          <h2 className="type-display text-[1.6rem]">Buttons</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button arrow>Primary</Button>
            <Button variant="accent">Accent</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="light" arrow>
              Light
            </Button>
            <Button variant="dark" arrow>
              Dark
            </Button>
            <Button variant="ghost">Ghost</Button>
            <Button size="sm">Small</Button>
            <Button size="lg" arrow>
              Large
            </Button>
            <Button rounded="md">Rounded md</Button>
            <Button rounded="none" className="px-6">
              Extra class
            </Button>
          </div>
        </section>

        <section>
          <h2 className="type-display text-[1.6rem]">Glass card and fields</h2>
          <GlassCard className="flex min-h-[14.25rem] w-full max-w-[22rem] flex-col px-5 py-5">
            <h3>I&apos;m looking for funding</h3>
            <p>Explore financing options for personal needs, business operations and expansion.</p>
            <span className="mt-4 text-md font-bold text-white">Find funding ⟶</span>
          </GlassCard>
          <div className="mt-4 grid w-full max-w-[22rem] gap-3">
            <Field label="Email">
              <Input placeholder="Enter your email" />
            </Field>
            <Field label="Who are you?">
              <Select defaultValue="Small or medium-sized business">
                <option>Small or medium-sized business</option>
                <option>Individual</option>
              </Select>
            </Field>
          </div>
        </section>
      </Container>
    </SiteShell>
  );
}
