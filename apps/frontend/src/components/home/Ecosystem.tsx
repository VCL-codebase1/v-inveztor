import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ProductMark } from "@/components/ui/ProductMark";

const points = [
  "Discover financing solutions aligned with your needs.",
  "Connect with prospective lenders and investment partners.",
  "Build financial profiles and understand creditworthiness.",
  "Explore business investment readiness through VFUNDS.",
];

export function Ecosystem() {
  return (
    <section
      className="relative flex min-h-[32rem] items-center overflow-hidden bg-[#10161c]"
      aria-labelledby="ecosystem-title"
    >
      <Image
        src="/images/handshake.jpg"
        alt="Two people shaking hands"
        fill
        sizes="100vw"
        className="object-cover object-[right_center]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,12,16,0.88)_0%,rgba(8,12,16,0.62)_42%,rgba(8,12,16,0.18)_100%)]" />
      <Container className="relative z-1 max-w-xl py-[var(--section-y)]">
        <ProductMark brand="vfunds" className="mb-3.5 [&_img]:h-[1.65rem] [&_img]:max-w-[7.5rem]" />
        <p className="type-eyebrow">A connected financial ecosystem</p>
        <h2 id="ecosystem-title" className="type-display mt-2.5 text-white">
          More than access to
          <br />
          capital. A clearer way
          <br />
          forward.
        </h2>
        <p className="mt-3.5 text-md leading-snug text-white/86">
          V-Inveztor brings financing opportunities, capital providers and financial
          intelligence together in one digital ecosystem.
        </p>
        <ul className="my-4 mb-5 grid gap-1.5 text-sm text-white/90">
          {points.map((point) => (
            <li key={point} className="flex gap-2 before:text-brand-bar before:content-['✓']">
              {point}
            </li>
          ))}
        </ul>
        <Button href="/signup" variant="light" arrow>
          Discover V-Inveztor
        </Button>
      </Container>
    </section>
  );
}
