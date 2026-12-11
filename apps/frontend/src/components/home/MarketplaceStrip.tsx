import { Container } from "@/components/ui/Container";

const roles = [
  { icon: "↗", label: "Borrowers" },
  { icon: "♢", label: "Financiers" },
  { icon: "◈", label: "Investors" },
  { icon: "⌂", label: "Startups & SMEs" },
];

export function MarketplaceStrip() {
  return (
    <section className="market-strip" aria-label="Marketplace audiences">
      <Container className="market-strip__row">
        <p className="market-strip__title">One connected marketplace</p>
        <div className="market-strip__roles">
          {roles.map((role) => (
            <span key={role.label}>
              <span aria-hidden="true">{role.icon}</span>
              {role.label}
            </span>
          ))}
        </div>
      </Container>
    </section>
  );
}
