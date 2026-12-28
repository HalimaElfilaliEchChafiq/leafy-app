import Link from "next/link";
import { displayName, KIND_LABELS } from "@/core/catalog";
import { formatMad } from "@/core/pricing";
import type { StoreProduct } from "@/server/store";
import { ProductImage } from "./product-image";

const SIZES = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

export function ProductCard({ product, priority }: { product: StoreProduct; priority?: boolean }) {
  const cheapest = Math.min(...product.variants.map((v) => v.price));
  const several = new Set(product.variants.map((v) => v.price)).size > 1;
  const soldOut = product.variants.every((v) => v.stock === 0);
  return (
    <article className="group relative">
      <ProductImage
        id={product.id}
        format={product.variants[0]!.format}
        alt=""
        close
        sizes={SIZES}
        priority={priority}
      />
      <div className="mt-3 flex flex-col gap-0.5">
        <h3 className="text-lg leading-snug">
          <Link
            href={`/oils/${product.id}`}
            className="decoration-gold-ink underline-offset-4 group-hover:underline after:absolute after:inset-0"
          >
            {displayName(product)}
          </Link>
        </h3>
        <p className="text-xs text-soft">{KIND_LABELS[product.kind]}</p>
        <p className="mt-1 text-sm font-bold tabular-nums">
          {soldOut ? "Out of stock" : `${several ? "From " : ""}${formatMad(cheapest)}`}
        </p>
      </div>
    </article>
  );
}
