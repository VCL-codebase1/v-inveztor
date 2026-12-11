"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { faqs } from "@/lib/content";

export function Faq() {
  const [open, setOpen] = useState(0);

  return (
    <section className="faq vi-section" aria-labelledby="faq-title">
      <Container className="faq__grid">
        <div>
          <p className="type-eyebrow type-muted">Helpful information</p>
          <h2 id="faq-title" className="type-display">
            Questions people
            <br />
            ask before getting
            <br />
            started.
          </h2>
          <p className="faq__lead">
            Understand how the marketplace works and what to expect as you explore
            financing and investment options.
          </p>
          <div style={{ marginTop: "1.2rem" }}>
            <Button href="/help" arrow>
              Visit the Help Centre
            </Button>
          </div>
        </div>
        <div className="faq__list">
          {faqs.map((item, index) => {
            const expanded = open === index;
            return (
              <GlassCard key={item.q} className="faq-item">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? -1 : index)}
                >
                  <span>{item.q}</span>
                  <span aria-hidden="true">{expanded ? "×" : "+"}</span>
                </button>
                {expanded ? <p className="faq-item__body">{item.a}</p> : null}
              </GlassCard>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
