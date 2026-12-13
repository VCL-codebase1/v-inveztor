import Image from "next/image";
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
      <div className="products__stage">
        <div className="products__glow" aria-hidden="true" />
        <Image
          src="/images/products/ellipse-up.png"
          alt=""
          width={1024}
          height={472}
          className="products__arc products__arc--up"
          aria-hidden="true"
        />
        <Image
          src="/images/products/ellipse-down.png"
          alt=""
          width={1024}
          height={421}
          className="products__arc products__arc--down"
          aria-hidden="true"
        />

        <Container className="products__inner">
          <div className="products__intro">
            <p className="products__eyebrow">Our financing products</p>
            <h2 id="products-title" className="products__title">
              One marketplace. Multiple ways to
              <br />
              move forward.
            </h2>
            <p className="products__lede">
              Explore financing instruments designed around different needs, from
              everyday liquidity to productive assets and business expansion.
            </p>
          </div>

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
        </Container>
      </div>
    </section>
  );
}
