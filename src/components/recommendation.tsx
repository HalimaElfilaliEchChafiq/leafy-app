"use client";

import Link from "next/link";
import type { Language } from "@/core/catalog";
import { formatMad } from "@/core/pricing";
import type { ProductSummary } from "@/server/advisor/cards";
import { AddToCart } from "./add-to-cart";
import { ProductImage } from "./product-image";

type Props = {
  product: ProductSummary;
  reason: string;
  source: { href: string; label: string };
  notes?: string[];
  /** The customer's own answers that this oil meets. */
  matches?: string[];
  lang?: Language;
};

/** One recommended oil: what it is, why, and where that information comes from. */
export function RecommendationCard({
  product,
  reason,
  source,
  notes = [],
  matches = [],
  lang = "en",
}: Props) {
  return (
    <article className="grid grid-cols-[6.5rem_1fr] gap-4 border-t border-line py-5 sm:grid-cols-[8rem_1fr]">
      <ProductImage
        id={product.id}
        format={product.format}
        alt=""
        sizes="128px"
        className="self-start"
      />
      <div className="min-w-0">
        <h3 className="text-lg" lang={lang}>
          <Link href={`/oils/${product.id}`} className="hover:underline hover:underline-offset-4">
            {product.name}
          </Link>
        </h3>
        <p className="text-sm text-soft" dir="ltr">
          {product.formatLabel},{" "}
          <span className="font-bold text-ink tabular-nums">{formatMad(product.price)}</span>
        </p>
        <p className="mt-2 text-sm" lang={lang}>
          {reason}
        </p>
        {matches.length > 0 && (
          <p className="mt-1 text-sm text-soft">Matches your answers: {matches.join(", ")}</p>
        )}
        {notes.map((note) => (
          <p key={note} className="mt-2 border-s-2 border-warning-line ps-3 text-sm text-warning">
            {note}
          </p>
        ))}
        <p className="mt-1 text-xs" dir="ltr">
          <Link
            href={source.href}
            className="inline-block py-1.5 text-gold-ink underline underline-offset-4"
          >
            Source: {source.label}
          </Link>
        </p>
        <AddToCart
          tone="line"
          className="mt-1 max-w-56"
          disabled={!product.inStock}
          label={product.inStock ? "Add to cart" : "Out of stock"}
          line={{ kind: "product", productId: product.id, format: product.format, quantity: 1 }}
        />
      </div>
    </article>
  );
}
