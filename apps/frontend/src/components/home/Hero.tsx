import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

const orbits = [
  {
    src: '/icons/hero-mark.svg',
    className: 'top-[38%] left-[7%] max-md:top-[16%] max-md:left-[3%]',
  },
  {
    src: '/icons/hero-layers.svg',
    className: 'top-[7%] left-[31%] max-nav:top-[9%] max-md:top-[6%] max-md:left-[22%]',
  },
  {
    src: '/icons/hero-search-home.svg',
    className: 'top-[7%] left-[61%] max-nav:top-[9%] max-md:top-[6%] max-md:left-[60%]',
  },
  {
    src: '/icons/hero-search.svg',
    className: 'top-[18%] right-[6.5%] max-md:top-[16%] max-md:right-[3%]',
  },
];

export function Hero() {
  return (
    <section
      className="relative isolate min-h-[clamp(30rem,72vh,54.9375rem)] overflow-hidden bg-ink max-md:min-h-[min(34rem,92dvh)]"
      aria-labelledby="hero-title"
    >
      <Image
        src="/images/hero-man.jpg"
        alt="A professional reviewing financing options on a laptop"
        fill
        priority
        sizes="(max-width: 48rem) 100vw, 58vw"
        className="z-0 !right-0 !left-auto !w-[58%] object-cover object-[right_bottom] max-md:!w-full max-md:object-[88%_bottom] max-md:opacity-80"
      />
      <div className="pointer-events-none absolute inset-0 z-1 bg-[linear-gradient(90deg,rgba(0,6,7,0.98)_0%,rgba(0,6,7,0.82)_36%,rgba(0,6,7,0.28)_62%,rgba(0,6,7,0.04)_100%),linear-gradient(180deg,rgba(0,6,7,0.2)_0%,rgba(0,6,7,0)_48%,rgba(0,6,7,0.32)_100%)] max-md:bg-[linear-gradient(180deg,rgba(0,6,7,0.55)_0%,rgba(0,6,7,0.78)_42%,rgba(0,6,7,0.94)_100%)]" />
      <div
        className="pointer-events-none absolute top-4 left-1/2 z-2 h-[clamp(11rem,26vw,19rem)] w-[min(72rem,94%)] -translate-x-1/2 max-md:top-2 max-md:h-[9.5rem]"
        aria-hidden="true"
      >
        <svg viewBox="0 0 1200 360" fill="none" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient
              id="heroArcStroke"
              x1="600"
              y1="20"
              x2="600"
              y2="340"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#4DB69D" />
              <stop offset="0.4" stopColor="rgba(77, 182, 157, 0)" />
            </linearGradient>
            <filter id="heroArcGlow" x="-30%" y="-60%" width="160%" height="220%">
              <feDropShadow
                dx="0"
                dy="-11"
                stdDeviation="22"
                floodColor="#4DB69D"
                floodOpacity="0.85"
              />
            </filter>
          </defs>
          <path
            d="M40 330 C 210 28, 990 28, 1160 330"
            stroke="url(#heroArcStroke)"
            strokeWidth="4"
            filter="url(#heroArcGlow)"
          />
        </svg>
      </div>
      {orbits.map((orbit) => (
        <span
          key={orbit.src}
          className={`absolute z-3 size-[clamp(3.25rem,6vw,5.25rem)] rounded-full drop-shadow-[0_0.6rem_1.1rem_rgba(0,0,0,0.28)] max-md:size-[3rem] ${orbit.className}`}
          aria-hidden="true"
        >
          <Image src={orbit.src} alt="" width={106} height={106} className="h-full w-full" />
        </span>
      ))}
      <Container className="relative z-4 flex flex-col items-center pt-[clamp(6.5rem,14vw,12.5rem)] pb-[clamp(3.5rem,7vw,6rem)] text-center max-md:pt-[7.5rem] max-md:pb-12">
        <p className="mb-4 max-w-[36rem] text-[clamp(0.78rem,1.15vw,0.9375rem)] leading-5 font-semibold text-gold max-md:mb-3 max-md:max-w-[20rem]">
          • One Platform. Multiple Financing Instruments. Unlimited Possibilities.
        </p>
        <h1 id="hero-title" className="type-hero max-w-[18ch] max-md:max-w-[14ch]">
          Capital for every stage
          <br />
          of <span className="text-brand">your journey.</span>
        </h1>
        <p className="mt-4 max-w-[34rem] text-[clamp(0.9rem,1.15vw,1.05rem)] leading-snug text-white/92 max-md:mt-3 max-md:max-w-[22rem] max-md:text-[0.9rem]">
          Connect with lenders and investors. Access financing for your business, personal needs and
          growth ambitions.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3 max-md:mt-5 max-md:w-full max-md:flex-col max-md:items-stretch sm:flex-row">
          <Button href="/signup" arrow className="max-md:min-h-11">
            Find funding
          </Button>
          <Button href="/signup" variant="secondary" className="max-md:min-h-11">
            Become a financier
          </Button>
        </div>
      </Container>
    </section>
  );
}
