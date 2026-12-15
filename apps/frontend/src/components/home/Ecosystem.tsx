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
    <section className="ecosystem" aria-labelledby="ecosystem-title">
      <Image
        src="/images/handshake.jpg"
        alt="Two people shaking hands"
        fill
        sizes="100vw"
        className="ecosystem__photo"
      />
      <div className="ecosystem__shade" />
      <Container className="ecosystem__content">
        <ProductMark brand="vfunds" className="ecosystem__mark" />
        <p className="type-eyebrow">A connected financial ecosystem</p>
        <h2 id="ecosystem-title" className="type-display">
          More than access to
          <br />
          capital. A clearer way
          <br />
          forward.
        </h2>
        <p>
          V-Inveztor brings financing opportunities, capital providers and financial
          intelligence together in one digital ecosystem.
        </p>
        <ul>
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <Button href="/signup" variant="light" arrow>
          Discover V-Inveztor
        </Button>
      </Container>
    </section>
  );
}
