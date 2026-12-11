import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

const orbits = [
  { src: "/icons/hero-mark.svg", className: "hero__orbit hero__orbit--1" },
  { src: "/icons/hero-layers.svg", className: "hero__orbit hero__orbit--2" },
  { src: "/icons/hero-search-home.svg", className: "hero__orbit hero__orbit--3" },
  { src: "/icons/hero-search.svg", className: "hero__orbit hero__orbit--4" },
];

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <Image
        src="/images/hero-man.jpg"
        alt="A professional reviewing financing options on a laptop"
        fill
        priority
        sizes="(max-width: 48rem) 100vw, 56vw"
        className="hero__photo"
      />
      <div className="hero__shade" />
      <div className="hero__arc" aria-hidden="true">
        <svg viewBox="0 0 1200 360" fill="none">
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
        <span key={orbit.src} className={orbit.className} aria-hidden="true">
          <Image src={orbit.src} alt="" width={106} height={106} />
        </span>
      ))}
      <Container className="hero__content">
        <p className="hero__eyebrow">
          • One Platform. Multiple Financing Instruments. Unlimited Possibilities.
        </p>
        <h1 id="hero-title" className="type-hero">
          Capital for every stage
          <br />
          of <span>your journey.</span>
        </h1>
        <p className="hero__copy">
          Connect with lenders and investors. Access financing for your business,
          personal needs and growth ambitions.
        </p>
        <div className="hero__actions">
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
