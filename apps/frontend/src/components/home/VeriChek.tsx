import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { CreditGauge } from "@/components/ui/CreditGauge";
import { ProductMark } from "@/components/ui/ProductMark";

export function VeriChek() {
  return (
    <section className="insight" aria-labelledby="insight-title">
      <Image
        src="/images/finance-desk.jpg"
        alt=""
        fill
        sizes="(max-width: 72rem) 100vw, 60vw"
        className="insight__photo"
      />
      <div className="insight__shade" />
      <Container className="insight__grid">
        <div className="insight__content">
          <ProductMark brand="verichek" className="insight__mark" />
          <p className="type-eyebrow">Financial intelligence</p>
          <h2 id="insight-title" className="type-display">
            Make your next financial
            <br />
            move with more
            <br />
            insight.
          </h2>
          <p className="insight__copy">
            VERI-CHEK is an integrated automated credit assessment and financial
            intelligence module that enables SMEs, corporates and financiers to
            evaluate financial health, creditworthiness and borrowing capacity.
          </p>
          <div className="insight__stats">
            <div>
              <strong>740/1,000</strong>
              <span>Illustrative score</span>
            </div>
            <div>
              <strong>5</strong>
              <span>Assessment indicators</span>
            </div>
            <div>
              <strong>360°</strong>
              <span>Financial profile view</span>
            </div>
          </div>
          <Button href="/creditcheck" arrow>
            Explore Yaris-AI 
          </Button>
        </div>

        <div className="insight__visual">
          <CreditGauge value={550} />
          <div className="insight__orb" aria-hidden="true" />
        </div>
      </Container>
    </section>
  );
}