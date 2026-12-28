"use client";

import Image from "next/image";
import { useActionState, useMemo, useState } from "react";
import { displayName, KIND_LABELS } from "@/core/catalog";
import { searchProducts } from "@/core/search";
import { productImage } from "@/lib/images";
import { saveVariantAction, setOnSaleAction } from "@/server/admin-actions";
import type { StoreProduct, Variant } from "@/server/store";

const LOW_STOCK = 5;
const CELL = "w-20 rounded-md border border-line bg-paper px-2 py-1.5 text-right tabular-nums";

function VariantForm({ product, variant }: { product: StoreProduct; variant: Variant }) {
  const [state, action, pending] = useActionState(saveVariantAction, {});
  const name = `${displayName(product)}, ${variant.label}`;
  return (
    <form action={action} className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1">
      <input type="hidden" name="productId" value={product.id} />
      <input type="hidden" name="format" value={variant.format} />
      <input type="hidden" name="seenStock" value={variant.stock} />
      <span className="w-48">{variant.label}</span>
      <label className="flex items-center gap-2">
        <input
          key={`p${variant.price}`}
          name="price"
          type="number"
          min={1}
          inputMode="numeric"
          required
          defaultValue={variant.price}
          aria-label={`Price of ${name}`}
          className={CELL}
        />
        MAD
      </label>
      <label className="flex items-center gap-2">
        <input
          key={`s${variant.stock}`}
          name="stock"
          type="number"
          min={0}
          inputMode="numeric"
          required
          defaultValue={variant.stock}
          aria-label={`Stock of ${name}`}
          className={CELL}
        />
        <span className={variant.stock <= LOW_STOCK ? "font-bold text-warning" : ""}>
          {variant.stock <= LOW_STOCK ? "low" : "in stock"}
        </span>
      </label>
      <button
        type="submit"
        disabled={pending}
        aria-label={`Save ${name}`}
        className="min-h-9 rounded-sm border border-forest px-3 font-bold transition-colors hover:bg-forest hover:text-ivory disabled:opacity-50"
      >
        Save
      </button>
      <span role="status" className={state.error ? "text-danger" : "text-success"}>
        {pending ? "" : (state.error ?? state.ok)}
      </span>
    </form>
  );
}

function OnSaleForm({ product }: { product: StoreProduct }) {
  const [state, action, pending] = useActionState(setOnSaleAction, {});
  const name = displayName(product);
  return (
    <form action={action}>
      <input type="hidden" name="productId" value={product.id} />
      <input type="hidden" name="active" value={product.active ? "no" : "yes"} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`${product.active ? "Take" : "Put"} ${name} ${product.active ? "off sale" : "on sale"}`}
        className="min-h-9 underline decoration-line underline-offset-4 hover:decoration-current disabled:opacity-50"
      >
        {product.active ? "Take off sale" : "Put on sale"}
      </button>
      <span role="status" className="sr-only">
        {state.error ?? state.ok}
      </span>
    </form>
  );
}

export function ProductsTable({ products }: { products: StoreProduct[] }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => searchProducts(products, query), [products, query]);
  return (
    <>
      <label className="mt-6 block">
        <span className="sr-only">Search products</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products"
          className="field w-64 placeholder:text-soft"
        />
      </label>
      <ul className="mt-4 border-t border-forest text-sm">
        {shown.map((product) => (
          <li
            key={product.id}
            className="grid gap-x-6 gap-y-2 border-b border-line py-3 lg:grid-cols-[17rem_1fr]"
          >
            <div className="flex items-start gap-3">
              <Image
                src={productImage(product.id, product.variants[0]!.format)}
                alt=""
                width={56}
                height={56}
                sizes="56px"
                className="size-14 bg-sand object-contain"
              />
              <div>
                <h2 className="font-sans text-sm font-bold">{displayName(product)}</h2>
                <p className="text-soft">
                  {KIND_LABELS[product.kind]}
                  {!product.active && <strong className="text-warning">, not on sale</strong>}
                </p>
                <OnSaleForm product={product} />
              </div>
            </div>
            <div>
              {product.variants.map((variant) => (
                <VariantForm key={variant.format} product={product} variant={variant} />
              ))}
            </div>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="py-10 text-soft">No product matches this search.</p>}
    </>
  );
}
