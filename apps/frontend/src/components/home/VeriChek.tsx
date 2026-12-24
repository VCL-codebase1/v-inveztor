import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { CreditGauge } from '@/components/ui/CreditGauge';

export function VeriChek() {
  return (
    <section
      className="relative isolate flex min-h-[clamp(32rem,52vw,43.25rem)] items-center overflow-hidden bg-[#0b2040]"
      aria-labelledby="insight-title"
    >
      <Image
        src="/images/finance-desk.jpg"
        alt=""
        fill
        sizes="(max-width: 72rem) 100vw, 60vw"
        className="!w-full opacity-35 max-md:opacity-25"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,32,64,0.72),rgba(11,32,64,0.94))]" />
      <Container className="relative z-2 grid grid-cols-2 items-center gap-[clamp(1.75rem,4vw,3.5rem)] py-[clamp(3.5rem,7vw,5.5rem)] max-nav:grid-cols-1">
        <div className="max-w-[31rem] max-md:max-w-none">
          <p className="type-eyebrow">Financial intelligence</p>
          <h2 id="insight-title" className="type-display mt-2.5 text-[#5bc8af]">
            Make your next financial
            <br />
            move with more
            <br />
            insight.
          </h2>
          <p className="mt-4 text-md leading-normal text-white/90">
            VERI-CHEK is an integrated automated credit assessment and financial intelligence module
            that enables SMEs, corporates and financiers to evaluate financial health,
            creditworthiness and borrowing capacity.
          </p>
          <dl className="mt-6 grid grid-cols-3 gap-5 max-md:grid-cols-2">
            <div>
              <dt className="text-[1.45rem] font-bold tracking-[-0.03em] text-white">740/1,000</dt>
              <dd className="mt-1 text-xs text-text-muted">Illustrative score</dd>
            </div>
            <div>
              <dt className="text-[1.45rem] font-bold tracking-[-0.03em] text-white">5</dt>
              <dd className="mt-1 text-xs text-text-muted">Assessment indicators</dd>
            </div>
            <div>
              <dt className="text-[1.45rem] font-bold tracking-[-0.03em] text-white">360°</dt>
              <dd className="mt-1 text-xs text-text-muted">Financial profile view</dd>
            </div>
          </dl>
          <Button href="/creditcheck" arrow className="mt-6 max-md:min-h-11">
            Explore Veri-chek
          </Button>
        </div>

        <div className="relative flex flex-col items-center justify-center pb-10 max-nav:pb-6 max-md:scale-95">
          <CreditGauge value={550} />
          <div
            className="pointer-events-none absolute bottom-[-16.5rem] left-1/2 z-1 h-[18rem] w-[26rem] -translate-x-1/2 rounded-full bg-[#5ec4ab] max-md:bottom-[-11rem] max-md:h-48 max-md:w-72"
            aria-hidden="true"
          />
        </div>
      </Container>
    </section>
  );
}
