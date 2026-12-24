'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { GlassCard } from '@/components/ui/GlassCard';
import { faqs } from '@/lib/content';

export function Faq() {
  const [open, setOpen] = useState(0);

  return (
    <section className="bg-surface py-[var(--section-y)]" aria-labelledby="faq-title">
      <Container className="grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] items-start gap-[clamp(1.5rem,4vw,3.5rem)] max-nav:grid-cols-1">
        <div>
          <p className="type-eyebrow type-muted">Helpful information</p>
          <h2 id="faq-title" className="type-display mt-2.5">
            Questions people
            <br />
            ask before getting
            <br />
            started.
          </h2>
          <p className="mt-3.5 max-w-sm text-md leading-snug text-text-muted">
            Understand how the marketplace works and what to expect as you explore financing and
            investment options.
          </p>
          <div className="mt-5">
            <Button href="/help" arrow className="max-sm:whitespace-normal">
              Visit the Help Centre
            </Button>
          </div>
        </div>
        <div className="grid gap-2.5">
          {faqs.map((item, index) => {
            const expanded = open === index;
            return (
              <GlassCard key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? -1 : index)}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent px-4 py-4 text-left text-[0.95rem] font-bold text-white"
                >
                  <span className="min-w-0">{item.q}</span>
                  <span className="shrink-0" aria-hidden="true">
                    {expanded ? '×' : '+'}
                  </span>
                </button>
                {expanded ? (
                  <p className="px-4 pb-4 text-[0.86rem] leading-snug text-text-muted">{item.a}</p>
                ) : null}
              </GlassCard>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
