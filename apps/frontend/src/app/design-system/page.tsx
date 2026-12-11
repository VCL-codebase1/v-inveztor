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
      <Container className="ds-page">
        <div>
          <p className="type-eyebrow type-muted">Design system</p>
          <h1 className="type-display">Tokens and reusable components</h1>
          <p className="type-body type-muted">
            Shared values live in src/styles/tokens.css. Update a token there to restyle
            buttons, cards, type, and layout together.
          </p>
        </div>

        <section>
          <h2 className="type-display" style={{ fontSize: "1.6rem" }}>
            Color
          </h2>
          <div className="ds-swatches">
            {swatches.map(([name, value]) => (
              <div className="ds-swatch" key={name}>
                <i style={{ background: value }} />
                <span>{name}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="type-display" style={{ fontSize: "1.6rem" }}>
            Type
          </h2>
          <p className="type-hero" style={{ textAlign: "left" }}>
            Capital for every stage
          </p>
          <p className="type-path-title">Capital works differently</p>
          <p className="type-nav">Home · Financing Solutions · CreditCheck</p>
          <p className="type-announce">A smarter way to connect capital with opportunity</p>
        </section>

        <section>
          <h2 className="type-display" style={{ fontSize: "1.6rem" }}>
            Buttons
          </h2>
          <div className="ds-row">
            <Button arrow>Primary</Button>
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
          </div>
        </section>

        <section>
          <h2 className="type-display" style={{ fontSize: "1.6rem" }}>
            Glass card and fields
          </h2>
          <GlassCard className="path-card" style={{ maxWidth: "22rem" }}>
            <h3>I&apos;m looking for funding</h3>
            <p>Explore financing options for personal needs, business operations and expansion.</p>
            <span className="path-card__cta">Find funding ⟶</span>
          </GlassCard>
          <div style={{ maxWidth: "22rem", marginTop: "1rem", display: "grid", gap: "0.8rem" }}>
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
