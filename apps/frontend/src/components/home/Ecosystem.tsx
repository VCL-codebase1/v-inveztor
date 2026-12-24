import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

const points = [
  'Discover financing solutions aligned with your needs.',
  'Connect with prospective lenders and investment partners.',
  'Build financial profiles and understand creditworthiness.',
  'Explore business investment readiness through VFUNDS.',
];

export function Ecosystem() {
  return (
    <section
      className="relative flex min-h-[clamp(28rem,52vw,37.5rem)] items-center overflow-hidden bg-[#10161c]"
      aria-labelledby="ecosystem-title"
    >
      <Image
        src="/images/handshake.jpg"
        alt="Two people shaking hands"
        fill
        sizes="100vw"
        className="object-cover object-[right_center] max-md:opacity-50"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,12,16,0.92)_0%,rgba(8,12,16,0.72)_42%,rgba(8,12,16,0.28)_100%)] max-md:bg-[linear-gradient(180deg,rgba(8,12,16,0.94)_0%,rgba(8,12,16,0.88)_100%)]" />
      <Container className="relative z-1 py-[var(--section-y)]">
        <div className="max-w-[34rem] max-md:max-w-none">
          <p className="type-eyebrow">A connected financial ecosystem</p>
          <h2 id="ecosystem-title" className="type-display mt-2.5 text-white">
            More than access to
            <br />
            capital. A clearer way
            <br />
            forward.
          </h2>
          <p className="mt-3.5 text-md leading-snug text-white/86">
            V-Inveztor brings financing opportunities, capital providers and financial intelligence
            together in one digital ecosystem.
          </p>
          <ul className="my-4 mb-5 grid gap-2 text-sm text-white/90">
            {points.map((point) => (
              <li
                key={point}
                className="flex gap-2 border-b border-white/10 pb-2 last:border-0 last:pb-0 before:text-brand-bar before:content-['✓']"
              >
                {point}
              </li>
            ))}
          </ul>
          <Button href="/signup" variant="light" arrow>
            Discover V-Inveztor
          </Button>
        </div>
      </Container>
    </section>
  );
}
