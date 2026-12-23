import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

export function FundingFinder() {
  return (
    <section
      className="bg-brand-bar py-[clamp(2rem,5vw,3.5rem)]"
      id="funding-finder"
      aria-labelledby="finder-title"
    >
      <Container>
        <div className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] items-center gap-[clamp(1.25rem,3vw,2.5rem)] rounded-[1.25rem] border border-[rgba(12,48,42,0.28)] bg-[rgba(77,182,157,0.18)] p-[clamp(1.15rem,3vw,2.4rem)] max-nav:grid-cols-1">
          <div>
            <p className="type-kicker text-[#1d4a42]">Funding finder</p>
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
              Explore invoice discounting and purchase order financing for eligible transactions.
              Personalized matching is currently unavailable.
            </p>
          </div>
          <div className="grid gap-3.5 rounded-2xl bg-navy p-[1.15rem]">
            <Button href="#products" size="lg" block arrow>
              Browse financing options
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
