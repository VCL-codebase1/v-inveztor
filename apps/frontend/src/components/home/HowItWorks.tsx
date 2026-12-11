import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { steps } from "@/lib/content";

export function HowItWorks() {
  return (
    <section className="how vi-section" aria-labelledby="how-title">
      <Image
        src="/icons/ellipse-136.svg"
        alt=""
        width={772}
        height={341}
        className="how__arc"
        aria-hidden="true"
      />
      <Container>
        <div className="how__head">
          <div>
            <p className="type-eyebrow type-muted">How it works</p>
            <h2 id="how-title" className="type-display">
              A clear journey from
              <br />
              application to funding.
            </h2>
          </div>
          <p>
            Move through a guided process designed to support verification,
            assessment and financier matchmaking.
          </p>
        </div>
        <div className="how__grid">
          {steps.map((step) => (
            <GlassCard key={step.n} className="step-card">
              <div className="step-card__top">
                <span className="step-card__num">{step.n}</span>
                <h3>{step.title}</h3>
              </div>
              <p>{step.body}</p>
            </GlassCard>
          ))}
        </div>
        <div className="how__cta">
          <Button href="/signup" arrow>
            Get Started
          </Button>
        </div>
      </Container>
    </section>
  );
}
