"use client";

import Link from "next/link";
import { useState } from "react";
import { DashCard } from "@/components/dashboard/DashCard";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import {
  DASHBOARD_PRODUCTS,
  type DashboardProduct,
} from "@/lib/dashboard-data";
import { cn } from "@/lib/cn";

const productCardClass =
  "relative flex min-h-[9.75rem] cursor-pointer flex-col justify-between overflow-hidden rounded-[0.95rem] border border-[rgba(45,118,168,0.34)] bg-[rgba(10,30,62,0.78)] px-5 py-[1.15rem] text-left text-inherit no-underline transition hover:-translate-y-0.5 hover:border-[rgba(0,190,155,0.65)] hover:bg-[rgba(14,41,82,0.92)]";

export default function DashboardHomePage() {
  const [comingSoonProduct, setComingSoonProduct] =
    useState<DashboardProduct | null>(null);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-[clamp(2rem,3.6vw,2.85rem)] leading-[1.1] font-medium tracking-[-0.04em] text-white">
          Hello Victor
        </h1>
        <p className="mt-1.5 text-[0.925rem] leading-snug text-white/80">
          Pick a product to get started. You&apos;ll choose how you want to use it
          next.
        </p>
      </div>

      <DashCard className="mb-6 flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start">
        <div>
          <h2 className="text-[1.15rem] font-semibold text-white">Identity verified</h2>
          <p className="mt-1 text-[0.825rem] text-[#c5d0d8]/85">
            You can continue onboarding on any product
          </p>
        </div>
        <Pill variant="verified">Verified</Pill>
      </DashCard>

      <section className="grid grid-cols-3 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1" aria-label="Financing products">
        {DASHBOARD_PRODUCTS.map((product) => {
          const cardContent = (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex h-[1.85rem] items-center justify-center rounded-[0.45rem] bg-white px-2.5 py-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.logo}
                      alt={product.name}
                      className="h-[1.15rem] w-auto max-w-[5.5rem] object-contain"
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
            </>
          );

          if (product.available && product.href) {
            return (
              <Link key={product.id} href={product.href} className={productCardClass}>
                {cardContent}
              </Link>
            );
          }

          return (
            <button
              key={product.id}
              type="button"
              className={productCardClass}
              onClick={() => setComingSoonProduct(product)}
            >
              {cardContent}
            </button>
          );
        })}
      </section>

      {comingSoonProduct ? (
        <div
          className="fixed inset-0 z-60 grid place-items-center bg-[rgba(3,10,22,0.74)] p-4 backdrop-blur-[6px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="coming-soon-title"
          onClick={() => setComingSoonProduct(null)}
        >
          <div
            className="w-[min(100%,26rem)] rounded-2xl border border-brand/42 bg-[#0d2242] p-6 text-center shadow-[0_1.5rem_3.5rem_rgba(0,0,0,0.45)]"
            onClick={(e) => e.stopPropagation()}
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
                rounded="md"
                block
                onClick={() => setComingSoonProduct(null)}
              >
                Got it
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
