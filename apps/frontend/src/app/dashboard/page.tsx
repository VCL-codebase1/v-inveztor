"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  DASHBOARD_PRODUCTS,
  type DashboardProduct,
} from "@/lib/dashboard-data";
import { cn } from "@/lib/cn";

export default function DashboardHomePage() {
  const [comingSoonProduct, setComingSoonProduct] =
    useState<DashboardProduct | null>(null);

  return (
    <>
      <div className="dash__header">
        <h1 className="dash__greeting">Hello Victor</h1>
        <p className="dash__subtitle">
          Pick a product to get started. You'll choose how you want to use it
          next.
        </p>
      </div>

      <div className="dash-card dash-card--beam dash-banner">
        <div className="dash-card__inner">
          <h2>Identity verified</h2>
          <p>You can continue onboarding on any product</p>
        </div>
        <div className="dash-card__inner">
          <span className="dash-pill dash-pill--verified">Verified</span>
        </div>
      </div>

      <section className="dash-products" aria-label="Financing products">
        {DASHBOARD_PRODUCTS.map((product) => {
          const cardContent = (
            <>
              <div>
                <div className="dash-product-card__top">
                  <div className="dash-product-card__logo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={product.logo} alt={product.name} />
                  </div>
                  <span
                    className={cn(
                      "dash-product-card__tag",
                      product.available && "dash-product-card__tag--live",
                    )}
                  >
                    {product.available ? "Available now" : "Coming soon"}
                  </span>
                </div>

                <h3 className="dash-product-card__title">{product.name}</h3>
                <p className="dash-product-card__desc">{product.description}</p>
              </div>

              <span className="dash-product-card__cta">
                {product.available ? "Get started" : "Coming soon"} ↗
              </span>
            </>
          );

          if (product.available && product.href) {
            return (
              <Link
                key={product.id}
                href={product.href}
                className="dash-product-card"
              >
                {cardContent}
              </Link>
            );
          }

          return (
            <button
              key={product.id}
              type="button"
              className="dash-product-card"
              onClick={() => setComingSoonProduct(product)}
            >
              {cardContent}
            </button>
          );
        })}
      </section>

      {comingSoonProduct ? (
        <div
          className="dash-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="coming-soon-title"
          onClick={() => setComingSoonProduct(null)}
        >
          <div className="dash-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dash-modal__logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={comingSoonProduct.logo} alt={comingSoonProduct.name} />
            </div>
            <h3 id="coming-soon-title">{comingSoonProduct.name} is coming soon</h3>
            <p>
              We're currently rolling out {comingSoonProduct.name} on the
              V-Inveztor marketplace. You can start right now with{" "}
              <strong>IDF (Invoice Discounting Facility)</strong>.
            </p>
            <div className="dash-modal__actions">
              <Button
                type="button"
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