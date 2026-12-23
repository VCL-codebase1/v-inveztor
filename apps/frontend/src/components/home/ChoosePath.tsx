import Image from 'next/image';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { GlassCard } from '@/components/ui/GlassCard';
import { PathIcon } from '@/components/ui/PathIcon';
import { pathCards } from '@/lib/content';

export function ChoosePath() {
  return (
    <section
      className="relative overflow-hidden bg-navy py-[clamp(3.5rem,7vw,5.5rem)]"
      aria-labelledby="path-title"
    >
      <Image
        src="/icons/ellipse-136.svg"
        alt=""
        width={772}
        height={341}
        className="pointer-events-none absolute top-[-1.5rem] left-[-8%] h-auto w-[min(48rem,70%)] opacity-95 max-md:left-[-20%] max-md:w-[120%]"
        aria-hidden="true"
      />
      <Container className="relative z-1 grid grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] items-center gap-[clamp(1.5rem,4vw,3.5rem)] max-nav:grid-cols-1">
        <div className="max-w-[34rem]">
          <p className="type-kicker text-white">Choose your path</p>
          <h2 id="path-title" className="type-path-title mt-2">
            Capital works differently
            <br />
            for everyone.
          </h2>
          <p className="mt-4 max-w-lg text-lg leading-snug text-white max-md:text-base">
            Whether you&apos;re seeking finance, providing capital or building a business, start
            with the journey that matches your goals.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3.5 max-md:grid-cols-1">
          {pathCards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="block h-full text-inherit no-underline"
            >
              <GlassCard className="flex h-full min-h-[14.25rem] flex-col rounded-[1.15rem] bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(17,25,39,0.12)),var(--color-glass)] px-5 py-5 transition duration-180 hover:-translate-y-0.5 hover:border-[rgba(77,182,157,0.55)] max-md:min-h-0">
                <span className="mb-5 grid size-[3.15rem] place-items-center rounded-full border border-[rgba(180,198,210,0.28)] border-t-[rgba(236,244,248,0.72)] border-r-[rgba(180,198,210,0.18)] bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.08),transparent_55%)] text-[#e7eef3] shadow-[inset_0_0_0_0.0625rem_rgba(255,255,255,0.02)]">
                  <PathIcon name={card.icon} />
                </span>
                <h3 className="text-base leading-5 font-bold text-white">{card.title}</h3>
                <p className="mt-1.5 flex-1 text-md leading-[1.2rem] text-text-muted">
                  {card.body}
                </p>
                <span className="mt-4 text-md leading-[1.125rem] font-bold text-white">
                  {card.cta} ⟶
                </span>
              </GlassCard>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
