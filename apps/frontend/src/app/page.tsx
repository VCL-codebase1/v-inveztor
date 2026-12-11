import { SiteShell } from "@/components/layout/SiteShell";
import { ChoosePath } from "@/components/home/ChoosePath";
import { Ecosystem } from "@/components/home/Ecosystem";
import { Faq } from "@/components/home/Faq";
import { FinancingProducts } from "@/components/home/FinancingProducts";
import { FundingFinder } from "@/components/home/FundingFinder";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { MarketplaceStrip } from "@/components/home/MarketplaceStrip";
import { VeriChek } from "@/components/home/VeriChek";

export default function HomePage() {
  return (
    <SiteShell>
      <Hero />
      <MarketplaceStrip />
      <ChoosePath />
      <FundingFinder />
      <FinancingProducts />
      <Ecosystem />
      <VeriChek />
      <HowItWorks />
      <Faq />
    </SiteShell>
  );
}
