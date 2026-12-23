import { Container } from '@/components/ui/Container';

const roles = [
  { icon: '↗', label: 'Borrowers' },
  { icon: '♢', label: 'Financiers' },
  { icon: '◈', label: 'Investors' },
  { icon: '⌂', label: 'Startups & SMEs' },
];

export function MarketplaceStrip() {
  return (
    <section
      className="flex min-h-[4.6875rem] items-center border-t border-white/6 bg-navy py-4"
      aria-label="Marketplace audiences"
    >
      <Container className="flex items-center justify-between gap-4 max-md:flex-col max-md:items-start max-md:gap-3">
        <p className="text-[clamp(0.82rem,1.1vw,1.0625rem)] leading-snug font-bold tracking-[0.075rem] text-white uppercase">
          One connected marketplace
        </p>
        <div className="flex flex-wrap justify-end gap-x-[clamp(1rem,2.4vw,2.5rem)] gap-y-2 text-[clamp(0.8rem,1.05vw,0.9375rem)] leading-[1.3rem] font-bold text-white max-md:justify-start">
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
