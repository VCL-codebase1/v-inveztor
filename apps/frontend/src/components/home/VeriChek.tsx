import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { CreditGauge } from "@/components/ui/CreditGauge";
import { ProductMark } from "@/components/ui/ProductMark";

export function VeriChek() {
  return (
    <section
      className="relative isolate flex min-h-[36rem] items-center overflow-hidden bg-[#0b2040]"
      aria-labelledby="insight-title"
    >
      <Image
        src="/images/finance-desk.jpg"
        alt=""
        fill
        sizes="(max-width: 72rem) 100vw, 60vw"
        className="!w-full opacity-35"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,32,64,0.72),rgba(11,32,64,0.94))]" />
      <Container className="relative z-2 grid grid-cols-2 items-center gap-[clamp(2rem,4vw,3.5rem)] py-[clamp(4rem,7vw,5.5rem)] max-nav:grid-cols-1">
        <div className="max-w-[31rem]">
          <ProductMark brand="verichek" className="mb-3.5 [&_img]:h-[1.65rem] [&_img]:max-w-[7.5rem]" />
          <p className="type-eyebrow">Financial intelligence</p>
          <h2 id="insight-title" className="type-display mt-2.5 text-[#5bc8af]">
            Make your next financial
            <br />
            move with more
            <br />
            insight.
          </h2>
          <p className="mt-4 text-md leading-normal text-white/90">
            VERI-CHEK is an integrated automated credit assessment and financial
            intelligence module that enables SMEs, corporates and financiers to
            evaluate financial health, creditworthiness and borrowing capacity.
          </p>
          <div className="my-6 mb-6 flex flex-wrap gap-6">
            <div>
              <strong className="block text-[1.35rem] font-bold text-white">740/1,000</strong>
              <span className="text-xs text-text-muted">Illustrative score</span>
            </div>
            <div>
              <strong className="block text-[1.35rem] font-bold text-white">5</strong>
              <span className="text-xs text-text-muted">Assessment indicators</span>
            </div>
            <div>
              <strong className="block text-[1.35rem] font-bold text-white">360°</strong>
              <span className="text-xs text-text-muted">Financial profile view</span>
            </div>
          </div>
          <Button href="/creditcheck" arrow>
            Explore Yaris-AI
          </Button>
        </div>

        <div className="relative flex flex-col items-center justify-center pb-10">
          <CreditGauge value={550} />
          <div
            className="pointer-events-none absolute bottom-[-20.5rem] left-1/2 z-1 h-[19rem] w-96 -translate-x-1/2 rounded-full bg-[#5ec4ab] max-md:right-[-3rem] max-md:h-56 max-md:w-56"
            aria-hidden="true"
          />
        </div>
      </Container>
    </section>
  );
}
