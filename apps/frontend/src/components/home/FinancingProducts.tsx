import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { ProductMark } from "@/components/ui/ProductMark";
import { products } from "@/lib/content";

const productRows = [
  products.slice(0, 2),
  products.slice(2, 5),
  products.slice(5, 9),
  products.slice(9, 12),
  products.slice(12),
];

export function FinancingProducts() {
  return (
    <section className="products" id="products" aria-labelledby="products-title">
      <Container>
        <div className="products__intro">
          <p className="type-eyebrow type-muted">Our financing products</p>
          <h2 id="products-title" className="type-display">
            One marketplace. Multiple ways to
            <br />
            move forward.
          </h2>
          <p>
            Explore financing instruments designed around different needs, from
            everyday liquidity to productive assets and business expansion.
          </p>
        </div>
        <div className="products__stage">
          <svg className="products__arc" viewBox="0 0 1100 420" aria-hidden="true">
            <defs>
              <linearGradient id="productArc" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4DB69D" />
                <stop offset="70%" stopColor="rgba(77,182,157,0)" />
              </linearGradient>
            </defs>
            <path
              d="M40 300 C 240 20, 860 20, 1060 300"
              fill="none"
              stroke="url(#productArc)"
              strokeWidth="3"
            />
          </svg>
          <div className="product-grid">
            {productRows.map((row) => (
              <div className="product-row" key={row[0].title}>
                {row.map((product) => (
                  <Link key={product.title} href="/financing-solutions">
                    <GlassCard className="product-card">
                      <ProductMark brand={product.brand} />
                      <h3>{product.title}</h3>
                      <p>{product.body}</p>
                    </GlassCard>
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <div className="products__more">
            <Button href="/financing-solutions" variant="dark" arrow>
              Explore all financing solutions
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
