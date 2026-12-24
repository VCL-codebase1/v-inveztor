import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { GlassCard } from '@/components/ui/GlassCard';
import { ProductMark } from '@/components/ui/ProductMark';
import { products } from '@/lib/content';

const productRows = [
  products.slice(0, 2),
  products.slice(2, 5),
  products.slice(5, 9),
  products.slice(9, 12),
  products.slice(12),
];

export function FinancingProducts() {
  return (
    <section
      className="relative overflow-hidden bg-surface py-[var(--section-y)]"
      id="products"
      aria-labelledby="products-title"
    >
      <div className="relative isolate">
        <div
          className="pointer-events-none absolute top-[48%] left-1/2 z-0 h-[min(56rem,100vw)] w-[min(72rem,130vw)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(77,182,157,0.24)_0%,rgba(77,182,157,0.1)_32%,rgba(77,182,157,0)_68%)]"
          aria-hidden="true"
        />
        <Image
          src="/images/products/ellipse-up.png"
          alt=""
          width={1024}
          height={472}
          className="pointer-events-none absolute top-[clamp(7.5rem,18vw,12.5rem)] left-1/2 z-2 h-auto w-[min(100rem,155vw)] max-w-none -translate-x-1/2 select-none max-nav:top-[clamp(8rem,20vw,11rem)] max-nav:w-[min(92rem,170vw)] max-md:top-[9.5rem] max-md:w-[240vw] max-[30rem]:top-44 max-[30rem]:w-[280vw]"
          aria-hidden="true"
        />
        <Image
          src="/images/products/ellipse-down.png"
          alt=""
          width={1024}
          height={421}
          className="pointer-events-none absolute bottom-[clamp(3.5rem,6vw,5.5rem)] left-1/2 z-2 h-auto w-[min(100rem,155vw)] max-w-none -translate-x-1/2 select-none max-nav:w-[min(92rem,170vw)] max-md:bottom-[5.5rem] max-md:w-[240vw] max-[30rem]:w-[280vw]"
          aria-hidden="true"
        />

        <Container className="relative z-1">
          <div className="relative z-3 mx-auto max-w-[46rem] text-center max-md:max-w-full">
            <p className="text-[0.9375rem] leading-4 font-bold tracking-[0.125rem] text-white uppercase">
              Our financing products
            </p>
            <h2
              id="products-title"
              className="mt-3.5 text-center text-[clamp(1.85rem,5.2vw,3.75rem)] leading-[1.02] font-medium tracking-[-0.06em] text-white max-md:leading-[1.08]"
            >
              One marketplace.
              <br />
              Multiple ways to move
              <br className="max-md:hidden" /> forward.
            </h2>
            <p className="mx-auto mt-4 max-w-[38rem] text-center text-[1.0625rem] leading-[1.3529] text-white max-md:max-w-[34rem] max-md:text-[0.9375rem] max-md:leading-snug">
              Explore financing instruments designed around different needs, from everyday liquidity
              to productive assets and business expansion.
            </p>
          </div>

          <div className="relative z-1 mt-[clamp(2.5rem,5vw,4rem)] grid gap-3.5 max-md:mt-9 max-md:gap-3">
            {productRows.map((row) => (
              <div
                className="flex flex-wrap justify-center gap-3.5 max-md:gap-3"
                key={row[0]!.title}
              >
                {row.map((product) => (
                  <article
                    key={product.title}
                    className="w-[min(100%,16.4rem)] max-nav:w-[min(100%,14.75rem)] max-md:w-[calc(50%-0.4rem)] max-[30rem]:w-full"
                  >
                    <GlassCard className="min-h-[10.4rem] w-full px-4 pt-4 pb-[1.05rem] transition duration-180 hover:-translate-y-0.5 hover:border-[rgba(77,182,157,0.35)] max-md:min-h-0">
                      <ProductMark brand={product.brand} />
                      <h3 className="mt-2.5 text-[0.98rem] font-bold text-white">
                        {product.title}
                      </h3>
                      {product.approval === 'planned' && (
                        <p className="mt-1.5 text-[0.8rem] font-semibold text-[#5bc8af]">Planned</p>
                      )}
                      <p className="mt-1.5 text-[0.8rem] leading-snug text-text-muted">
                        {product.body}
                      </p>
                    </GlassCard>
                  </article>
                ))}
              </div>
            ))}
          </div>

          <div className="relative z-3 mt-[clamp(1.75rem,4vw,2.75rem)] flex justify-center">
            <Button
              href="/financing-solutions"
              variant="dark"
              arrow
              className="max-sm:max-w-full max-sm:whitespace-normal"
            >
              Explore all financing solutions
            </Button>
          </div>
        </Container>
      </div>
    </section>
  );
}
