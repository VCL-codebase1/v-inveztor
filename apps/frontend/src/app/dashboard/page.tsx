"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DashCard } from "@/components/dashboard/DashCard";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import {
  DASHBOARD_PRODUCTS,
  type DashboardProduct,
} from "@/lib/dashboard-data";
import { cn } from "@/lib/cn";
import { loadDraft } from "@/lib/idf-vendor-onboarding";

const productCardClass =
  "relative flex min-h-[9.25rem] cursor-pointer flex-col justify-between overflow-hidden rounded-[0.95rem] border border-[rgba(45,118,168,0.34)] bg-[rgba(10,30,62,0.78)] px-4 py-4 text-left text-inherit no-underline transition hover:-translate-y-0.5 hover:border-[rgba(0,190,155,0.65)] hover:bg-[rgba(14,41,82,0.92)] sm:min-h-[9.75rem] sm:px-5 sm:py-[1.15rem]";

const IDF_ROLES = [
  {
    id: "vendor",
    title: "Vendor",
    description: "I want to finance my invoices",
  },
  {
    id: "financier",
    title: "Financier",
    description: "I want to fund invoices",
  },
] as const;

const FINANCIER_TYPES = [
  {
    id: "individual",
    title: "Financier (Individual)",
    description: "I invest in my personal capacity",
    href: "/onboarding/idf/financier/individual",
  },
  {
    id: "corporate",
    title: "Financier (Corporate)",
    description: "I invest through a company",
    href: "/onboarding/idf/financier/corporate",
  },
] as const;

export default function DashboardHomePage() {
  const router = useRouter();
  const [comingSoonProduct, setComingSoonProduct] =
    useState<DashboardProduct | null>(null);
  const [idfOpen, setIdfOpen] = useState(false);
  const [financierOpen, setFinancierOpen] = useState(false);

  function handleProductClick(product: DashboardProduct) {
    if (product.id === "idf") {
      setIdfOpen(true);
      return;
    }
    setComingSoonProduct(product);
  }

  function handleIdfRole(roleId: (typeof IDF_ROLES)[number]["id"]) {
    setIdfOpen(false);
    if (roleId === "vendor") {
      // Already onboarded vendors go straight to their IDF portal.
      router.push(loadDraft()?.submitted ? "/vendors/dashboard" : "/onboarding/idf/vendor");
      return;
    }
    setFinancierOpen(true);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0">
        <div className="mb-4 sm:mb-6">
          <h1 className="text-[clamp(1.7rem,7vw,2.85rem)] leading-[1.1] font-medium tracking-[-0.04em] text-white">
            Hello Victor
          </h1>
          <p className="mt-1.5 text-[0.875rem] leading-snug text-white/80 sm:text-[0.925rem]">
            Pick a product to get started. You&apos;ll choose how you want to use it
            next.
          </p>
        </div>

        <DashCard className="mb-4 flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start sm:mb-6">
          <div>
            <h2 className="text-[1.15rem] font-semibold text-white">Identity verified</h2>
            <p className="mt-1 text-[0.825rem] text-[#c5d0d8]/85">
              You can continue onboarding on any product
            </p>
          </div>
          <Pill variant="verified">Verified</Pill>
        </DashCard>
      </div>

      <section
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-8"
        aria-label="Financing products"
      >
        <div className="grid grid-cols-4 gap-3 sm:gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {DASHBOARD_PRODUCTS.map((product) => (
            <button
              key={product.id}
              type="button"
              className={productCardClass}
              onClick={() => handleProductClick(product)}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex h-[1.85rem] items-center justify-center rounded-[0.45rem] bg-white px-2.5 py-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.logo}
                      alt={product.name}
                      className="h-[1.15rem] w-auto max-w-[5.5rem] object-contain"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <span
                    className={cn(
                      "rounded-full bg-white/8 px-2.5 py-1 text-[0.68rem] font-medium text-white/78",
                      product.available && "bg-brand/16 text-brand-bar",
                    )}
                  >
                    {product.available ? "Available now" : "Coming soon"}
                  </span>
                </div>

                <h3 className="mt-3.5 text-[0.95rem] font-semibold text-white">{product.name}</h3>
                <p className="mt-1 text-[0.76rem] leading-snug text-[#c5d0d8]/80">
                  {product.description}
                </p>
              </div>

              <span className="mt-3.5 inline-flex items-center gap-1 text-[0.78rem] font-semibold text-brand">
                {product.available ? "Get started" : "Coming soon"} ↗
              </span>
            </button>
          ))}
        </div>
      </section>

      {idfOpen ? (
        <div
          className="fixed inset-0 z-60 grid place-items-end bg-[rgba(3,10,22,0.74)] p-0 sm:place-items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="idf-role-title"
          onClick={() => setIdfOpen(false)}
        >
          <div
            className="w-full rounded-t-[1.15rem] border border-[rgba(45,118,168,0.45)] bg-[#0d2242] p-5 shadow-[0_1.5rem_3.5rem_rgba(0,0,0,0.45)] sm:w-[min(100%,26.5rem)] sm:rounded-[1.15rem] sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="idf-role-title" className="text-[1.35rem] font-semibold text-white">
              IDF
            </h3>
            <p className="mt-1 text-[0.9rem] text-white/82">How do you want to use it?</p>
            <div className="mt-4 grid gap-3">
              {IDF_ROLES.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  className="cursor-pointer rounded-[var(--radius-cta)] border border-transparent bg-[#16325a] px-4 py-3.5 text-left transition hover:border-brand/45 hover:bg-[#1b3b68]"
                  onClick={() => handleIdfRole(role.id)}
                >
                  <span className="block text-[0.95rem] font-semibold text-white">
                    {role.title}
                  </span>
                  <span className="mt-0.5 block text-[0.8rem] text-white/78">
                    {role.description}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="mt-4 inline-flex min-h-11 min-w-11 cursor-pointer items-center border-0 bg-transparent px-0 py-2 text-[0.88rem] font-semibold text-brand"
              onClick={() => setIdfOpen(false)}
            >
              Close
            </button>
          </div>
        </div>
      ) : null}

      {financierOpen ? (
        <div
          className="fixed inset-0 z-60 grid place-items-end bg-[rgba(3,10,22,0.74)] p-0 sm:place-items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="idf-financier-title"
          onClick={() => setFinancierOpen(false)}
        >
          <div
            className="w-full rounded-t-[1.15rem] border border-[rgba(45,118,168,0.45)] bg-[#0d2242] p-5 shadow-[0_1.5rem_3.5rem_rgba(0,0,0,0.45)] sm:w-[min(100%,26.5rem)] sm:rounded-[1.15rem] sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="idf-financier-title" className="text-[1.35rem] font-semibold text-white">
              Financier
            </h3>
            <p className="mt-1 text-[0.9rem] text-white/82">
              Choose how you want to invest
            </p>
            <div className="mt-4 grid gap-3">
              {FINANCIER_TYPES.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  className="cursor-pointer rounded-[var(--radius-cta)] border border-transparent bg-[#16325a] px-4 py-3.5 text-left transition hover:border-brand/45 hover:bg-[#1b3b68]"
                  onClick={() => {
                    setFinancierOpen(false);
                    router.push(type.href);
                  }}
                >
                  <span className="block text-[0.95rem] font-semibold text-white">
                    {type.title}
                  </span>
                  <span className="mt-0.5 block text-[0.8rem] text-white/78">
                    {type.description}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="mt-4 inline-flex min-h-11 min-w-11 cursor-pointer items-center border-0 bg-transparent px-0 py-2 text-[0.88rem] font-semibold text-brand"
              onClick={() => setFinancierOpen(false)}
            >
              Close
            </button>
          </div>
        </div>
      ) : null}

      {comingSoonProduct ? (
        <div
          className="fixed inset-0 z-60 grid place-items-end bg-[rgba(3,10,22,0.74)] p-0 sm:place-items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="coming-soon-title"
          onClick={() => setComingSoonProduct(null)}
        >
          <div
            className="w-full rounded-t-[1.15rem] border border-brand/42 bg-[#0d2242] p-5 text-center shadow-[0_1.5rem_3.5rem_rgba(0,0,0,0.45)] sm:w-[min(100%,26rem)] sm:rounded-[1.15rem] sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 inline-flex items-center justify-center rounded-[0.55rem] bg-white px-3.5 py-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={comingSoonProduct.logo}
                alt={comingSoonProduct.name}
                className="h-[1.4rem] w-auto"
              />
            </div>
            <h3 id="coming-soon-title" className="text-[1.2rem] font-semibold text-white">
              {comingSoonProduct.name} is coming soon
            </h3>
            <p className="mt-1.5 text-[0.86rem] leading-normal text-[#c5d0d8]/88">
              We&apos;re currently rolling out {comingSoonProduct.name} on the
              V-Inveztor marketplace. You can start right now with{" "}
              <strong>IDF (Invoice Discounting Facility)</strong>.
            </p>
            <div className="mt-5">
              <Button
                type="button"
                variant="accent"
                size="md"
                rounded="cta"
                block
                onClick={() => setComingSoonProduct(null)}
              >
                Got it
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
