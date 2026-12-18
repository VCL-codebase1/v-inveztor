import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

const orbits = [
  { src: "/icons/hero-mark.svg", className: "top-[38%] left-[7%] max-md:top-[18%] max-md:left-[4%]" },
  { src: "/icons/hero-layers.svg", className: "top-[7%] left-[31%] max-nav:top-[10%] max-md:top-[7%] max-md:left-[24%]" },
  { src: "/icons/hero-search-home.svg", className: "top-[7%] left-[61%] max-nav:top-[10%] max-md:top-[7%] max-md:left-[62%]" },
  { src: "/icons/hero-search.svg", className: "top-[18%] right-[6.5%] max-md:top-[18%] max-md:right-[4%]" },
];

export function Hero() {
  return (
    <section
      className="relative isolate min-h-[clamp(32rem,78vh,46rem)] overflow-hidden bg-ink max-md:min-h-auto"
      aria-labelledby="hero-title"
    >
      <Image
        src="/images/hero-man.jpg"
        alt="A professional reviewing financing options on a laptop"
        fill
        priority
        sizes="(max-width: 48rem) 100vw, 56vw"
        className="z-0 !right-0 !left-auto !w-[56%] object-cover object-[right_bottom] max-md:!w-full max-md:object-[92%_bottom] max-md:opacity-88"
      />
      <div className="pointer-events-none absolute inset-0 z-1 bg-[linear-gradient(90deg,rgba(0,6,7,0.98)_0%,rgba(0,6,7,0.78)_38%,rgba(0,6,7,0.22)_64%,rgba(0,6,7,0.02)_100%),linear-gradient(180deg,rgba(0,6,7,0.18)_0%,rgba(0,6,7,0)_52%,rgba(0,6,7,0.28)_100%)]" />
      <div
        className="pointer-events-none absolute top-5.5 left-1/2 z-2 h-[clamp(12rem,28vw,20rem)] w-[min(72rem,92%)] -translate-x-1/2"
        aria-hidden="true"
      >
        <svg viewBox="0 0 1200 360" fill="none" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id="heroArcStroke" x1="600" y1="20" x2="600" y2="340" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4DB69D" />
              <stop offset="0.4" stopColor="rgba(77, 182, 157, 0)" />
            </linearGradient>
            <filter id="heroArcGlow" x="-30%" y="-60%" width="160%" height="220%">
              <feDropShadow dx="0" dy="-11" stdDeviation="22" floodColor="#4DB69D" floodOpacity="0.85" />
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
          className={`absolute z-3 size-[clamp(3.25rem,6vw,5.25rem)] rounded-full drop-shadow-[0_0.6rem_1.1rem_rgba(0,0,0,0.28)] max-md:hidden ${orbit.className}`}
          aria-hidden="true"
        >
          <Image src={orbit.src} alt="" width={106} height={106} className="h-full w-full" />
        </span>
      ))}
      <Container className="relative z-4 flex flex-col items-center pt-[clamp(7.5rem,16vw,11.5rem)] pb-[clamp(4rem,8vw,6.5rem)] text-center max-md:pt-10">
        <p className="mb-4 max-w-[22rem] text-[clamp(0.78rem,1.2vw,0.9375rem)] leading-5 font-semibold text-gold max-md:max-w-full">
          • One Platform. Multiple Financing Instruments. Unlimited Possibilities.
        </p>
        <h1 id="hero-title" className="type-hero">
          Capital for every stage
          <br />
          of <span className="text-brand">your journey.</span>
        </h1>
        <p className="mt-4 max-w-xl text-[clamp(0.92rem,1.2vw,1.05rem)] leading-snug text-white/92">
          Connect with lenders and investors. Access financing for your business,
          personal needs and growth ambitions.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button href="/signup" arrow>
            Find funding
          </Button>
          <Button href="/signup" variant="secondary">
            Become a financier
          </Button>
        </div>
      </Container>
    </section>
  );
}
