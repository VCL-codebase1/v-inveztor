import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { PathIcon } from "@/components/ui/PathIcon";
import { pathCards } from "@/lib/content";

export function ChoosePath() {
  return (
    <section className="path" aria-labelledby="path-title">
      <Image
        src="/icons/ellipse-136.svg"
        alt=""
        width={772}
        height={341}
        className="path__eclipse"
        aria-hidden="true"
      />
      <Container className="path__grid">
        <div>
          <p className="type-kicker">Choose your path</p>
          <h2 id="path-title" className="type-path-title">
            Capital works differently
            <br />
            for everyone.
          </h2>
          <p className="path__lead">
            Whether you&apos;re seeking finance, providing capital or building a
            business, start with the journey that matches your goals.
          </p>
        </div>
        <div className="path__cards">
          {pathCards.map((card) => (
            <Link key={card.title} href={card.href} className="path-card-link">
              <GlassCard className="path-card">
                <span className="path-card__icon">
                  <PathIcon name={card.icon} />
                </span>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
                <span className="path-card__cta">{card.cta} ⟶</span>
              </GlassCard>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
