import { Container } from "@/components/ui/Container";

const roles = [
  { icon: "↗", label: "Borrowers" },
  { icon: "♢", label: "Financiers" },
  { icon: "◈", label: "Investors" },
  { icon: "⌂", label: "Startups & SMEs" },
];

export function MarketplaceStrip() {
  return (
    <section className="border-t border-white/4 bg-navy py-[1.35rem]" aria-label="Marketplace audiences">
      <Container className="flex items-center justify-between gap-5 max-md:flex-col max-md:items-start">
        <p className="text-[clamp(0.85rem,1.2vw,1.0625rem)] leading-snug font-bold tracking-[0.075rem] text-white uppercase max-md:whitespace-normal md:whitespace-nowrap">
          One connected marketplace
        </p>
        <div className="flex flex-wrap justify-end gap-[clamp(0.8rem,2.4vw,2.4rem)] text-[clamp(0.8rem,1.1vw,0.9375rem)] leading-[1.3rem] font-bold text-white max-md:justify-start">
          {roles.map((role) => (
            <span key={role.label} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true">{role.icon}</span>
              {role.label}
            </span>
          ))}
        </div>
      </Container>
    </section>
  );
}
