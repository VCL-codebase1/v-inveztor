import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { GlassCard } from '@/components/ui/GlassCard';
import { steps } from '@/lib/content';

export function HowItWorks() {
  return (
    <section
      className="relative overflow-hidden bg-surface py-[var(--section-y)]"
      aria-labelledby="how-title"
    >
      <Image
        src="/icons/ellipse-136.svg"
        alt=""
        width={772}
        height={341}
        className="pointer-events-none absolute top-5 left-[max(0rem,calc((100vw-var(--container-wide))/2-1rem))] z-0 h-auto w-[min(44rem,62vw)]"
        aria-hidden="true"
      />
      <Container className="relative z-1">
        <div className="mb-9 grid grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] items-end gap-8 pt-[clamp(1.75rem,3.5vw,2.75rem)] max-nav:grid-cols-1">
          <div>
            <p className="type-eyebrow type-muted">How it works</p>
            <h2 id="how-title" className="type-display mt-2.5">
              A clear journey from
              <br />
              application to funding.
            </h2>
          </div>
          <p className="max-w-sm justify-self-end text-md leading-normal text-text-muted max-nav:justify-self-start">
            Move through a guided process designed to support verification, assessment and financier
            matchmaking.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 max-nav:grid-cols-2 max-md:grid-cols-1">
          {steps.map((step) => (
            <GlassCard key={step.n} className="flex min-h-[8.25rem] items-start gap-3.5 px-5 py-5">
              <span className="shrink-0 text-2xl leading-tight font-medium tracking-[-0.04em] text-brand">
                {step.n}
              </span>
              <div>
                <h3 className="text-[1.02rem] leading-snug font-bold text-white">{step.title}</h3>
                <p className="mt-1.5 text-[0.84rem] leading-snug text-text-muted">{step.body}</p>
              </div>
            </GlassCard>
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Button href="/creditcheck" arrow>
            Explore Zurix AI
          </Button>
        </div>
      </Container>
    </section>
  );
}
